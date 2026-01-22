const Intake = require('../models/Intake');
const Application = require('../models/Application');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createConflictError, createValidationError } = require('../utils/errors');

const getAllIntakes = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  if (filters.search) {
    query.intakeName = { $regex: filters.search, $options: 'i' };
  }

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.startDateFrom || filters.startDateTo) {
    query.startDate = {};
    if (filters.startDateFrom) {
      query.startDate.$gte = new Date(filters.startDateFrom);
    }
    if (filters.startDateTo) {
      query.startDate.$lte = new Date(filters.startDateTo);
    }
  }

  const intakes = await Intake.find(query)
    .sort({ startDate: 1 })
    .skip(skip)
    .limit(limit);

  const total = await Intake.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.INTAKE, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    intakes,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getIntakeById = async (intakeId, currentUser, req = null) => {
  const intake = await Intake.findById(intakeId);

  if (!intake) {
    throw createNotFoundError('Intake not found');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.INTAKE, intakeId, ACTIVITY_ACTIONS.READ, req);

  return intake;
};

const createIntake = async (intakeData, currentUser, req = null) => {
  const { intakeName, startDate, expectedApplications, status } = intakeData;

  // Check if intake with same name and start date already exists
  const existingIntake = await Intake.findOne({
    intakeName: { $regex: new RegExp(`^${intakeName}$`, 'i') },
    startDate: new Date(startDate)
  });

  if (existingIntake) {
    throw createConflictError('Intake with this name and start date already exists');
  }

  // Validate start date is not in the past (unless it's for historical data)
  const startDateObj = new Date(startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (startDateObj < today && status !== 'close') {
    throw createValidationError('Start date cannot be in the past for active intakes');
  }

  const intake = await Intake.create({
    intakeName,
    startDate: startDateObj,
    expectedApplications: expectedApplications || 0,
    status: status || 'incoming'
  });

  // Log creation
  await logResourceModification(currentUser._id, RESOURCE_TYPES.INTAKE, intake._id, ACTIVITY_ACTIONS.CREATE, {
    intakeName,
    startDate: startDateObj,
    status: status || 'incoming'
  }, req);

  return intake;
};

const updateIntake = async (intakeId, updateData, currentUser, req = null) => {
  const intake = await Intake.findById(intakeId);
  if (!intake) {
    throw createNotFoundError('Intake not found');
  }

  // Check for conflicts if updating name or start date
  if (updateData.intakeName || updateData.startDate) {
    const conflictQuery = { _id: { $ne: intakeId } };
    
    if (updateData.intakeName) {
      conflictQuery.intakeName = { $regex: new RegExp(`^${updateData.intakeName}$`, 'i') };
    }
    
    if (updateData.startDate) {
      conflictQuery.startDate = new Date(updateData.startDate);
    }

    const existingIntake = await Intake.findOne(conflictQuery);
    if (existingIntake) {
      throw createConflictError('Intake with this name and start date already exists');
    }
  }

  // Validate start date if being updated
  if (updateData.startDate) {
    const startDateObj = new Date(updateData.startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (startDateObj < today && updateData.status !== 'close' && intake.status !== 'close') {
      throw createValidationError('Start date cannot be in the past for active intakes');
    }
  }

  // Prepare update data
  const updates = {};
  const allowedUpdates = ['intakeName', 'startDate', 'expectedApplications', 'status'];
  
  allowedUpdates.forEach(field => {
    if (updateData[field] !== undefined) {
      if (field === 'startDate') {
        updates[field] = new Date(updateData[field]);
      } else {
        updates[field] = updateData[field];
      }
    }
  });

  if (Object.keys(updates).length === 0) {
    throw createValidationError('No valid fields to update');
  }

  const updatedIntake = await Intake.findByIdAndUpdate(
    intakeId,
    updates,
    { new: true, runValidators: true }
  );

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.INTAKE, intakeId, ACTIVITY_ACTIONS.UPDATE, {
    updatedFields: Object.keys(updates),
    updates
  }, req);

  return updatedIntake;
};

const deleteIntake = async (intakeId, currentUser, req = null) => {
  const intake = await Intake.findById(intakeId);
  if (!intake) {
    throw createNotFoundError('Intake not found');
  }

  // Check if intake has associated applications (if you want to prevent deletion)
  // This is optional - you might want to allow deletion even with applications
  const applicationCount = await Application.countDocuments({
    createdAt: {
      $gte: intake.startDate,
      $lt: new Date(intake.startDate.getTime() + 365 * 24 * 60 * 60 * 1000) // Within a year of intake start
    }
  });

  if (applicationCount > 0 && intake.status !== 'close') {
    throw createConflictError(`Cannot delete active intake. ${applicationCount} applications may be associated with this intake period`);
  }

  await Intake.findByIdAndDelete(intakeId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.INTAKE, intakeId, ACTIVITY_ACTIONS.DELETE, {
    deletedIntakeName: intake.intakeName,
    deletedStartDate: intake.startDate,
    deletedStatus: intake.status
  }, req);

  return { message: 'Intake deleted successfully' };
};

const getActiveIntakes = async (currentUser, req = null) => {
  const activeIntakes = await Intake.find({
    status: { $in: ['open', 'in_progress'] }
  }).sort({ startDate: 1 });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.INTAKE, null, ACTIVITY_ACTIONS.READ, req);

  return activeIntakes;
};

const getUpcomingIntakes = async (currentUser, req = null) => {
  const today = new Date();
  const upcomingIntakes = await Intake.find({
    status: 'incoming',
    startDate: { $gte: today }
  }).sort({ startDate: 1 }).limit(10);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.INTAKE, null, ACTIVITY_ACTIONS.READ, req);

  return upcomingIntakes;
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