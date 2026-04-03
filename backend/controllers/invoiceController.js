const Invoice = require('../models/Invoice');
const Client  = require('../models/Client');

// GET /api/invoices
exports.getInvoices = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20, clientId } = req.query;
    const query = {};
    if (status)   query.status = status;
    if (clientId) query.client = clientId;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Invoice.countDocuments(query);
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('client', 'name email company')
      .populate('createdBy', 'name');

    res.json({ success: true, total, invoices });
  } catch (err) { next(err); }
};

// GET /api/invoices/:id
exports.getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('client')
      .populate('createdBy', 'name');
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, invoice });
  } catch (err) { next(err); }
};

// POST /api/invoices
exports.createInvoice = async (req, res, next) => {
  try {
    const { clientId, items, taxRate, dueDate, notes } = req.body;

    const client = await Client.findById(clientId);
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });

    const invoice = await Invoice.create({
      client:    clientId,
      items,
      taxRate:   taxRate || 0.15,
      dueDate:   dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      notes,
      createdBy: req.user._id,
    });

    // Update client revenue
    await Client.findByIdAndUpdate(clientId, {
      $inc: { totalRevenue: invoice.total },
    });

    res.status(201).json({ success: true, invoice: await invoice.populate('client', 'name email') });
  } catch (err) { next(err); }
};

// PUT /api/invoices/:id
exports.updateInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    const oldTotal = invoice.total;
    Object.assign(invoice, req.body);
    await invoice.save();

    // Adjust client revenue if total changed
    if (invoice.total !== oldTotal) {
      await Client.findByIdAndUpdate(invoice.client, {
        $inc: { totalRevenue: invoice.total - oldTotal },
      });
    }

    res.json({ success: true, invoice });
  } catch (err) { next(err); }
};

// DELETE /api/invoices/:id
exports.deleteInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, message: 'Invoice deleted' });
  } catch (err) { next(err); }
};
