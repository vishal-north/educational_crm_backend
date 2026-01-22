const commissionService = require('../services/commissionService');

/**
 * Get all commissions
 */
const getAllCommissions = async (req, res, next) => {
  try {
    const filters = {
      agent: req.query.agent,
      status: req.query.status,
      isApproved: req.query.isApproved
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await commissionService.getAllCommissions(filters, pagination, req.user);

    res.json({
      success: true,
      data: result.commissions,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get commission by ID
 */
const getCommissionById = async (req, res, next) => {
  try {
    const commission = await commissionService.getCommissionById(req.params.id, req.user);

    res.json({
      success: true,
      data: commission
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve a commission
 */
const approveCommission = async (req, res, next) => {
  try {
    const commission = await commissionService.approveCommission(req.params.id, req.user);

    res.json({
      success: true,
      message: 'Commission approved successfully',
      data: commission
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update commission status
 */
const updateCommissionStatus = async (req, res, next) => {
  try {
    const commission = await commissionService.updateCommissionStatus(
      req.params.id,
      req.body,
      req.user
    );

    res.json({
      success: true,
      message: 'Commission status updated successfully',
      data: commission
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCommissions,
  getCommissionById,
  approveCommission,
  updateCommissionStatus
};
