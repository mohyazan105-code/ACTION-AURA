const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  quantity:    { type: Number, required: true, min: 1 },
  unitPrice:   { type: Number, required: true, min: 0 },
  total:       { type: Number },
});

invoiceItemSchema.pre('save', function (next) {
  this.total = this.quantity * this.unitPrice;
  next();
});

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: [true, 'Client is required'],
    },
    items: {
      type: [invoiceItemSchema],
      validate: [(v) => v.length > 0, 'At least one item is required'],
    },
    subtotal:   { type: Number, default: 0 },
    taxRate:    { type: Number, default: 0.15 },   // 15%
    taxAmount:  { type: Number, default: 0 },
    total:      { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'],
      default: 'draft',
    },
    dueDate:  { type: Date },
    paidDate: { type: Date },
    notes:    { type: String, default: '' },
    createdBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Auto-generate invoice number and compute totals before save
invoiceSchema.pre('save', async function (next) {
  // Generate invoice number if new
  if (this.isNew && !this.invoiceNumber) {
    const count = await mongoose.model('Invoice').countDocuments();
    this.invoiceNumber = `INV-${String(count + 1).padStart(4, '0')}`;
  }

  // Recompute items totals and subtotal
  this.subtotal = this.items.reduce((sum, item) => {
    item.total = item.quantity * item.unitPrice;
    return sum + item.total;
  }, 0);

  this.taxAmount = parseFloat((this.subtotal * this.taxRate).toFixed(2));
  this.total     = parseFloat((this.subtotal + this.taxAmount).toFixed(2));

  next();
});

module.exports = mongoose.model('Invoice', invoiceSchema);
