const mongoose = require('mongoose');

// Task schema as specified in README.md
const taskSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String 
  },
  assignedTo: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  status: { 
    type: String, 
    required: true, 
    enum: ['pending', 'in_progress', 'completed'],
    default: 'pending'
  },
  dueDate: { 
    type: Date 
  }
}, { 
  timestamps: true 
});

taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ status: 1, dueDate: 1 });
taskSchema.index({ createdAt: -1 });

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;