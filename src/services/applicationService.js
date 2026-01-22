const Application = require('../models/Application');
const Course = require('../models/Course');
const User = require('../models/User');
const Commission = require('../models/Commission');
const { checkOwnership, canModify } = require('../utils/ownership');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createAuthorizationError, createConflictError } = require('../utils/errors');

const getAllApplications = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query based on user role and ownership
  const query = {};
  
  // Role-based filtering
  const userRole = currentUser.role.name;
  
  if (userRole === 'student') {
    // Students can only see their own applications
    query.student = currentUser._id;
  } else if (userRole === 'agent') {
    // Agents can only see applications they created
    query.agent = currentUser._id;
  }
  // Operations, managers, admins, and superadmins can see all applications
  
  // Apply additional filters
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.student) {
    query.student = filters.student;
  }
  
  if (filters.agent) {
    query.agent = filters.agent;
  }
  
  if (filters.course) {
    query.course = filters.course;
  }

  const applications = await Application.find(query)
    .populate('student', 'name email')
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level fees duration applicationStartDate applicationEndDate courseStatus',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .populate('intake', 'intakeName startDate')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Application.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.APPLICATION, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    applications,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getApplicationById = async (applicationId, currentUser, req = null) => {
  const application = await Application.findById(applicationId)
    .populate('student', 'name email profile')
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level fees duration description applicationStartDate applicationEndDate courseStatus',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .populate('intake', 'intakeName startDate');

  if (!application) {
    throw createNotFoundError('Application not found');
  }

  // Check ownership
  if (!checkOwnership(currentUser, application, RESOURCE_TYPES.APPLICATION)) {
    throw createAuthorizationError('Access denied to this application');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.APPLICATION, applicationId, ACTIVITY_ACTIONS.READ, req);

  return application;
};

const getApplicationsByStudent = async (studentId, currentUser, req = null) => {
  // Check if current user can access this student's applications
  const userRole = currentUser.role.name;
  
  if (userRole === 'student' && currentUser._id.toString() !== studentId) {
    throw createAuthorizationError('Access denied to other student applications');
  }

  const applications = await Application.find({ student: studentId })
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level fees duration applicationStartDate applicationEndDate courseStatus',
      populate: {
        path: 'university',
        select: 'name country'
      }
    })
    .populate('intake', 'intakeName startDate')
    .sort({ createdAt: -1 });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.APPLICATION, null, ACTIVITY_ACTIONS.READ, req);

  return applications;
};

const createApplication = async (applicationData, currentUser, req = null) => {
  const { student: studentId, course: courseId } = applicationData;
  const userRole = currentUser.role.name;

  // Verify course exists and populate intake
  const course = await Course.findById(courseId)
    .populate('university', 'name country')
    .populate('intake', 'startDate intakeName');
    
  if (!course) {
    throw createNotFoundError('Course not found');
  }

  // Verify student exists
  const student = await User.findById(studentId).populate('role', 'name');
  if (!student || student.role.name !== 'student') {
    throw createNotFoundError('Student not found');
  }

  // Check permissions
  if (userRole === 'student' && currentUser._id.toString() !== studentId) {
    throw createAuthorizationError('Students can only create applications for themselves');
  }

  // NEW: Validate application dates
  const now = new Date();
  
  if (course.applicationStartDate && course.applicationEndDate) {
    // Check if applications haven't opened yet
    if (now < course.applicationStartDate) {
      const startDateStr = course.applicationStartDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      throw createValidationError(
        `Applications for this course haven't opened yet. Applications will open on ${startDateStr}.`
      );
    }

    // Check if applications are closed
    if (now > course.applicationEndDate) {
      const endDateStr = course.applicationEndDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      throw createValidationError(
        `Applications for this course are closed. The application deadline was ${endDateStr}.`
      );
    }

    // Update course status before proceeding
    await course.updateCourseStatus();
    await course.save();

    // Check if course is open
    if (course.courseStatus !== 'open') {
      throw createValidationError(
        `This course is currently ${course.courseStatus}. Applications are only accepted for courses with 'open' status.`
      );
    }
  }

  // Check if application already exists for this student and course
  const existingApplication = await Application.findOne({
    student: studentId,
    course: courseId
  });

  if (existingApplication) {
    throw createConflictError('Application already exists for this student and course');
  }

  // Create application
  const applicationCreateData = {
    student: studentId,
    course: courseId,
    status: 'pending',
    appliedAt: new Date()
  };

  // Set intake from course if available
  if (course.intake) {
    applicationCreateData.intake = course.intake._id;
  }

  // If created by an agent, associate the agent
  if (userRole === 'agent') {
    applicationCreateData.agent = currentUser._id;
  } else if (student.createdBy) {
    // If student was created by an agent, automatically link that agent
    const creator = await User.findById(student.createdBy).populate('role', 'name');
    if (creator && creator.role.name === 'agent') {
      applicationCreateData.agent = student.createdBy;
      console.log(`Auto-linked application to agent ${student.createdBy} who created the student`);
    }
  }

  const application = await Application.create(applicationCreateData);

  // Populate for response
  await application.populate([
    { path: 'student', select: 'name email' },
    { path: 'agent', select: 'name email' },
    {
      path: 'course',
      select: 'name level fees duration applicationStartDate applicationEndDate courseStatus',
      populate: {
        path: 'university',
        select: 'name country'
      }
    },
    { path: 'intake', select: 'intakeName startDate' }
  ]);

  // Log creation
  await logResourceModification(currentUser._id, RESOURCE_TYPES.APPLICATION, application._id, ACTIVITY_ACTIONS.CREATE, {
    studentId,
    courseId,
    courseName: course.name,
    universityName: course.university.name,
    agentId: applicationCreateData.agent,
    intakeId: applicationCreateData.intake
  }, req);

  return application;
};

const updateApplicationStatus = async (applicationId, statusData, currentUser, req = null) => {
  const { status } = statusData;
  const userRole = currentUser.role.name;

  const application = await Application.findById(applicationId)
    .populate('student', 'name email')
    .populate('agent', 'name email')
    .populate({
      path: 'course',
      select: 'name level fees',
      populate: {
        path: 'university',
        select: 'name country'
      }
    });

  if (!application) {
    throw createNotFoundError('Application not found');
  }

  // Check modification permissions
  if (!canModify(currentUser, application, RESOURCE_TYPES.APPLICATION)) {
    throw createAuthorizationError('Permission denied to modify this application');
  }

  // Only operations, managers, and admins can change status
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can update application status');
  }

  const oldStatus = application.status;
  application.status = status;
  await application.save();

  // Create commission if application is approved and has an agent
  if (status === 'approved' && application.agent && oldStatus !== 'approved') {
    await createCommissionForApplication(application);
  }

  // Log status update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.APPLICATION, applicationId, ACTIVITY_ACTIONS.UPDATE, {
    statusChange: { from: oldStatus, to: status },
    studentName: application.student.name,
    courseName: application.course.name
  }, req);

  return application;
};

const createCommissionForApplication = async (application) => {
  try {
    // Check if commission already exists
    const existingCommission = await Commission.findOne({
      application: application._id
    });

    if (existingCommission) {
      return; // Commission already exists
    }

    // Calculate commission amount (example: 5% of course fees or fixed amount)
    const courseFees = application.course.fees || 0;
    const commissionRate = 0.05; // 5%
    const minCommission = 100; // Minimum commission amount
    const commissionAmount = Math.max(courseFees * commissionRate, minCommission);

    // Create commission
    await Commission.create({
      agent: application.agent,
      application: application._id,
      amount: commissionAmount,
      status: 'pending'
    });

    console.log(`Commission created for application ${application._id}: $${commissionAmount}`);
  } catch (error) {
    console.error('Failed to create commission:', error);
    // Don't throw error to avoid breaking the main application approval flow
  }
};

const deleteApplication = async (applicationId, currentUser, req = null) => {
  const application = await Application.findById(applicationId)
    .populate('student', 'name email')
    .populate('course', 'name');

  if (!application) {
    throw createNotFoundError('Application not found');
  }

  // Check ownership and permissions
  if (!checkOwnership(currentUser, application, RESOURCE_TYPES.APPLICATION)) {
    throw createAuthorizationError('Access denied to this application');
  }

  // Only allow deletion if application is in pending status
  if (application.status !== 'pending') {
    throw createConflictError('Can only delete applications in pending status');
  }

  await Application.findByIdAndDelete(applicationId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.APPLICATION, applicationId, ACTIVITY_ACTIONS.DELETE, {
    deletedStudentName: application.student.name,
    deletedCourseName: application.course.name,
    deletedStatus: application.status
  }, req);

  return { message: 'Application deleted successfully' };
};

module.exports = {
  getAllApplications,
  getApplicationById,
  getApplicationsByStudent,
  createApplication,
  updateApplicationStatus,
  deleteApplication
};