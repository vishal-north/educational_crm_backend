const mongoose = require('mongoose');

// Course schema as specified in README.md
const courseSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  university: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'University', 
    required: true 
  },
  description: { 
    type: String,
    required: true
  },
  fees: { 
    type: Number,
    required: true
  },
  duration: { 
    type: String 
  },
  level: { 
    type: String, 
    enum: ['Bachelors', 'Masters', 'PhD'] 
  },
  // NEW: Intake integration
  intake: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Intake'
  },
  // NEW: Application dates
  applicationStartDate: {
    type: Date
  },
  applicationEndDate: {
    type: Date
  },
  // NEW: Course status (auto-calculated)
  courseStatus: {
    type: String,
    enum: ['upcoming', 'open', 'closed', 'expired'],
    default: 'upcoming'
  },
  // NEW: Additional details
  eligibilityCriteria: {
    type: String,
    trim: true
  },
  availableSeats: {
    type: Number,
    min: 0
  },
  applicationFee: {
    type: Number,
    min: 0,
    default: 0
  }
}, {
  timestamps: true
});

// Add indexes for performance
courseSchema.index({ university: 1, level: 1 });
courseSchema.index({ name: 'text', description: 'text' }); // Text search
courseSchema.index({ intake: 1, courseStatus: 1 });
courseSchema.index({ applicationStartDate: 1, applicationEndDate: 1 });
courseSchema.index({ courseStatus: 1, applicationEndDate: 1 });

// Method to calculate and update course status
courseSchema.methods.updateCourseStatus = async function() {
  const now = new Date();
  const startDate = this.applicationStartDate;
  const endDate = this.applicationEndDate;
  
  // If dates are not set, keep as upcoming
  if (!startDate || !endDate) {
    this.courseStatus = 'upcoming';
    return this.courseStatus;
  }
  
  if (now < startDate) {
    this.courseStatus = 'upcoming';
  } else if (now >= startDate && now <= endDate) {
    this.courseStatus = 'open';
  } else if (now > endDate) {
    // Check if intake has started
    if (this.intake) {
      // Populate intake if not already populated
      if (!this.intake.startDate) {
        await this.populate('intake', 'startDate');
      }
      
      if (this.intake.startDate && now > this.intake.startDate) {
        this.courseStatus = 'expired';
      } else {
        this.courseStatus = 'closed';
      }
    } else {
      this.courseStatus = 'closed';
    }
  }
  
  return this.courseStatus;
};

// Pre-save hook to update status
courseSchema.pre('save', async function(next) {
  // Only update status if dates are set
  if (this.applicationStartDate && this.applicationEndDate) {
    await this.updateCourseStatus();
  }
  next();
});

const Course = mongoose.model('Course', courseSchema);

module.exports = Course;