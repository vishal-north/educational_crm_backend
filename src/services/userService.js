const User = require('../models/User');
const Role = require('../models/Role');
const { hashPassword } = require('../utils/password');
const { checkOwnership, canModify, canDelete } = require('../utils/ownership');
const { logAuditAction, logResourceAccess, logResourceModification, AUDIT_ACTIONS, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createAuthorizationError, createConflictError } = require('../utils/errors');

const getAllUsers = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  if (filters.role) {
    const roleDoc = await Role.findOne({ name: filters.role });
    if (roleDoc) query.role = roleDoc._id;
  }
  
  if (filters.isActive !== undefined) query.isActive = filters.isActive;
  if (filters.isApproved !== undefined) query.isApproved = filters.isApproved;
  
  if (filters.search) {
    query.$or = [
      { firstName: { $regex: filters.search, $options: 'i' } },
      { lastName: { $regex: filters.search, $options: 'i' } },
      { name: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } }
    ];
  }

  // Get users with populated roles
  const users = await User.find(query)
    .populate('role', 'name')
    .select('-password -refreshTokens')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.USER, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getUserById = async (userId, currentUser, req = null) => {
  const user = await User.findById(userId)
    .populate('role', 'name')
    .select('-password -refreshTokens');

  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Check ownership with special case for agents viewing students
  const userRole = currentUser.role.name;
  const canAccess = 
    checkOwnership(currentUser, user, RESOURCE_TYPES.USER) ||
    (userRole === 'agent' && user.role.name === 'student'); // Agents can view any student

  if (!canAccess) {
    throw createAuthorizationError('Access denied to this user');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.USER, userId, ACTIVITY_ACTIONS.READ, req);

  return user;
};

const getDocumentStatus = async (userId, currentUser, req = null) => {
  const user = await User.findById(userId)
    .populate('role', 'name')
    .select('profile.documentStatus firstName lastName email role');

  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Check ownership - students can view their own, agents can view students they manage
  const canAccess = 
    currentUser._id.toString() === userId || // Own profile
    currentUser.role.name === 'admin' || // Admin access
    currentUser.role.name === 'superadmin' || // Superadmin access
    (currentUser.role.name === 'agent' && user.role.name === 'student'); // Agent viewing student

  if (!canAccess) {
    throw createAuthorizationError('Access denied to this user\'s document status');
  }

  // Get document status using the model method
  const documentStatus = user.getDocumentStatus();

  // Add summary information
  const uploadedCount = Object.values(documentStatus).filter(doc => doc.uploaded).length;
  const totalDocuments = Object.keys(documentStatus).length;
  const pendingDocuments = Object.keys(documentStatus).filter(key => !documentStatus[key].uploaded);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.USER, userId, ACTIVITY_ACTIONS.READ, req);

  return {
    userId: user._id,
    userName: user.firstName + ' ' + user.lastName,
    userEmail: user.email,
    documents: documentStatus,
    summary: {
      uploaded: uploadedCount,
      total: totalDocuments,
      pending: pendingDocuments,
      completionPercentage: Math.round((uploadedCount / totalDocuments) * 100)
    }
  };
};

const createUser = async (userData, currentUser, req = null) => {
  const { firstName, lastName, email, password, role: roleName, profile = {} } = userData;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw createConflictError('User with this email already exists');
  }

  // Get role
  const roleDoc = await Role.findOne({ name: roleName });
  if (!roleDoc) {
    throw createNotFoundError('Invalid role specified');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user
  const user = await User.create({
    firstName,
    lastName,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: roleDoc._id,
    profile,
    isActive: true,
    isApproved: roleName === 'student' // Students auto-approved, others need approval
  });

  // Populate role for response
  await user.populate('role', 'name');

  // Log creation
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.USER_CREATED, {
    createdUserId: user._id,
    createdUserEmail: user.email,
    createdUserRole: roleName
  }, req);

  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    name: user.name,
    email: user.email,
    role: user.role.name,
    profile: user.profile,
    isActive: user.isActive,
    isApproved: user.isApproved,
    createdAt: user.createdAt
  };
};

const createStudentByAgent = async (userData, currentUser, req = null) => {
  const { firstName, lastName, email, password, dateOfBirth, phone, gender, nationality, address, academicInfo, studyPreferences, emergencyContact } = userData;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw createConflictError('User with this email already exists');
  }

  // Get student role
  const roleDoc = await Role.findOne({ name: 'student' });
  if (!roleDoc) {
    throw createNotFoundError('Student role not found');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Prepare profile data with nested structure
  const profile = {};
  
  // Personal Information
  if (dateOfBirth && dateOfBirth !== '') {
    profile.dateOfBirth = new Date(dateOfBirth);
  }
  if (phone && phone !== '') {
    profile.phone = phone;
  }
  if (gender && gender !== '') {
    profile.gender = gender;
  }
  if (nationality && nationality !== '') {
    profile.nationality = nationality;
  }
  
  // Address as nested object
  if (address && Object.keys(address).length > 0) {
    profile.address = {};
    if (address.street && address.street !== '') profile.address.street = address.street;
    if (address.city && address.city !== '') profile.address.city = address.city;
    if (address.state && address.state !== '') profile.address.state = address.state;
    if (address.postalCode && address.postalCode !== '') profile.address.postalCode = address.postalCode;
    if (address.country && address.country !== '') profile.address.country = address.country;
  }
  
  // Academic Information as nested object
  if (academicInfo && Object.keys(academicInfo).length > 0) {
    profile.academicInfo = {};
    if (academicInfo.currentEducationLevel && academicInfo.currentEducationLevel !== '') {
      profile.academicInfo.currentEducationLevel = academicInfo.currentEducationLevel;
    }
    if (academicInfo.institution && academicInfo.institution !== '') {
      profile.academicInfo.institution = academicInfo.institution;
    }
    if (academicInfo.fieldOfStudy && academicInfo.fieldOfStudy !== '') {
      profile.academicInfo.fieldOfStudy = academicInfo.fieldOfStudy;
    }
    if (academicInfo.graduationYear && academicInfo.graduationYear !== '') {
      profile.academicInfo.graduationYear = academicInfo.graduationYear;
    }
    if (academicInfo.gpa && academicInfo.gpa !== '') {
      profile.academicInfo.gpa = academicInfo.gpa;
    }
    if (academicInfo.englishProficiency && academicInfo.englishProficiency !== '') {
      profile.academicInfo.englishProficiency = academicInfo.englishProficiency;
    }
  }
  
  // Study Preferences as nested object
  if (studyPreferences && Object.keys(studyPreferences).length > 0) {
    profile.studyPreferences = {};
    
    // Handle interestedPrograms - can be array or object
    if (studyPreferences.interestedPrograms) {
      if (Array.isArray(studyPreferences.interestedPrograms)) {
        profile.studyPreferences.interestedPrograms = studyPreferences.interestedPrograms;
      } else if (typeof studyPreferences.interestedPrograms === 'object') {
        // Convert object to array of values
        profile.studyPreferences.interestedPrograms = Object.values(studyPreferences.interestedPrograms).filter(v => v);
      }
    }
    
    // Handle preferredCountries - can be array or object
    if (studyPreferences.preferredCountries) {
      if (Array.isArray(studyPreferences.preferredCountries)) {
        profile.studyPreferences.preferredCountries = studyPreferences.preferredCountries;
      } else if (typeof studyPreferences.preferredCountries === 'object') {
        // Convert object to array of values
        profile.studyPreferences.preferredCountries = Object.values(studyPreferences.preferredCountries).filter(v => v);
      }
    }
    
    if (studyPreferences.studyLevel && studyPreferences.studyLevel !== '') {
      profile.studyPreferences.studyLevel = studyPreferences.studyLevel;
    }
    if (studyPreferences.intakePreference && studyPreferences.intakePreference !== '') {
      profile.studyPreferences.intakePreference = studyPreferences.intakePreference;
    }
    if (studyPreferences.budgetRange && studyPreferences.budgetRange !== '') {
      profile.studyPreferences.budgetRange = studyPreferences.budgetRange;
    }
  }
  
  // Emergency Contact as nested object
  if (emergencyContact && Object.keys(emergencyContact).length > 0) {
    profile.emergencyContact = {};
    if (emergencyContact.name && emergencyContact.name !== '') {
      profile.emergencyContact.name = emergencyContact.name;
    }
    if (emergencyContact.phone && emergencyContact.phone !== '') {
      profile.emergencyContact.phone = emergencyContact.phone;
    }
    if (emergencyContact.relation && emergencyContact.relation !== '') {
      profile.emergencyContact.relation = emergencyContact.relation;
    }
  }

  // Create user
  const userDataToCreate = {
    firstName,
    lastName,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: roleDoc._id,
    createdBy: currentUser._id, // Track which agent created this student
    profile,
    isActive: true,
    isApproved: true // Students created by agents are auto-approved
  };

  console.log('Creating user with data:', {
    firstName,
    lastName,
    email: email.toLowerCase(),
    roleId: roleDoc._id.toString(),
    createdBy: currentUser._id.toString(),
    hasProfile: !!profile,
    isActive: true,
    isApproved: true
  });

  const user = await User.create(userDataToCreate);

  console.log('User created:', {
    userId: user._id.toString(),
    createdBy: user.createdBy ? user.createdBy.toString() : 'UNDEFINED',
    hasCreatedByField: 'createdBy' in user
  });

  // Populate role for response
  await user.populate('role', 'name');

  // Log creation by agent
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.USER_CREATED, {
    createdUserId: user._id,
    createdUserEmail: user.email,
    createdUserRole: 'student',
    createdByAgent: true,
    agentId: currentUser._id
  }, req);

  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    name: user.name,
    email: user.email,
    role: user.role.name,
    profile: user.profile,
    isActive: user.isActive,
    isApproved: user.isApproved,
    createdAt: user.createdAt,
    createdByAgent: currentUser._id
  };
};

const updateUser = async (userId, updateData, currentUser, req = null) => {
  const user = await User.findById(userId).populate('role', 'name');

  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Check modification permissions
  if (!canModify(currentUser, user, RESOURCE_TYPES.USER)) {
    throw createAuthorizationError('Permission denied to modify this user');
  }

  // Track changes for logging
  const changes = {};
  const originalData = {
    firstName: user.firstName,
    lastName: user.lastName,
    name: user.name,
    email: user.email,
    isActive: user.isActive,
    isApproved: user.isApproved
  };

  // Update allowed fields
  if (updateData.firstName !== undefined) {
    user.firstName = updateData.firstName;
    changes.firstName = { from: originalData.firstName, to: updateData.firstName };
  }
  
  if (updateData.lastName !== undefined) {
    user.lastName = updateData.lastName;
    changes.lastName = { from: originalData.lastName, to: updateData.lastName };
  }
  
  if (updateData.email !== undefined) {
    // Check if new email already exists
    const existingUser = await User.findOne({ 
      email: updateData.email.toLowerCase(),
      _id: { $ne: userId }
    });
    if (existingUser) {
      throw createConflictError('Email already exists');
    }
    user.email = updateData.email.toLowerCase();
    changes.email = { from: originalData.email, to: updateData.email };
  }

  if (updateData.profile !== undefined) {
    user.profile = { ...user.profile, ...updateData.profile };
    changes.profile = updateData.profile;
  }

  // Only admins can change these fields
  if (currentUser.role.name === 'admin' || currentUser.role.name === 'superadmin') {
    if (updateData.isActive !== undefined) {
      user.isActive = updateData.isActive;
      changes.isActive = { from: originalData.isActive, to: updateData.isActive };
    }
    
    if (updateData.isApproved !== undefined) {
      user.isApproved = updateData.isApproved;
      changes.isApproved = { from: originalData.isApproved, to: updateData.isApproved };
    }
  }

  await user.save();

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.USER, userId, ACTIVITY_ACTIONS.UPDATE, changes, req);

  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    name: user.name,
    email: user.email,
    role: user.role.name,
    profile: user.profile,
    isActive: user.isActive,
    isApproved: user.isApproved,
    updatedAt: user.updatedAt
  };
};

const deleteUser = async (userId, currentUser, req = null) => {
  const user = await User.findById(userId).populate('role', 'name');

  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Check deletion permissions
  if (!canDelete(currentUser, user, RESOURCE_TYPES.USER)) {
    throw createAuthorizationError('Permission denied to delete this user');
  }

  // Prevent deletion of super admin
  if (user.role.name === 'superadmin') {
    throw createAuthorizationError('Cannot delete super admin user');
  }

  await User.findByIdAndDelete(userId);

  // Log deletion
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.USER_DELETED, {
    deletedUserId: userId,
    deletedUserEmail: user.email,
    deletedUserRole: user.role.name
  }, req);

  return { message: 'User deleted successfully' };
};

const getStudentsByAgent = async (agentId, filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Verify agent exists
  const agent = await User.findById(agentId).populate('role', 'name');
  if (!agent || agent.role.name !== 'agent') {
    throw createNotFoundError('Agent not found');
  }

  // Check permissions - agents can only view their own students
  const userRole = currentUser.role.name;
  if (userRole === 'agent' && currentUser._id.toString() !== agentId) {
    throw createAuthorizationError('Agents can only view their own students');
  }

  // Get student role
  const studentRole = await Role.findOne({ name: 'student' });
  if (!studentRole) {
    throw createNotFoundError('Student role not found');
  }

  // Use audit logs as the source of truth for agent-created students
  const AuditLog = require('../models/AuditLog');
  
  console.log('Fetching audit logs for agent:', agentId.toString());
  
  const auditLogs = await AuditLog.find({
    user: agentId,
    action: 'USER_CREATED',
    'details.createdUserRole': 'student'
  }).select('details.createdUserId');

  console.log('Found audit logs:', auditLogs.length);

  const studentIds = auditLogs
    .map(log => log.details?.createdUserId)
    .filter(id => id);
  
  console.log('Student IDs from audit logs:', studentIds.length);

  if (studentIds.length === 0) {
    // No students found
    return {
      students: [],
      agentInfo: {
        _id: agent._id,
        name: agent.name,
        email: agent.email
      },
      pagination: {
        page,
        limit,
        total: 0,
        pages: 0
      }
    };
  }

  // Build query for students
  const query = {
    _id: { $in: studentIds },
    role: studentRole._id
  };

  // Apply filters
  if (filters.isActive !== undefined) {
    query.isActive = filters.isActive;
  }

  if (filters.search) {
    query.$or = [
      { firstName: { $regex: filters.search, $options: 'i' } },
      { lastName: { $regex: filters.search, $options: 'i' } },
      { name: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } }
    ];
  }

  console.log('Final query:', JSON.stringify(query, null, 2));

  // Get students
  const students = await User.find(query)
    .select('-password -refreshTokens')
    .populate('role', 'name')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments(query);

  console.log('Total students found:', total);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.USER, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    students,
    agentInfo: {
      _id: agent._id,
      name: agent.name,
      email: agent.email
    },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const approveUser = async (userId, currentUser, req = null) => {
  const user = await User.findById(userId).populate('role', 'name');

  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Only admins can approve users
  if (currentUser.role.name !== 'admin' && currentUser.role.name !== 'superadmin') {
    throw createAuthorizationError('Only admins can approve users');
  }

  if (user.isApproved) {
    throw createConflictError('User is already approved');
  }

  user.isApproved = true;
  await user.save();

  // Log approval
  await logAuditAction(currentUser._id, AUDIT_ACTIONS.USER_APPROVED, {
    approvedUserId: userId,
    approvedUserEmail: user.email,
    approvedUserRole: user.role.name
  }, req);

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role.name,
    isActive: user.isActive,
    isApproved: user.isApproved,
    updatedAt: user.updatedAt
  };
};

module.exports = {
  getAllUsers,
  getUserById,
  getDocumentStatus,
  createUser,
  createStudentByAgent,
  updateUser,
  deleteUser,
  getStudentsByAgent,
  approveUser
};