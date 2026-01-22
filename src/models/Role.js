const mongoose = require('mongoose');

// Role schema as specified in README.md
const roleSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    unique: true, 
    enum: ['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']
  }
}, {
  timestamps: true
});

// Index is automatically created by unique: true

roleSchema.pre('save', function(next) {
  if (this.name) {
    this.name = this.name.toLowerCase();
  }
  next();
});

const Role = mongoose.model('Role', roleSchema);

module.exports = Role;