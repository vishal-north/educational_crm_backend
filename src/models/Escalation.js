const mongoose = require('mongoose');

// Escalation schema for operations to escalate issues to managers
const escalationSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true
  },
  description: { 
    type: String, 
    required: true,
    trim: true
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  status: { 
    type: String, 
    required: true, 
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  },
  reviewedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    default: null
  },
  reviewedAt: { 
    type: Date,
    default: null
  }
}, { 
  timestamps: true 
});

// Indexes for efficient querying
escalationSchema.index({ createdBy: 1, status: 1 });
escalationSchema.index({ status: 1, createdAt: -1 });
escalationSchema.index({ reviewedBy: 1 });
escalationSchema.index({ createdAt: -1 });

const Escalation = mongoose.model('Escalation', escalationSchema);

module.exports = Escalation;
