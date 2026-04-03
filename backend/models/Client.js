const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Client email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: '' },
    company: { type: String, default: '' },
    address: {
      street: { type: String, default: '' },
      city:   { type: String, default: '' },
      country:{ type: String, default: '' },
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'prospect'],
      default: 'active',
    },
    notes: { type: String, default: '' },
    totalRevenue: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', clientSchema);
