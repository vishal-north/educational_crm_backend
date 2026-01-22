const mongoose = require('mongoose');

const intakeSchema = new mongoose.Schema({
  intakeName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  startDate: {
    type: Date,
    required: true
  },
  expectedApplications: {
    type: Number,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    required: true,
    enum: ['open', 'close', 'incoming', 'in_progress'],
    default: 'incoming'
  }
}, {
  timestamps: true
});

// Index for efficient queries (intakeName index is covered by compound index)
intakeSchema.index({ status: 1 });
intakeSchema.index({ startDate: 1 });

// Compound index for status and start date queries
intakeSchema.index({ status: 1, startDate: 1 });

module.exports = mongoose.model('Intake', intakeSchema);