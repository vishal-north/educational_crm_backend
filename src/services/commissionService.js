const Commission = require('../models/Commission');
const Application = require('../models/Application');
const { createNotFoundError, createAuthorizationError, createValidationError } = require('../utils/errors');
const { logAuditAction, AUDIT_ACTIONS } = require('../utils/logger');

/**
 * Get all commissions with filtering and pagination
 */
const getAllCommissions = async (filters = {}, pagination = {}, currentUser) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  const query = {};
  
  // Role-based filtering
  const userRole = currentUser.role.name;
  
  if (userRole === 'agent') {
    // Agents can only see their own commissions
    query.agent = currentUser._id;
  }
  // Operations, managers, admins, and superadmins can see all commissions
  
  // Apply additional filters
  if (filters.agent) {
    query.agent = filters.agent;
  }
  
  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.isApproved !== undefined) {
    query.isApproved = filters.isApproved === 'true' || filters.isApproved === true;
  }

  const commissions = await Commission.find(query)
    .populate('agent', 'name email')
    .populate({
      path: 'application',
      select: 'status',
      populate: [
        { path: 'student', select: 'name email' },
        {
          path: 'course',
          select: 'name fees',
          populate: { path: 'university', select: 'name country' }
        }
      ]
    })
    .populate('approvedBy', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Commission.countDocuments(query);

  return {
    commissions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Get commission by ID
 */
const getCommissionById = async (commissionId, currentUser) => {
  const commission = await Commission.findById(commissionId)
    .populate('agent', 'name email')
    .populate({
      path: 'application',
      select: 'status',
      populate: [
        { path: 'student', select: 'name email profile' },
        {
          path: 'course',
          select: 'name fees duration',
          populate: { path: 'university', select: 'name country' }
        }
      ]
    })
    .populate('approvedBy', 'name email');

  if (!commission) {
    throw createNotFoundError('Commission not found');
  }

  // Check access permissions
  const userRole = currentUser.role.name;
  if (userRole === 'agent' && commission.agent._id.toString() !== currentUser._id.toString()) {
    throw createAuthorizationError('Access denied to this commission');
  }

  return commission;
};

/**
 * Approve a commission (manager, admin, superadmin only)
 */
const approveCommission = async (commissionId, currentUser) => {
  const commission = await Commission.findById(commissionId)
    .populate('agent', 'name email')
    .populate({
      path: 'application',
      select: 'status',
      populate: [
        { path: 'student', select: 'name email' },
        { path: 'course', select: 'name', populate: { path: 'university', select: 'name' } }
      ]
    });

  if (!commission) {
    throw createNotFoundError('Commission not found');
  }

  if (commission.isApproved) {
    throw createValidationError('Commission is already approved');
  }

  // Update commission
  commission.isApproved = true;
  commission.approvedBy = currentUser._id;
  commission.approvedAt = new Date();
  await commission.save();

  // Populate approvedBy for response
  await commission.populate('approvedBy', 'name email');

  // Log approval in audit log
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.COMMISSION_APPROVED, {
    commissionId,
    agentId: commission.agent._id,
    agentName: commission.agent.name,
    amount: commission.amount,
    applicationId: commission.application._id,
    studentName: commission.application.student.name,
    courseName: commission.application.course.name,
    universityName: commission.application.course.university.name
  });

  return commission;
};

/**
 * Update commission status (admin, superadmin only)
 * Can only mark as 'paid' if commission is approved
 */
const updateCommissionStatus = async (commissionId, statusData, currentUser) => {
  const { status } = statusData;

  const commission = await Commission.findById(commissionId)
    .populate('agent', 'name email')
    .populate({
      path: 'application',
      select: 'status',
      populate: [
        { path: 'student', select: 'name email' },
        { path: 'course', select: 'name', populate: { path: 'university', select: 'name' } }
      ]
    });

  if (!commission) {
    throw createNotFoundError('Commission not found');
  }

  // Validate status change
  if (status === 'paid' && !commission.isApproved) {
    throw createValidationError('Commission must be approved before marking as paid');
  }

  const oldStatus = commission.status;
  commission.status = status;
  await commission.save();

  // Log status change in audit log
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.COMMISSION_STATUS_UPDATED, {
    commissionId,
    agentId: commission.agent._id,
    agentName: commission.agent.name,
    amount: commission.amount,
    statusChange: { from: oldStatus, to: status },
    applicationId: commission.application._id,
    studentName: commission.application.student.name,
    courseName: commission.application.course.name,
    universityName: commission.application.course.university.name
  });

  return commission;
};

module.exports = {
  getAllCommissions,
  getCommissionById,
  approveCommission,
  updateCommissionStatus
};
