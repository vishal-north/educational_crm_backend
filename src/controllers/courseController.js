const courseService = require('../services/courseService');
const { asyncHandler } = require('../middleware/errorHandler');

const getAllCourses = asyncHandler(async (req, res) => {
  const filters = {
    university: req.query.university,
    level: req.query.level,
    minFees: req.query.minFees,
    maxFees: req.query.maxFees,
    search: req.query.search,
    intake: req.query.intake,
    courseStatus: req.query.courseStatus
  };

  const pagination = req.pagination || { page: 1, limit: 10 };

  const result = await courseService.getAllCourses(filters, pagination, req.user, req);

  res.status(200).json({
    success: true,
    data: result
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const course = await courseService.getCourseById(id, req.user, req);

  res.status(200).json({
    success: true,
    data: { course }
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const courseData = req.body;
  const course = await courseService.createCourse(courseData, req.user, req);

  res.status(201).json({
    success: true,
    message: 'Course created successfully',
    data: { course }
  });
});

const updateCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  
  const course = await courseService.updateCourse(id, updateData, req.user, req);

  res.status(200).json({
    success: true,
    message: 'Course updated successfully',
    data: { course }
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await courseService.deleteCourse(id, req.user, req);

  res.status(200).json({
    success: true,
    message: result.message
  });
});

const searchCourses = asyncHandler(async (req, res) => {
  const { q: searchQuery } = req.query;
  
  const filters = {
    university: req.query.university,
    level: req.query.level,
    minFees: req.query.minFees,
    maxFees: req.query.maxFees,
    intake: req.query.intake,
    courseStatus: req.query.courseStatus
  };

  const pagination = req.pagination || { page: 1, limit: 10 };

  const result = await courseService.searchCourses(searchQuery, filters, pagination, req.user, req);

  res.status(200).json({
    success: true,
    data: result
  });
});

// NEW: Get courses by intake
const getCoursesByIntake = asyncHandler(async (req, res) => {
  const { intakeId } = req.params;
  
  const filters = {
    courseStatus: req.query.courseStatus,
    level: req.query.level
  };

  const pagination = req.pagination || { page: 1, limit: 10 };

  const result = await courseService.getCoursesByIntake(intakeId, filters, pagination, req.user, req);

  res.status(200).json({
    success: true,
    data: result
  });
});

// NEW: Get available (open) courses
const getAvailableCourses = asyncHandler(async (req, res) => {
  const filters = {
    university: req.query.university,
    level: req.query.level,
    minFees: req.query.minFees,
    maxFees: req.query.maxFees,
    intake: req.query.intake
  };

  const pagination = req.pagination || { page: 1, limit: 10 };

  const result = await courseService.getAvailableCourses(filters, pagination, req.user, req);

  res.status(200).json({
    success: true,
    data: result
  });
});

module.exports = {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  searchCourses,
  getCoursesByIntake,
  getAvailableCourses
};
