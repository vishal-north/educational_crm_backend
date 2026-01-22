const taskService = require('../services/taskService');
const { createSuccessResponse } = require('../utils/responses');

const getAllTasks = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      assignedTo: req.query.assignedTo,
      assignedToMe: req.query.assignedToMe,
      dueDateFrom: req.query.dueDateFrom,
      dueDateTo: req.query.dueDateTo
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await taskService.getAllTasks(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Tasks retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    const task = await taskService.getTaskById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Task retrieved successfully',
      task
    ));
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const task = await taskService.createTask(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Task created successfully',
      task
    ));
  } catch (error) {
    next(error);
  }
};

const updateTaskStatus = async (req, res, next) => {
  try {
    const task = await taskService.updateTaskStatus(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Task status updated successfully',
      task
    ));
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await taskService.updateTask(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Task updated successfully',
      task
    ));
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const result = await taskService.deleteTask(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

const getMyTasks = async (req, res, next) => {
  try {
    const tasks = await taskService.getMyTasks(req.user, req);

    res.status(200).json(createSuccessResponse(
      'My tasks retrieved successfully',
      tasks
    ));
  } catch (error) {
    next(error);
  }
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