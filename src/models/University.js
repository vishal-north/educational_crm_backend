const mongoose = require('mongoose');

// University schema as specified in README.md
const universitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  // Keep as String for backward compatibility during migration
  // Will be changed to ObjectId reference after migration
  country: {
    type: String,
    required: true
  },
  // NEW: Country reference (optional during migration)
  countryRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Country'
  },
  // NEW: Location details
  address: {
    street: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true
    },
    state: {
      type: String,
      trim: true
    },
    postalCode: {
      type: String,
      trim: true
    },
    fullAddress: {
      type: String,
      trim: true
    }
  },
  // NEW: Additional information
  website: {
    type: String,
    trim: true
  },
  establishedYear: {
    type: Number,
    min: 1000,
    max: new Date().getFullYear()
  },
  ranking: {
    type: Number,
    min: 0
  }
}, {
  timestamps: true
});

// Add indexes for performance
universitySchema.index({ name: 1, country: 1 });
universitySchema.index({ country: 1 });
universitySchema.index({ countryRef: 1 });
universitySchema.index({ name: 'text' });
universitySchema.index({ 'address.city': 1, 'address.state': 1 });

const University = mongoose.model('University', universitySchema);

module.exports = University;
