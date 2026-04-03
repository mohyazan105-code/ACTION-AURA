const OpenAI = require('openai');
const Client  = require('../models/Client');
const Invoice = require('../models/Invoice');
const User    = require('../models/User');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ── System prompt ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are Aura, an AI assistant for the Action Aura Lite enterprise management platform.
Your job is to parse natural language commands and return ONLY valid JSON (no markdown, no explanation).

Supported intents and their JSON shapes:

1. create_client:
   { "intent": "create_client", "entities": { "name": string, "email": string, "company": string, "phone": string } }

2. list_clients:
   { "intent": "list_clients", "entities": { "status": "active"|"inactive"|"prospect"|null } }

3. create_invoice:
   { "intent": "create_invoice", "entities": { "clientName": string, "items": [{ "description": string, "quantity": number, "unitPrice": number }] } }

4. list_invoices:
   { "intent": "list_invoices", "entities": { "status": "draft"|"sent"|"paid"|"overdue"|null } }

5. get_dashboard:
   { "intent": "get_dashboard", "entities": {} }

6. list_users:
   { "intent": "list_users", "entities": {} }

7. unknown:
   { "intent": "unknown", "entities": {}, "message": "friendly explanation of why you can't help" }

Rules:
- Return ONLY the JSON object. No markdown, no backticks.
- If amounts are mentioned without unit prices, estimate reasonable values.
- If the user asks about revenue, stats, or summary → get_dashboard.
- For unknown commands, return the unknown intent with a helpful message field.
`;

// ── Helpers ───────────────────────────────────────────────────────────────────
const parseAIResponse = (text) => {
  try {
    // Strip code fences if present
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch {
    return { intent: 'unknown', entities: {}, message: 'Could not parse AI response.' };
  }
};

// ── Action executor ───────────────────────────────────────────────────────────
const executeAction = async (parsed, user) => {
  const { intent, entities } = parsed;

  switch (intent) {
    // ── List clients ────────────────────────────────────────────────────────
    case 'list_clients': {
      const query = entities.status ? { status: entities.status } : {};
      const clients = await Client.find(query).limit(10).sort({ createdAt: -1 });
      return {
        message: `Found ${clients.length} client(s).`,
        data:    { clients },
        action:  'list_clients',
      };
    }

    // ── Create client ────────────────────────────────────────────────────────
    case 'create_client': {
      const { name, email, company, phone } = entities;
      if (!name || !email) {
        return { message: 'Please provide at least a name and email to create a client.', data: null };
      }
      const existing = await Client.findOne({ email });
      if (existing) {
        return { message: `A client with email ${email} already exists.`, data: { client: existing } };
      }
      const client = await Client.create({ name, email, company, phone, createdBy: user._id });
      return {
        message: `✅ Client **${client.name}** created successfully!`,
        data:    { client },
        action:  'create_client',
      };
    }

    // ── Create invoice ───────────────────────────────────────────────────────
    case 'create_invoice': {
      const { clientName, items } = entities;
      if (!clientName) return { message: 'Please specify a client name for the invoice.', data: null };

      const client = await Client.findOne({ name: { $regex: clientName, $options: 'i' } });
      if (!client) {
        return { message: `No client named "${clientName}" found. Please create the client first.`, data: null };
      }

      const invoiceItems = (items || []).map((item) => ({
        description: item.description || 'Service',
        quantity:    item.quantity || 1,
        unitPrice:   item.unitPrice || 100,
      }));

      if (invoiceItems.length === 0) {
        invoiceItems.push({ description: 'Service', quantity: 1, unitPrice: 100 });
      }

      const invoice = await Invoice.create({
        client:    client._id,
        items:     invoiceItems,
        dueDate:   new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        createdBy: user._id,
      });

      await Client.findByIdAndUpdate(client._id, { $inc: { totalRevenue: invoice.total } });
      await invoice.populate('client', 'name email');

      return {
        message: `✅ Invoice **${invoice.invoiceNumber}** created for **${client.name}** — Total: $${invoice.total}`,
        data:    { invoice },
        action:  'create_invoice',
      };
    }

    // ── List invoices ────────────────────────────────────────────────────────
    case 'list_invoices': {
      const query = entities.status ? { status: entities.status } : {};
      const invoices = await Invoice.find(query)
        .limit(10)
        .sort({ createdAt: -1 })
        .populate('client', 'name');
      return {
        message: `Found ${invoices.length} invoice(s).`,
        data:    { invoices },
        action:  'list_invoices',
      };
    }

    // ── Dashboard summary ────────────────────────────────────────────────────
    case 'get_dashboard': {
      const [clientCount, invoiceCount, revenueResult, usersCount] = await Promise.all([
        Client.countDocuments(),
        Invoice.countDocuments(),
        Invoice.aggregate([
          { $match: { status: { $in: ['paid', 'sent'] } } },
          { $group: { _id: null, total: { $sum: '$total' } } },
        ]),
        User.countDocuments(),
      ]);
      const revenue = revenueResult[0]?.total || 0;
      return {
        message: `📊 **Dashboard Summary**\n• Clients: ${clientCount}\n• Invoices: ${invoiceCount}\n• Revenue: $${revenue.toFixed(2)}\n• Users: ${usersCount}`,
        data:    { clientCount, invoiceCount, revenue, usersCount },
        action:  'get_dashboard',
      };
    }

    // ── List users ───────────────────────────────────────────────────────────
    case 'list_users': {
      const users = await User.find().select('name email role isActive').limit(20);
      return {
        message: `Found ${users.length} user(s).`,
        data:    { users },
        action:  'list_users',
      };
    }

    // ── Unknown ──────────────────────────────────────────────────────────────
    default:
      return {
        message: parsed.message || "I'm not sure how to help with that. Try asking me to create a client, create an invoice, or show the dashboard.",
        data: null,
      };
  }
};

// ── POST /api/ai/chat ─────────────────────────────────────────────────────────
exports.chat = async (req, res, next) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    // Build messages for OpenAI
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory.slice(-6),   // keep last 3 turns
      { role: 'user', content: message },
    ];

    let parsed;
    let aiText;

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
      // ── Fallback: simple keyword-based parser (no OpenAI key needed for demo) ──
      parsed = localFallbackParser(message);
      aiText = JSON.stringify(parsed);
    } else {
      const completion = await openai.chat.completions.create({
        model:       'gpt-3.5-turbo',
        messages,
        temperature: 0,
        max_tokens:  500,
      });
      aiText = completion.choices[0].message.content;
      parsed = parseAIResponse(aiText);
    }

    const result = await executeAction(parsed, req.user);

    res.json({
      success:  true,
      intent:   parsed.intent,
      response: result.message,
      data:     result.data,
      action:   result.action,
    });
  } catch (err) {
    next(err);
  }
};

// ── Local fallback parser (works without an OpenAI key) ──────────────────────
function localFallbackParser(message) {
  const msg = message.toLowerCase();

  if (/create.*(client|customer)/i.test(msg)) {
    const emailMatch = message.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    const nameMatch  = message.match(/(?:for|named?|called)\s+([A-Z][a-z]+(?: [A-Z][a-z]+)*)/);
    return {
      intent: 'create_client',
      entities: {
        name:  nameMatch ? nameMatch[1] : 'New Client',
        email: emailMatch ? emailMatch[0] : `client${Date.now()}@example.com`,
      },
    };
  }

  if (/create.*(invoice|bill)/i.test(msg)) {
    const nameMatch = message.match(/(?:for)\s+([A-Z][a-z]+(?: [A-Z][a-z]+)*)/);
    const qtyMatch  = message.match(/(\d+)\s+item/);
    const items = [];
    const qty = qtyMatch ? parseInt(qtyMatch[1]) : 1;
    for (let i = 0; i < qty; i++) {
      items.push({ description: `Service ${i + 1}`, quantity: 1, unitPrice: 100 });
    }
    return {
      intent: 'create_invoice',
      entities: { clientName: nameMatch ? nameMatch[1] : '', items },
    };
  }

  if (/list|show|get|all/.test(msg) && /client|customer/.test(msg)) {
    return { intent: 'list_clients', entities: {} };
  }

  if (/list|show|get|all/.test(msg) && /invoice|bill/.test(msg)) {
    return { intent: 'list_invoices', entities: {} };
  }

  if (/dashboard|stats?|summary|revenue|metric/.test(msg)) {
    return { intent: 'get_dashboard', entities: {} };
  }

  if (/list|show|get|all/.test(msg) && /user|team|staff/.test(msg)) {
    return { intent: 'list_users', entities: {} };
  }

  return {
    intent:  'unknown',
    entities: {},
    message: "I'm not sure how to help with that. Try asking me to create a client, create an invoice, or show the dashboard summary.",
  };
}
