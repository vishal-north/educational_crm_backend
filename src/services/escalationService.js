const Escalation = require('../models/Escalation');
const { createNotFoundError, createAuthorizationError, createValidationError } = require('../utils/errors');
const { logAuditAction, AUDIT_ACTIONS } = require('../utils/logger');

/**
 * Get all escalations with filtering and pagination
 * Managers, admins, and superadmins can see all escalations
 */
const getAllEscalations = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;
  const userRole = currentUser.role.name;

  // Only managers, admins, and superadmins can view escalations
  if (!['manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Access denied. Only managers, admins, and superadmins can view escalations');
  }

  const query = {};
  
  // Apply filters
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.createdBy) {
    query.createdBy = filters.createdBy;
  }

  const escalations = await Escalation.find(query)
    .populate('createdBy', 'name email role')
    .populate('reviewedBy', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Escalation.countDocuments(query);

  return {
    escalations,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Get escalation by ID
 * Managers, admins, and superadmins can view any escalation
 * Operations users can view escalations they created
 */
const getEscalationById = async (escalationId, currentUser, req = null) => {
  const escalation = await Escalation.findById(escalationId)
    .populate('createdBy', 'name email role')
    .populate('reviewedBy', 'name email role');

  if (!escalation) {
    throw createNotFoundError('Escalation not found');
  }

  // Check access permissions
  const userRole = currentUser.role.name;
  const isCreator = escalation.createdBy._id.toString() === currentUser._id.toString();
  const canAccess = ['manager', 'admin', 'superadmin'].includes(userRole) || 
                    (userRole === 'operations' && isCreator);

  if (!canAccess) {
    throw createAuthorizationError('Access denied to this escalation');
  }

  return escalation;
};

/**
 * Create a new escalation (operations users only)
 */
const createEscalation = async (escalationData, currentUser, req = null) => {
  const { title, description } = escalationData;
  const userRole = currentUser.role.name;

  // Only operations users can create escalations
  if (userRole !== 'operations') {
    throw createAuthorizationError('Only operations users can create escalations');
  }

  const escalation = new Escalation({
    title,
    description,
    createdBy: currentUser._id,
    status: 'pending'
  });

  await escalation.save();

  // Populate createdBy for response
  await escalation.populate('createdBy', 'name email role');

  // Log creation in audit log
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.ESCALATION_CREATED, {
    escalationId: escalation._id,
    title: escalation.title,
    createdBy: currentUser.name,
    createdByEmail: currentUser.email
  }, req);

  return escalation;
};

/**
 * Accept an escalation (manager, admin, superadmin only)
 */
const acceptEscalation = async (escalationId, currentUser, req = null) => {
  const escalation = await Escalation.findById(escalationId)
    .populate('createdBy', 'name email role');

  if (!escalation) {
    throw createNotFoundError('Escalation not found');
  }

  if (escalation.status !== 'pending') {
    throw createValidationError(`Escalation cannot be accepted. Current status: ${escalation.status}`);
  }

  // Update escalation
  escalation.status = 'accepted';
  escalation.reviewedBy = currentUser._id;
  escalation.reviewedAt = new Date();
  await escalation.save();

  // Populate reviewedBy for response
  await escalation.populate('reviewedBy', 'name email role');

  // Log acceptance in audit log
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.ESCALATION_ACCEPTED, {
    escalationId: escalation._id,
    title: escalation.title,
    createdBy: escalation.createdBy.name,
    createdByEmail: escalation.createdBy.email,
    reviewedBy: currentUser.name,
    reviewedByEmail: currentUser.email
  }, req);

  return escalation;
};

/**
 * Reject an escalation (manager, admin, superadmin only)
 */
const rejectEscalation = async (escalationId, currentUser, req = null) => {
  const escalation = await Escalation.findById(escalationId)
    .populate('createdBy', 'name email role');

  if (!escalation) {
    throw createNotFoundError('Escalation not found');
  }

  if (escalation.status !== 'pending') {
    throw createValidationError(`Escalation cannot be rejected. Current status: ${escalation.status}`);
  }

  // Update escalation
  escalation.status = 'rejected';
  escalation.reviewedBy = currentUser._id;
  escalation.reviewedAt = new Date();
  await escalation.save();

  // Populate reviewedBy for response
  await escalation.populate('reviewedBy', 'name email role');

  // Log rejection in audit log
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.ESCALATION_REJECTED, {
    escalationId: escalation._id,
    title: escalation.title,
    createdBy: escalation.createdBy.name,
    createdByEmail: escalation.createdBy.email,
    reviewedBy: currentUser.name,
    reviewedByEmail: currentUser.email
  }, req);

  return escalation;
};

module.exports = {
  getAllEscalations,
  getEscalationById,
  createEscalation,
  acceptEscalation,
  rejectEscalation
};
