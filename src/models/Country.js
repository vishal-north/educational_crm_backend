const mongoose = require('mongoose');

const countrySchema = new mongoose.Schema({
  countryName: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 100
  },
  countryCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    minlength: 2,
    maxlength: 3
  },
  numberOfUniversities: {
    type: Number,
    default: 0,
    min: 0
  },
  numberOfStudents: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

// Indexes are automatically created by unique: true fields

module.exports = mongoose.model('Country', countrySchema);