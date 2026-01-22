const Country = require('../models/Country');
const University = require('../models/University');
const User = require('../models/User');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createConflictError, createValidationError } = require('../utils/errors');

const getAllCountries = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  if (filters.search) {
    query.$or = [
      { countryName: { $regex: filters.search, $options: 'i' } },
      { countryCode: { $regex: filters.search, $options: 'i' } }
    ];
  }

  if (filters.minUniversities) {
    query.numberOfUniversities = { $gte: parseInt(filters.minUniversities) };
  }

  if (filters.maxUniversities) {
    query.numberOfUniversities = { ...query.numberOfUniversities, $lte: parseInt(filters.maxUniversities) };
  }

  const countries = await Country.find(query)
    .sort({ countryName: 1 })
    .skip(skip)
    .limit(limit);

  const total = await Country.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.COUNTRY, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    countries,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getCountryById = async (countryId, currentUser, req = null) => {
  const country = await Country.findById(countryId);

  if (!country) {
    throw createNotFoundError('Country not found');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.COUNTRY, countryId, ACTIVITY_ACTIONS.READ, req);

  return country;
};

const createCountry = async (countryData, currentUser, req = null) => {
  const { countryName, countryCode, numberOfUniversities, numberOfStudents } = countryData;

  // Check if country already exists
  const existingCountry = await Country.findOne({
    $or: [
      { countryName: { $regex: new RegExp(`^${countryName}$`, 'i') } },
      { countryCode: countryCode.toUpperCase() }
    ]
  });

  if (existingCountry) {
    throw createConflictError('Country with this name or code already exists');
  }

  const country = await Country.create({
    countryName,
    countryCode: countryCode.toUpperCase(),
    numberOfUniversities: numberOfUniversities || 0,
    numberOfStudents: numberOfStudents || 0
  });

  // Log creation
  await logResourceModification(currentUser._id, RESOURCE_TYPES.COUNTRY, country._id, ACTIVITY_ACTIONS.CREATE, {
    countryName,
    countryCode: countryCode.toUpperCase()
  }, req);

  return country;
};

const updateCountry = async (countryId, updateData, currentUser, req = null) => {
  const country = await Country.findById(countryId);
  if (!country) {
    throw createNotFoundError('Country not found');
  }

  // Check for conflicts if updating name or code
  if (updateData.countryName || updateData.countryCode) {
    const conflictQuery = { _id: { $ne: countryId } };
    
    if (updateData.countryName) {
      conflictQuery.countryName = { $regex: new RegExp(`^${updateData.countryName}$`, 'i') };
    }
    
    if (updateData.countryCode) {
      conflictQuery.countryCode = updateData.countryCode.toUpperCase();
    }

    const existingCountry = await Country.findOne(conflictQuery);
    if (existingCountry) {
      throw createConflictError('Country with this name or code already exists');
    }
  }

  // Prepare update data
  const updates = {};
  const allowedUpdates = ['countryName', 'countryCode', 'numberOfUniversities', 'numberOfStudents'];
  
  allowedUpdates.forEach(field => {
    if (updateData[field] !== undefined) {
      if (field === 'countryCode') {
        updates[field] = updateData[field].toUpperCase();
      } else {
        updates[field] = updateData[field];
      }
    }
  });

  if (Object.keys(updates).length === 0) {
    throw createValidationError('No valid fields to update');
  }

  const updatedCountry = await Country.findByIdAndUpdate(
    countryId,
    updates,
    { new: true, runValidators: true }
  );

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.COUNTRY, countryId, ACTIVITY_ACTIONS.UPDATE, {
    updatedFields: Object.keys(updates),
    updates
  }, req);

  return updatedCountry;
};

const deleteCountry = async (countryId, currentUser, req = null) => {
  const country = await Country.findById(countryId);
  if (!country) {
    throw createNotFoundError('Country not found');
  }

  // Check if country has universities
  const universityCount = await University.countDocuments({ country: country.countryName });
  if (universityCount > 0) {
    throw createConflictError(`Cannot delete country. ${universityCount} universities are associated with this country`);
  }

  await Country.findByIdAndDelete(countryId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.COUNTRY, countryId, ACTIVITY_ACTIONS.DELETE, {
    deletedCountryName: country.countryName,
    deletedCountryCode: country.countryCode
  }, req);

  return { message: 'Country deleted successfully' };
};

const updateCountryStats = async (countryName) => {
  try {
    // Update university count
    const universityCount = await University.countDocuments({ country: countryName });
    
    // Update student count (count users with student role who have applications to universities in this country)
    const studentCount = await User.aggregate([
      {
        $lookup: {
          from: 'applications',
          localField: '_id',
          foreignField: 'student',
          as: 'applications'
        }
      },
      {
        $lookup: {
          from: 'courses',
          localField: 'applications.course',
          foreignField: '_id',
          as: 'courses'
        }
      },
      {
        $lookup: {
          from: 'universities',
          localField: 'courses.university',
          foreignField: '_id',
          as: 'universities'
        }
      },
      {
        $match: {
          'universities.country': countryName
        }
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 }
        }
      }
    ]);

    const studentCountValue = studentCount.length > 0 ? studentCount[0].count : 0;

    await Country.findOneAndUpdate(
      { countryName },
      {
        numberOfUniversities: universityCount,
        numberOfStudents: studentCountValue
      }
    );

    console.log(`Updated stats for ${countryName}: ${universityCount} universities, ${studentCountValue} students`);
  } catch (error) {
    console.error(`Failed to update country stats for ${countryName}:`, error);
  }
};

module.exports = {
  getAllCountries,
  getCountryById,
  createCountry,
  updateCountry,
  deleteCountry,
  updateCountryStats
};