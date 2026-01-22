const mongoose = require('mongoose');

// ActivityLog schema for user activity tracking
const activityLogSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  action: { 
    type: String, 
    required: true 
  },
  resource: {
    type: String,
    required: true
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId
  },
  details: { 
    type: Object 
  }
}, { 
  timestamps: true 
});

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, resource: 1 });
activityLogSchema.index({ resource: 1, resourceId: 1 });
activityLogSchema.index({ createdAt: -1 });

activityLogSchema.pre('updateOne', function() {
  throw new Error('Activity logs are immutable and cannot be updated');
});

activityLogSchema.pre('updateMany', function() {
  throw new Error('Activity logs are immutable and cannot be updated');
});

activityLogSchema.pre('findOneAndUpdate', function() {
  throw new Error('Activity logs are immutable and cannot be updated');
});

activityLogSchema.pre('deleteOne', function() {
  throw new Error('Activity logs are immutable and cannot be deleted');
});

activityLogSchema.pre('deleteMany', function() {
  throw new Error('Activity logs are immutable and cannot be deleted');
});

activityLogSchema.pre('findOneAndDelete', function() {
  throw new Error('Activity logs are immutable and cannot be deleted');
});

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;