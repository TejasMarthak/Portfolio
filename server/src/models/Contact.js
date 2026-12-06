const mongoose = require('mongoose');
const contactStatuses = require('../../../shared/contactStatuses.json');
const contactStatusValues = contactStatuses.map(({ value }) => value);

const contactSchema = new mongoose.Schema({
  source: { type: String, enum: ['pro', 'photo'], required: true },
  name: { type: String, required: true, maxlength: 120 },
  email: { type: String, required: true, maxlength: 254 },
  phone: { type: String, required: true, maxlength: 40 },
  subject: { type: String, required: true, maxlength: 180 },
  projectType: { type: String, default: '', maxlength: 100 },
  message: { type: String, required: true, maxlength: 5000 },
  status: { type: String, enum: contactStatusValues, default: 'new' },
  adminNote: { type: String, default: '', maxlength: 4000 },
  emailSent: { type: Boolean, default: false }
}, { timestamps: true, strict: 'throw' });

module.exports = mongoose.model('Contact', contactSchema);
