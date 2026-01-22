const Course = require('../models/Course');
const University = require('../models/University');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createConflictError, createValidationError } = require('../utils/errors');

const getAllCourses = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  if (filters.university) {
    query.university = filters.university;
  }
  
  if (filters.level) {
    query.level = filters.level;
  }
  
  // NEW: Filter by intake
  if (filters.intake) {
    query.intake = filters.intake;
  }
  
  // NEW: Filter by course status
  if (filters.courseStatus) {
    query.courseStatus = filters.courseStatus;
  }
  
  if (filters.minFees !== undefined) {
    query.fees = { ...query.fees, $gte: filters.minFees };
  }
  
  if (filters.maxFees !== undefined) {
    query.fees = { ...query.fees, $lte: filters.maxFees };
  }
  
  if (filters.search) {
    query.$text = { $search: filters.search };
  }

  const courses = await Course.find(query)
    .populate('university', 'name country address website')
    .populate('intake', 'intakeName startDate status')
    .sort(filters.search ? { score: { $meta: 'textScore' } } : { name: 1 })
    .skip(skip)
    .limit(limit);

  const total = await Course.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.COURSE, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    courses,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getCourseById = async (courseId, currentUser, req = null) => {
  const course = await Course.findById(courseId)
    .populate('university', 'name country address website establishedYear ranking')
    .populate('intake', 'intakeName startDate status');

  if (!course) {
    throw createNotFoundError('Course not found');
  }

  // Update course status before returning
  await course.updateCourseStatus();
  await course.save();

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.COURSE, courseId, ACTIVITY_ACTIONS.READ, req);

  return course;
};

const createCourse = async (courseData, currentUser, req = null) => {
  const { 
    name, 
    university: universityId, 
    description, 
    fees, 
    duration, 
    level,
    intake: intakeId,
    applicationStartDate,
    applicationEndDate,
    eligibilityCriteria,
    availableSeats,
    applicationFee
  } = courseData;

  // Verify university exists
  const university = await University.findById(universityId);
  if (!university) {
    throw createNotFoundError('University not found');
  }

  // Verify intake exists if provided
  if (intakeId) {
    const Intake = require('../models/Intake');
    const intake = await Intake.findById(intakeId);
    if (!intake) {
      throw createNotFoundError('Intake not found');
    }

    // Validate dates if both are provided
    if (applicationStartDate && applicationEndDate) {
      const startDate = new Date(applicationStartDate);
      const endDate = new Date(applicationEndDate);
      const intakeStart = new Date(intake.startDate);

      if (startDate >= endDate) {
        throw createValidationError('Application start date must be before end date');
      }

      if (endDate > intakeStart) {
        throw createValidationError('Application end date must be before or equal to intake start date');
      }
    }
  }

  // Check if course already exists at this university
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const existingCourse = await Course.findOne({
    name: { $regex: `^${escapedName}$`, $options: 'i' },
    university: universityId
  });
  
  if (existingCourse) {
    throw createConflictError('Course with this name already exists at this university');
  }

  const course = await Course.create({
    name,
    university: universityId,
    description,
    fees,
    duration,
    level,
    intake: intakeId,
    applicationStartDate,
    applicationEndDate,
    eligibilityCriteria,
    availableSeats,
    applicationFee
  });

  // Populate for response
  await course.populate([
    { path: 'university', select: 'name country address' },
    { path: 'intake', select: 'intakeName startDate status' }
  ]);

  // Log creation
  await logResourceModification(currentUser._id, RESOURCE_TYPES.COURSE, course._id, ACTIVITY_ACTIONS.CREATE, {
    name,
    universityId,
    universityName: university.name,
    level,
    fees,
    intakeId,
    applicationStartDate,
    applicationEndDate
  }, req);

  return course;
};

const updateCourse = async (courseId, updateData, currentUser, req = null) => {
  const course = await Course.findById(courseId)
    .populate('university', 'name country')
    .populate('intake', 'intakeName startDate');

  if (!course) {
    throw createNotFoundError('Course not found');
  }

  // Track changes for logging
  const changes = {};
  const originalData = {
    name: course.name,
    university: course.university._id,
    description: course.description,
    fees: course.fees,
    duration: course.duration,
    level: course.level,
    intake: course.intake?._id,
    applicationStartDate: course.applicationStartDate,
    applicationEndDate: course.applicationEndDate
  };

  // Verify new university exists if being changed
  if (updateData.university && updateData.university !== course.university._id.toString()) {
    const newUniversity = await University.findById(updateData.university);
    if (!newUniversity) {
      throw createNotFoundError('New university not found');
    }
  }

  // Verify new intake exists if being changed
  if (updateData.intake && updateData.intake !== course.intake?._id.toString()) {
    const Intake = require('../models/Intake');
    const newIntake = await Intake.findById(updateData.intake);
    if (!newIntake) {
      throw createNotFoundError('New intake not found');
    }
  }

  // Validate dates if being updated
  if (updateData.applicationStartDate || updateData.applicationEndDate || updateData.intake) {
    const startDate = new Date(updateData.applicationStartDate || course.applicationStartDate);
    const endDate = new Date(updateData.applicationEndDate || course.applicationEndDate);
    
    if (startDate && endDate && startDate >= endDate) {
      throw createValidationError('Application start date must be before end date');
    }

    // Check against intake start date if intake is set
    const intakeId = updateData.intake || course.intake?._id;
    if (intakeId && endDate) {
      const Intake = require('../models/Intake');
      const intake = await Intake.findById(intakeId);
      if (intake && endDate > new Date(intake.startDate)) {
        throw createValidationError('Application end date must be before or equal to intake start date');
      }
    }
  }

  // Check for conflicts if name or university is being changed
  if (updateData.name || updateData.university) {
    const newName = updateData.name || course.name;
    const newUniversityId = updateData.university || course.university._id;
    
    const escapedNewName = newName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingCourse = await Course.findOne({
      _id: { $ne: courseId },
      name: { $regex: `^${escapedNewName}$`, $options: 'i' },
      university: newUniversityId
    });
    
    if (existingCourse) {
      throw createConflictError('Course with this name already exists at this university');
    }
  }

  // Update fields
  if (updateData.name !== undefined) {
    course.name = updateData.name;
    changes.name = { from: originalData.name, to: updateData.name };
  }
  
  if (updateData.university !== undefined) {
    course.university = updateData.university;
    changes.university = { from: originalData.university, to: updateData.university };
  }
  
  if (updateData.description !== undefined) {
    course.description = updateData.description;
    changes.description = { from: originalData.description, to: updateData.description };
  }
  
  if (updateData.fees !== undefined) {
    course.fees = updateData.fees;
    changes.fees = { from: originalData.fees, to: updateData.fees };
  }
  
  if (updateData.duration !== undefined) {
    course.duration = updateData.duration;
    changes.duration = { from: originalData.duration, to: updateData.duration };
  }
  
  if (updateData.level !== undefined) {
    course.level = updateData.level;
    changes.level = { from: originalData.level, to: updateData.level };
  }

  if (updateData.intake !== undefined) {
    course.intake = updateData.intake;
    changes.intake = { from: originalData.intake, to: updateData.intake };
  }

  if (updateData.applicationStartDate !== undefined) {
    course.applicationStartDate = updateData.applicationStartDate;
    changes.applicationStartDate = { from: originalData.applicationStartDate, to: updateData.applicationStartDate };
  }

  if (updateData.applicationEndDate !== undefined) {
    course.applicationEndDate = updateData.applicationEndDate;
    changes.applicationEndDate = { from: originalData.applicationEndDate, to: updateData.applicationEndDate };
  }

  if (updateData.eligibilityCriteria !== undefined) {
    course.eligibilityCriteria = updateData.eligibilityCriteria;
  }

  if (updateData.availableSeats !== undefined) {
    course.availableSeats = updateData.availableSeats;
  }

  if (updateData.applicationFee !== undefined) {
    course.applicationFee = updateData.applicationFee;
  }

  await course.save();
  
  // Re-populate for response
  await course.populate([
    { path: 'university', select: 'name country address' },
    { path: 'intake', select: 'intakeName startDate status' }
  ]);

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.COURSE, courseId, ACTIVITY_ACTIONS.UPDATE, changes, req);

  return course;
};

const deleteCourse = async (courseId, currentUser, req = null) => {
  const course = await Course.findById(courseId).populate('university', 'name country');

  if (!course) {
    throw createNotFoundError('Course not found');
  }

  // Check if course has associated applications
  const Application = require('../models/Application');
  const applicationCount = await Application.countDocuments({ course: courseId });
  
  if (applicationCount > 0) {
    throw createConflictError('Cannot delete course with associated applications');
  }

  await Course.findByIdAndDelete(courseId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.COURSE, courseId, ACTIVITY_ACTIONS.DELETE, {
    deletedName: course.name,
    deletedUniversity: course.university.name,
    deletedLevel: course.level
  }, req);

  return { message: 'Course deleted successfully' };
};

const searchCourses = async (searchQuery, filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build aggregation pipeline for advanced search
  const pipeline = [];

  // Match stage
  const matchStage = {};
  
  if (searchQuery) {
    matchStage.$text = { $search: searchQuery };
  }
  
  if (filters.university) {
    matchStage.university = filters.university;
  }
  
  if (filters.level) {
    matchStage.level = filters.level;
  }

  if (filters.intake) {
    matchStage.intake = filters.intake;
  }

  if (filters.courseStatus) {
    matchStage.courseStatus = filters.courseStatus;
  }
  
  if (filters.minFees !== undefined || filters.maxFees !== undefined) {
    matchStage.fees = {};
    if (filters.minFees !== undefined) matchStage.fees.$gte = filters.minFees;
    if (filters.maxFees !== undefined) matchStage.fees.$lte = filters.maxFees;
  }

  if (Object.keys(matchStage).length > 0) {
    pipeline.push({ $match: matchStage });
  }

  // Add text score for sorting if search query exists
  if (searchQuery) {
    pipeline.push({ $addFields: { score: { $meta: 'textScore' } } });
  }

  // Lookup university details
  pipeline.push({
    $lookup: {
      from: 'universities',
      localField: 'university',
      foreignField: '_id',
      as: 'university'
    }
  });

  pipeline.push({
    $unwind: '$university'
  });

  // Lookup intake details
  pipeline.push({
    $lookup: {
      from: 'intakes',
      localField: 'intake',
      foreignField: '_id',
      as: 'intake'
    }
  });

  pipeline.push({
    $unwind: {
      path: '$intake',
      preserveNullAndEmptyArrays: true
    }
  });

  // Sort stage
  const sortStage = searchQuery 
    ? { score: { $meta: 'textScore' }, name: 1 }
    : { name: 1 };
  
  pipeline.push({ $sort: sortStage });

  // Pagination
  pipeline.push({ $skip: skip });
  pipeline.push({ $limit: limit });

  const courses = await Course.aggregate(pipeline);

  // Get total count
  const countPipeline = [...pipeline.slice(0, -2)]; // Remove skip and limit
  countPipeline.push({ $count: 'total' });
  const countResult = await Course.aggregate(countPipeline);
  const total = countResult.length > 0 ? countResult[0].total : 0;

  // Log search
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.COURSE, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    courses,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    },
    searchQuery
  };
};

// NEW: Get courses by intake
const getCoursesByIntake = async (intakeId, filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  const query = { intake: intakeId };

  if (filters.courseStatus) {
    query.courseStatus = filters.courseStatus;
  }

  if (filters.level) {
    query.level = filters.level;
  }

  const courses = await Course.find(query)
    .populate('university', 'name country address')
    .populate('intake', 'intakeName startDate status')
    .sort({ name: 1 })
    .skip(skip)
    .limit(limit);

  const total = await Course.countDocuments(query);

  await logResourceAccess(currentUser._id, RESOURCE_TYPES.COURSE, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    courses,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

// NEW: Get available (open) courses
const getAvailableCourses = async (filters = {}, pagination = {}, currentUser, req = null) => {
  filters.courseStatus = 'open';
  return getAllCourses(filters, pagination, currentUser, req);
};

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
