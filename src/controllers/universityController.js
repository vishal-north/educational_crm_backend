const universityService = require('../services/universityService');
const { createSuccessResponse } = require('../utils/responses');

const getAllUniversities = async (req, res, next) => {
  try {
    const filters = {
      country: req.query.country,
      search: req.query.search
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await universityService.getAllUniversities(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Universities retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getUniversityById = async (req, res, next) => {
  try {
    const university = await universityService.getUniversityById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'University retrieved successfully',
      university
    ));
  } catch (error) {
    next(error);
  }
};

const createUniversity = async (req, res, next) => {
  try {
    const university = await universityService.createUniversity(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'University created successfully',
      university
    ));
  } catch (error) {
    next(error);
  }
};

const updateUniversity = async (req, res, next) => {
  try {
    const university = await universityService.updateUniversity(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'University updated successfully',
      university
    ));
  } catch (error) {
    next(error);
  }
};

const deleteUniversity = async (req, res, next) => {
  try {
    const result = await universityService.deleteUniversity(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUniversities,
  getUniversityById,
  createUniversity,
  updateUniversity,
  deleteUniversity
};