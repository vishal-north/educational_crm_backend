const { getActivityLogs, getAuditLogs, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createSuccessResponse } = require('../utils/responses');

const getAllActivityLogs = async (req, res, next) => {
  try {
    const filters = {
      userId: req.query.userId,
      action: req.query.action,
      resource: req.query.resource,
      resourceId: req.query.resourceId,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50
    };

    const result = await getActivityLogs(filters, pagination);

    res.status(200).json(createSuccessResponse(
      'Activity logs retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getUserActivityLogs = async (req, res, next) => {
  try {
    const filters = {
      userId: req.params.userId,
      action: req.query.action,
      resource: req.query.resource,
      resourceId: req.query.resourceId,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50
    };

    const result = await getActivityLogs(filters, pagination);

    res.status(200).json(createSuccessResponse(
      'User activity logs retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getResourceActivityLogs = async (req, res, next) => {
  try {
    const filters = {
      resource: req.params.resourceType,
      resourceId: req.params.resourceId,
      userId: req.query.userId,
      action: req.query.action,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50
    };

    const result = await getActivityLogs(filters, pagination);

    res.status(200).json(createSuccessResponse(
      'Resource activity logs retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getAllAuditLogs = async (req, res, next) => {
  try {
    const filters = {
      userId: req.query.userId,
      action: req.query.action,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50
    };

    const result = await getAuditLogs(filters, pagination);

    res.status(200).json(createSuccessResponse(
      'Audit logs retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getUserAuditLogs = async (req, res, next) => {
  try {
    const filters = {
      userId: req.params.userId,
      action: req.query.action,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50
    };

    const result = await getAuditLogs(filters, pagination);

    res.status(200).json(createSuccessResponse(
      'User audit logs retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

// Helper endpoint to get available actions and resource types
const getLogMetadata = async (req, res, next) => {
  try {
    const metadata = {
      activityActions: Object.values(ACTIVITY_ACTIONS),
      resourceTypes: Object.values(RESOURCE_TYPES)
    };

    res.status(200).json(createSuccessResponse(
      'Log metadata retrieved successfully',
      metadata
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllActivityLogs,
  getUserActivityLogs,
  getResourceActivityLogs,
  getAllAuditLogs,
  getUserAuditLogs,
  getLogMetadata
};