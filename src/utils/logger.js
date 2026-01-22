const AuditLog = require('../models/AuditLog');
const ActivityLog = require('../models/ActivityLog');

// Audit logging for sensitive actions
const logAuditAction = async (userId, action, details = {}, req = null) => {
  try {
    const auditData = {
      user: userId,
      action,
      details: {
        ...details,
        timestamp: new Date(),
        ip: req?.ip || req?.connection?.remoteAddress,
        userAgent: req?.get('User-Agent')
      }
    };

    const auditLog = new AuditLog(auditData);
    await auditLog.save();
    
    console.log(`AUDIT: ${action} by user ${userId}`, auditData.details);
    return auditLog;
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw error to avoid breaking the main operation
  }
};

// Activity logging for user actions
const logActivity = async (userId, action, resource, resourceId = null, details = {}, req = null) => {
  try {
    const activityData = {
      user: userId,
      action,
      resource,
      resourceId,
      details: {
        ...details,
        timestamp: new Date(),
        ip: req?.ip || req?.connection?.remoteAddress,
        userAgent: req?.get('User-Agent'),
        method: req?.method,
        url: req?.originalUrl
      }
    };

    const activityLog = new ActivityLog(activityData);
    await activityLog.save();
    
    return activityLog;
  } catch (error) {
    console.error('Failed to create activity log:', error);
    // Don't throw error to avoid breaking the main operation
  }
};

// Predefined audit actions
const AUDIT_ACTIONS = {
  USER_LOGIN: 'USER_LOGIN',
  USER_LOGOUT: 'USER_LOGOUT',
  USER_REGISTER: 'USER_REGISTER',
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_DELETED: 'USER_DELETED',
  USER_APPROVED: 'USER_APPROVED',
  ROLE_CHANGED: 'ROLE_CHANGED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  PASSWORD_RESET_REQUESTED: 'PASSWORD_RESET_REQUESTED',
  PASSWORD_RESET_OTP_VERIFIED: 'PASSWORD_RESET_OTP_VERIFIED',
  PASSWORD_RESET_COMPLETED: 'PASSWORD_RESET_COMPLETED',
  ADMIN_ACTION: 'ADMIN_ACTION',
  SYSTEM_CONFIG_CHANGED: 'SYSTEM_CONFIG_CHANGED',
  DATA_EXPORT: 'DATA_EXPORT',
  BULK_OPERATION: 'BULK_OPERATION',
  COMMISSION_APPROVED: 'COMMISSION_APPROVED',
  COMMISSION_STATUS_UPDATED: 'COMMISSION_STATUS_UPDATED',
  ESCALATION_CREATED: 'ESCALATION_CREATED',
  ESCALATION_ACCEPTED: 'ESCALATION_ACCEPTED',
  ESCALATION_REJECTED: 'ESCALATION_REJECTED'
};

// Predefined activity actions
const ACTIVITY_ACTIONS = {
  CREATE: 'CREATE',
  READ: 'READ',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  SEARCH: 'SEARCH',
  UPLOAD: 'UPLOAD',
  DOWNLOAD: 'DOWNLOAD',
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  SUBMIT: 'SUBMIT'
};

// Resource types
const RESOURCE_TYPES = {
  USER: 'user',
  APPLICATION: 'application',
  COURSE: 'course',
  UNIVERSITY: 'university',
  DOCUMENT: 'document',
  COMMISSION: 'commission',
  RESOURCE: 'resource',
  TASK: 'task',
  DASHBOARD: 'dashboard',
  COUNTRY: 'country',
  INTAKE: 'intake',
  ESCALATION: 'escalation'
};

// Helper functions for common logging scenarios
const logUserLogin = async (userId, req) => {
  return await logAuditAction(userId, AUDIT_ACTIONS.USER_LOGIN, {
    loginTime: new Date()
  }, req);
};

const logUserLogout = async (userId, req) => {
  return await logAuditAction(userId, AUDIT_ACTIONS.USER_LOGOUT, {
    logoutTime: new Date()
  }, req);
};

const logUserRegistration = async (userId, userRole, req) => {
  return await logAuditAction(userId, AUDIT_ACTIONS.USER_REGISTER, {
    role: userRole,
    registrationTime: new Date()
  }, req);
};

const logResourceAccess = async (userId, resource, resourceId, action = ACTIVITY_ACTIONS.READ, req = null) => {
  return await logActivity(userId, action, resource, resourceId, {
    accessTime: new Date()
  }, req);
};

const logResourceModification = async (userId, resource, resourceId, action, changes = {}, req = null) => {
  return await logActivity(userId, action, resource, resourceId, {
    changes,
    modificationTime: new Date()
  }, req);
};

// Get logs with filtering
const getAuditLogs = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 50 } = pagination;
  const skip = (page - 1) * limit;

  const query = {};
  
  if (filters.userId) query.user = filters.userId;
  if (filters.action) query.action = filters.action;
  if (filters.startDate || filters.endDate) {
    query.createdAt = {};
    if (filters.startDate) query.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) query.createdAt.$lte = new Date(filters.endDate);
  }

  const logs = await AuditLog.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await AuditLog.countDocuments(query);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getActivityLogs = async (filters = {}, pagination = {}) => {
  const { page = 1, limit = 50 } = pagination;
  const skip = (page - 1) * limit;

  const query = {};
  
  if (filters.userId) query.user = filters.userId;
  if (filters.action) query.action = filters.action;
  if (filters.resource) query.resource = filters.resource;
  if (filters.resourceId) query.resourceId = filters.resourceId;
  if (filters.startDate || filters.endDate) {
    query.createdAt = {};
    if (filters.startDate) query.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) query.createdAt.$lte = new Date(filters.endDate);
  }

  const logs = await ActivityLog.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await ActivityLog.countDocuments(query);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

module.exports = {
  logAuditAction,
  logActivity,
  logUserLogin,
  logUserLogout,
  logUserRegistration,
  logResourceAccess,
  logResourceModification,
  getAuditLogs,
  getActivityLogs,
  AUDIT_ACTIONS,
  ACTIVITY_ACTIONS,
  RESOURCE_TYPES
};