const applicationService = require('../services/applicationService');
const { createSuccessResponse } = require('../utils/responses');

const getAllApplications = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      student: req.query.student,
      agent: req.query.agent,
      course: req.query.course
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await applicationService.getAllApplications(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Applications retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getApplicationById = async (req, res, next) => {
  try {
    const application = await applicationService.getApplicationById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Application retrieved successfully',
      application
    ));
  } catch (error) {
    next(error);
  }
};

const getApplicationsByStudent = async (req, res, next) => {
  try {
    const applications = await applicationService.getApplicationsByStudent(req.params.studentId, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Student applications retrieved successfully',
      applications
    ));
  } catch (error) {
    next(error);
  }
};

const createApplication = async (req, res, next) => {
  try {
    const application = await applicationService.createApplication(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Application created successfully',
      application
    ));
  } catch (error) {
    next(error);
  }
};

const updateApplicationStatus = async (req, res, next) => {
  try {
    const application = await applicationService.updateApplicationStatus(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Application status updated successfully',
      application
    ));
  } catch (error) {
    next(error);
  }
};

const deleteApplication = async (req, res, next) => {
  try {
    const result = await applicationService.deleteApplication(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllApplications,
  getApplicationById,
  getApplicationsByStudent,
  createApplication,
  updateApplicationStatus,
  deleteApplication
};