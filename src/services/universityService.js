const University = require('../models/University');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createConflictError } = require('../utils/errors');

const getAllUniversities = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  if (filters.country) {
    query.country = { $regex: filters.country, $options: 'i' };
  }
  
  if (filters.search) {
    query.$or = [
      { name: { $regex: filters.search, $options: 'i' } },
      { country: { $regex: filters.search, $options: 'i' } }
    ];
  }

  const universities = await University.find(query)
    .sort({ name: 1 })
    .skip(skip)
    .limit(limit);

  const total = await University.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.UNIVERSITY, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    universities,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getUniversityById = async (universityId, currentUser, req = null) => {
  const university = await University.findById(universityId);

  if (!university) {
    throw createNotFoundError('University not found');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.UNIVERSITY, universityId, ACTIVITY_ACTIONS.READ, req);

  return university;
};

const createUniversity = async (universityData, currentUser, req = null) => {
  const { name, country, establishedYear, type } = universityData;

  // Check if university already exists (case-insensitive)
  const existingUniversity = await University.findOne({
    name: { $regex: `^${name}$`, $options: 'i' },
    country: { $regex: `^${country}$`, $options: 'i' }
  });

  if (existingUniversity) {
    throw createConflictError(
      'University with this name already exists in this country'
    );
  }

  const university = await University.create({
    name,
    country,
    establishedYear,
    type
  });

  // Log creation
  await logResourceModification(
    currentUser._id,
    RESOURCE_TYPES.UNIVERSITY,
    university._id,
    ACTIVITY_ACTIONS.CREATE,
    {
      name,
      country,
      establishedYear,
      type
    },
    req
  );

  return university;
};

const updateUniversity = async (universityId, updateData, currentUser, req = null) => {
  const university = await University.findById(universityId);

  if (!university) {
    throw createNotFoundError('University not found');
  }

  // Track changes for logging
  const changes = {};
  const originalData = {
    name: university.name,
    country: university.country
  };

  // Check for conflicts if name or country is being changed
  if (updateData.name || updateData.country) {
    const newName = updateData.name || university.name;
    const newCountry = updateData.country || university.country;
    
    const existingUniversity = await University.findOne({
      _id: { $ne: universityId },
      name: { $regex: `^${newName}$`, $options: 'i' },
      country: { $regex: `^${newCountry}$`, $options: 'i' }
    });
    
    if (existingUniversity) {
      throw createConflictError('University with this name already exists in this country');
    }
  }

  // Update fields
  if (updateData.name !== undefined) {
    university.name = updateData.name;
    changes.name = { from: originalData.name, to: updateData.name };
  }
  
  if (updateData.country !== undefined) {
    university.country = updateData.country;
    changes.country = { from: originalData.country, to: updateData.country };
  }

  await university.save();

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.UNIVERSITY, universityId, ACTIVITY_ACTIONS.UPDATE, changes, req);

  return university;
};

const deleteUniversity = async (universityId, currentUser, req = null) => {
  const university = await University.findById(universityId);

  if (!university) {
    throw createNotFoundError('University not found');
  }

  // Check if university has associated courses
  const Course = require('../models/Course');
  const courseCount = await Course.countDocuments({ university: universityId });
  
  if (courseCount > 0) {
    throw createConflictError('Cannot delete university with associated courses');
  }

  await University.findByIdAndDelete(universityId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.UNIVERSITY, universityId, ACTIVITY_ACTIONS.DELETE, {
    deletedName: university.name,
    deletedCountry: university.country
  }, req);

  return { message: 'University deleted successfully' };
};

module.exports = {
  getAllUniversities,
  getUniversityById,
  createUniversity,
  updateUniversity,
  deleteUniversity
};