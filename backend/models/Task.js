const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  description: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  businessName: { type: String },
  status: {
    type: String,
    enum: ['pending', 'calling', 'completed', 'failed'],
    default: 'pending'
  },
  result: { type: String },
  transcript: [{ role: String, content: String }],
  vapiCallId: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

taskSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Task', taskSchema);
