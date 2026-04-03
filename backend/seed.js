const mongoose = require('mongoose');
const dotenv   = require('dotenv');
const bcrypt   = require('bcryptjs');

dotenv.config();

const User    = require('./models/User');
const Client  = require('./models/Client');
const Invoice = require('./models/Invoice');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/action-aura-lite';

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing
    await Promise.all([User.deleteMany(), Client.deleteMany(), Invoice.deleteMany()]);
    console.log('🗑  Cleared existing data');

    // ── Users ────────────────────────────────────────────────────────────────
    const usersData = [
      { name: 'Admin User',       email: 'admin@aura.io',      password: 'password123', role: 'admin',             department: 'IT' },
      { name: 'Sarah Chen',       email: 'sarah@aura.io',      password: 'password123', role: 'sales_manager',     department: 'Sales' },
      { name: 'Omar Al-Rashid',   email: 'omar@aura.io',       password: 'password123', role: 'accountant',        department: 'Finance' },
      { name: 'Priya Sharma',     email: 'priya@aura.io',      password: 'password123', role: 'customer_support',  department: 'Support' },
      { name: 'James Okafor',     email: 'james@aura.io',      password: 'password123', role: 'operations_manager',department: 'Operations' },
    ];

    const users = await User.insertMany(
      await Promise.all(
        usersData.map(async (u) => ({
          ...u,
          password: await bcrypt.hash(u.password, 12),
        }))
      )
    );
    console.log(`👤 Created ${users.length} users`);

    const admin = users[0];

    // ── Clients ──────────────────────────────────────────────────────────────
    const clientsData = [
      { name: 'Ahmed Hassan',      email: 'ahmed@techcorp.com',     company: 'TechCorp LLC',       phone: '+1-555-0101', status: 'active',   address: { city: 'Dubai',    country: 'UAE' } },
      { name: 'Lena Müller',       email: 'lena@designhaus.de',     company: 'Design Haus GmbH',   phone: '+49-30-1234', status: 'active',   address: { city: 'Berlin',   country: 'Germany' } },
      { name: 'Carlos Rivera',     email: 'carlos@solarsys.mx',     company: 'Solar Systems SA',   phone: '+52-55-9876', status: 'active',   address: { city: 'Mexico City', country: 'Mexico' } },
      { name: 'Yuki Tanaka',       email: 'yuki@nextstep.jp',       company: 'NextStep Inc.',      phone: '+81-3-5555',  status: 'inactive', address: { city: 'Tokyo',    country: 'Japan' } },
      { name: 'Fatima Al-Zahra',   email: 'fatima@greenleaf.sa',    company: 'GreenLeaf Corp',     phone: '+966-50-111', status: 'active',   address: { city: 'Riyadh',   country: 'Saudi Arabia' } },
      { name: 'David Osei',        email: 'david@panafricatech.gh', company: 'PanAfrica Tech',     phone: '+233-20-555', status: 'prospect', address: { city: 'Accra',    country: 'Ghana' } },
      { name: 'Mei Lin',           email: 'mei@cloudworks.sg',      company: 'CloudWorks Pte.',    phone: '+65-9123',    status: 'active',   address: { city: 'Singapore',country: 'Singapore' } },
      { name: 'Rafael Santos',     email: 'rafael@inovatech.br',    company: 'InovaTech Ltda.',    phone: '+55-11-9999', status: 'active',   address: { city: 'São Paulo',country: 'Brazil' } },
    ];

    const clients = await Client.insertMany(
      clientsData.map((c) => ({ ...c, createdBy: admin._id }))
    );
    console.log(`🏢 Created ${clients.length} clients`);

    // ── Invoices ─────────────────────────────────────────────────────────────
    const statuses = ['paid', 'sent', 'draft', 'paid', 'overdue', 'paid', 'sent', 'draft'];
    const invoiceData = clients.map((client, i) => ({
      client: client._id,
      items: [
        { description: 'Software License (Annual)',  quantity: 1,  unitPrice: 1200 },
        { description: 'Implementation Services',    quantity: 3,  unitPrice: 250  },
        { description: 'Support & Maintenance',      quantity: 12, unitPrice: 50   },
      ],
      taxRate:   0.15,
      status:    statuses[i] || 'draft',
      dueDate:   new Date(Date.now() + (i % 3 === 0 ? -5 : 30) * 24 * 60 * 60 * 1000),
      createdBy: admin._id,
    }));

    // Use a for-loop so pre-save hooks fire on each doc
    const invoices = [];
    for (const data of invoiceData) {
      const inv = new Invoice(data);
      await inv.save();
      invoices.push(inv);
    }
    console.log(`🧾 Created ${invoices.length} invoices`);

    // Update client revenue from paid/sent invoices
    for (const inv of invoices) {
      if (['paid', 'sent'].includes(inv.status)) {
        await Client.findByIdAndUpdate(inv.client, { $inc: { totalRevenue: inv.total } });
      }
    }

    console.log('\n✅ Seed complete!\n');
    console.log('─────────────────────────────────────────');
    console.log('🔐 Login credentials:');
    usersData.forEach((u) => console.log(`   ${u.role.padEnd(20)} ${u.email}  /  ${u.password}`));
    console.log('─────────────────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
}

seed();
