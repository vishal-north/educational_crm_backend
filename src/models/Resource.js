const mongoose = require('mongoose');

// Resource schema as specified in README.md
const resourceSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  content: { 
    type: String 
  },
  filePath: { 
    type: String 
  },
  resourceType: {
    type: String,
    enum: ['PDF', 'DOCX', 'XLSX', 'MP4', 'HTML', 'JPG', 'TEXT'],
    required: true
  },
  category: {
    type: String,
    enum: ['Guides', 'Documents', 'Videos', 'Templates', 'Tools'],
    required: true
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }
}, { 
  timestamps: true 
});

resourceSchema.index({ title: 'text', content: 'text' }); // Text search
resourceSchema.index({ createdBy: 1, createdAt: -1 });
resourceSchema.index({ createdAt: -1 });
resourceSchema.index({ resourceType: 1 });
resourceSchema.index({ category: 1 });
resourceSchema.index({ category: 1, resourceType: 1 });

const Resource = mongoose.model('Resource', resourceSchema);

module.exports = Resource;