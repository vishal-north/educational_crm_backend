const mongoose = require('mongoose');

// Application schema as specified in README.md
const applicationSchema = new mongoose.Schema({
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  course: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true 
  },
  agent: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  status: { 
    type: String, 
    required: true, 
    enum: ['pending', 'approved', 'rejected', 'in_progress'],
    default: 'pending'
  },
  // NEW: Application tracking
  appliedAt: {
    type: Date,
    default: Date.now
  },
  intake: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Intake'
  }
}, { 
  timestamps: true 
});

applicationSchema.index({ student: 1, status: 1 });
applicationSchema.index({ agent: 1, createdAt: -1 });
applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ course: 1 });
applicationSchema.index({ intake: 1 });
applicationSchema.index({ appliedAt: 1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;