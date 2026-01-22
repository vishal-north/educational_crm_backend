const escalationService = require('../services/escalationService');
const { createSuccessResponse } = require('../utils/responses');

/**
 * Get all escalations
 */
const getAllEscalations = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      createdBy: req.query.createdBy
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await escalationService.getAllEscalations(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Escalations retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

/**
 * Get escalation by ID
 */
const getEscalationById = async (req, res, next) => {
  try {
    const escalation = await escalationService.getEscalationById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Escalation retrieved successfully',
      escalation
    ));
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new escalation
 */
const createEscalation = async (req, res, next) => {
  try {
    const escalation = await escalationService.createEscalation(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Escalation created successfully',
      escalation
    ));
  } catch (error) {
    next(error);
  }
};

/**
 * Accept an escalation
 */
const acceptEscalation = async (req, res, next) => {
  try {
    const escalation = await escalationService.acceptEscalation(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Escalation accepted successfully',
      escalation
    ));
  } catch (error) {
    next(error);
  }
};

/**
 * Reject an escalation
 */
const rejectEscalation = async (req, res, next) => {
  try {
    const escalation = await escalationService.rejectEscalation(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Escalation rejected successfully',
      escalation
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEscalations,
  getEscalationById,
  createEscalation,
  acceptEscalation,
  rejectEscalation
};
