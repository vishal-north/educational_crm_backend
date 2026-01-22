const intakeService = require('../services/intakeService');
const { createSuccessResponse } = require('../utils/responses');

const getAllIntakes = async (req, res, next) => {
  try {
    const filters = {
      search: req.query.search,
      status: req.query.status,
      startDateFrom: req.query.startDateFrom,
      startDateTo: req.query.startDateTo
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await intakeService.getAllIntakes(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Intakes retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getIntakeById = async (req, res, next) => {
  try {
    const intake = await intakeService.getIntakeById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Intake retrieved successfully',
      intake
    ));
  } catch (error) {
    next(error);
  }
};

const createIntake = async (req, res, next) => {
  try {
    const intake = await intakeService.createIntake(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Intake created successfully',
      intake
    ));
  } catch (error) {
    next(error);
  }
};

const updateIntake = async (req, res, next) => {
  try {
    const intake = await intakeService.updateIntake(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Intake updated successfully',
      intake
    ));
  } catch (error) {
    next(error);
  }
};

const deleteIntake = async (req, res, next) => {
  try {
    const result = await intakeService.deleteIntake(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

const getActiveIntakes = async (req, res, next) => {
  try {
    const intakes = await intakeService.getActiveIntakes(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Active intakes retrieved successfully',
      intakes
    ));
  } catch (error) {
    next(error);
  }
};

const getUpcomingIntakes = async (req, res, next) => {
  try {
    const intakes = await intakeService.getUpcomingIntakes(req.user, req);

    res.status(200).json(createSuccessResponse(
      'Upcoming intakes retrieved successfully',
      intakes
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllIntakes,
  getIntakeById,
  createIntake,
  updateIntake,
  deleteIntake,
  getActiveIntakes,
  getUpcomingIntakes
};