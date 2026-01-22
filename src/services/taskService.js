const Task = require('../models/Task');
const User = require('../models/User');
const { checkOwnership, canModify } = require('../utils/ownership');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createAuthorizationError, createValidationError } = require('../utils/errors');

const getAllTasks = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;
  const userRole = currentUser.role.name;

  // Build query based on user role
  const query = {};
  
  // Role-based filtering
  if (userRole === 'operations') {
    // Operations can see all tasks or tasks assigned to them
    if (filters.assignedToMe === 'true') {
      query.assignedTo = currentUser._id;
    }
    // Otherwise, they can see all tasks (no additional filter)
  } else if (userRole === 'manager') {
    // Managers can see all tasks
    // No additional filter needed
  } else if (['admin', 'superadmin'].includes(userRole)) {
    // Admins can see all tasks
    // No additional filter needed
  } else {
    // Other roles (student, agent) can only see tasks assigned to them
    query.assignedTo = currentUser._id;
  }
  
  // Apply additional filters
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.assignedTo) {
    query.assignedTo = filters.assignedTo;
  }

  if (filters.dueDateFrom || filters.dueDateTo) {
    query.dueDate = {};
    if (filters.dueDateFrom) {
      query.dueDate.$gte = new Date(filters.dueDateFrom);
    }
    if (filters.dueDateTo) {
      query.dueDate.$lte = new Date(filters.dueDateTo);
    }
  }

  const tasks = await Task.find(query)
    .populate('assignedTo', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Task.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.TASK, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getTaskById = async (taskId, currentUser, req = null) => {
  const task = await Task.findById(taskId)
    .populate('assignedTo', 'name email role');

  if (!task) {
    throw createNotFoundError('Task not found');
  }

  // Check access permissions
  const userRole = currentUser.role.name;
  const isAssignee = task.assignedTo && task.assignedTo._id.toString() === currentUser._id.toString();
  const canAccess = ['operations', 'manager', 'admin', 'superadmin'].includes(userRole) || isAssignee;

  if (!canAccess) {
    throw createAuthorizationError('Access denied to this task');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.TASK, taskId, ACTIVITY_ACTIONS.READ, req);

  return task;
};

const createTask = async (taskData, currentUser, req = null) => {
  const { title, description, assignedTo, dueDate } = taskData;
  const userRole = currentUser.role.name;

  // Only operations, managers, and admins can create tasks
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can create tasks');
  }

  // Validate assignee if provided
  let assignee = null;
  if (assignedTo) {
    assignee = await User.findById(assignedTo).populate('role', 'name');
    if (!assignee) {
      throw createNotFoundError('Assigned user not found');
    }
  }

  // Validate due date
  if (dueDate && new Date(dueDate) < new Date()) {
    throw createValidationError('Due date cannot be in the past');
  }

  const task = await Task.create({
    title,
    description,
    assignedTo: assignedTo || null,
    status: 'pending',
    dueDate: dueDate ? new Date(dueDate) : null
  });

  // Populate for response
  await task.populate('assignedTo', 'name email role');

  // Log creation
  await logResourceModification(currentUser._id, RESOURCE_TYPES.TASK, task._id, ACTIVITY_ACTIONS.CREATE, {
    title,
    assignedToId: assignedTo,
    assignedToName: assignee ? assignee.name : null,
    dueDate
  }, req);

  return task;
};

const updateTaskStatus = async (taskId, statusData, currentUser, req = null) => {
  const { status } = statusData;
  const userRole = currentUser.role.name;

  const task = await Task.findById(taskId)
    .populate('assignedTo', 'name email role');

  if (!task) {
    throw createNotFoundError('Task not found');
  }

  // Check permissions - assignee can update status, operations/managers/admins can also update
  const isAssignee = task.assignedTo && task.assignedTo._id.toString() === currentUser._id.toString();
  const canUpdate = ['operations', 'manager', 'admin', 'superadmin'].includes(userRole) || isAssignee;

  if (!canUpdate) {
    throw createAuthorizationError('Permission denied to update this task');
  }

  const oldStatus = task.status;
  task.status = status;
  await task.save();

  // Log status update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.TASK, taskId, ACTIVITY_ACTIONS.UPDATE, {
    statusChange: { from: oldStatus, to: status },
    taskTitle: task.title
  }, req);

  return task;
};

const updateTask = async (taskId, updateData, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only operations, managers, and admins can update task details
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can update task details');
  }

  const task = await Task.findById(taskId);
  if (!task) {
    throw createNotFoundError('Task not found');
  }

  // Validate assignee if being updated
  if (updateData.assignedTo) {
    const assignee = await User.findById(updateData.assignedTo);
    if (!assignee) {
      throw createNotFoundError('Assigned user not found');
    }
  }

  // Validate due date if being updated
  if (updateData.dueDate && new Date(updateData.dueDate) < new Date()) {
    throw createValidationError('Due date cannot be in the past');
  }

  // Update allowed fields
  const allowedUpdates = ['title', 'description', 'assignedTo', 'dueDate', 'status'];
  const updates = {};
  
  allowedUpdates.forEach(field => {
    if (updateData[field] !== undefined) {
      if (field === 'dueDate' && updateData[field]) {
        updates[field] = new Date(updateData[field]);
      } else {
        updates[field] = updateData[field];
      }
    }
  });

  if (Object.keys(updates).length === 0) {
    throw createValidationError('No valid fields to update');
  }

  const updatedTask = await Task.findByIdAndUpdate(
    taskId,
    updates,
    { new: true, runValidators: true }
  ).populate('assignedTo', 'name email role');

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.TASK, taskId, ACTIVITY_ACTIONS.UPDATE, {
    updatedFields: Object.keys(updates),
    updates
  }, req);

  return updatedTask;
};

const deleteTask = async (taskId, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only operations, managers, and admins can delete tasks
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can delete tasks');
  }

  const task = await Task.findById(taskId)
    .populate('assignedTo', 'name email');

  if (!task) {
    throw createNotFoundError('Task not found');
  }

  await Task.findByIdAndDelete(taskId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.TASK, taskId, ACTIVITY_ACTIONS.DELETE, {
    deletedTitle: task.title,
    deletedStatus: task.status,
    deletedAssignee: task.assignedTo ? task.assignedTo.name : null
  }, req);

  return { message: 'Task deleted successfully' };
};

const getMyTasks = async (currentUser, req = null) => {
  const tasks = await Task.find({ assignedTo: currentUser._id })
    .sort({ dueDate: 1, createdAt: -1 });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.TASK, null, ACTIVITY_ACTIONS.READ, req);

  return tasks;
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTaskStatus,
  updateTask,
  deleteTask,
  getMyTasks
};