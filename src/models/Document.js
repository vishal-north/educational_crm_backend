const mongoose = require('mongoose');

// Document schema as specified in README.md
const documentSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  application: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Application' 
  },
  fileName: { 
    type: String, 
    required: true 
  },
  filePath: { 
    type: String, 
    required: true 
  },
  documentType: { 
    type: String 
  }
}, { 
  timestamps: true 
});

documentSchema.index({ user: 1, createdAt: -1 });
documentSchema.index({ application: 1 });
documentSchema.index({ documentType: 1 });

const Document = mongoose.model('Document', documentSchema);

module.exports = Document;