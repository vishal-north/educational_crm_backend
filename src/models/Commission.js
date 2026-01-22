const mongoose = require('mongoose');

// Commission schema as specified in README.md
const commissionSchema = new mongoose.Schema({
  agent: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  application: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Application', 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true 
  },
  status: { 
    type: String, 
    required: true, 
    enum: ['pending', 'paid'],
    default: 'pending'
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  approvedAt: {
    type: Date,
    default: null
  }
}, { 
  timestamps: true 
});

commissionSchema.index({ agent: 1, status: 1 });
commissionSchema.index({ application: 1 });
commissionSchema.index({ status: 1, createdAt: -1 });

const Commission = mongoose.model('Commission', commissionSchema);

module.exports = Commission;