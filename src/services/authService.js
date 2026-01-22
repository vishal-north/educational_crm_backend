const User = require('../models/User');
const Role = require('../models/Role');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateTokenPair } = require('../config/jwt');
const { logUserLogin, logUserLogout, logUserRegistration } = require('../utils/logger');

const registerUser = async (userData, req = null) => {
  const { firstName, lastName, email, password, role: roleName = 'student', ...profileData } = userData;
  
  // Prevent admin and superadmin registration
  if (roleName === 'admin' || roleName === 'superadmin') {
    throw new Error('Admin and Super Admin accounts cannot be registered through this endpoint');
  }
  
  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new Error('User with this email already exists');
  }
  
  // Get role
  const roleDoc = await Role.findOne({ name: roleName });
  if (!roleDoc) {
    throw new Error('Invalid role specified');
  }
  
  // Hash password
  const hashedPassword = await hashPassword(password);
  
  // Prepare profile data - handle the new nested structure
  const profile = {};
  
  // Personal Information
  if (profileData.dateOfBirth && profileData.dateOfBirth !== '') {
    profile.dateOfBirth = new Date(profileData.dateOfBirth);
  }
  if (profileData.phone && profileData.phone !== '') {
    profile.phone = profileData.phone;
  }
  if (profileData.gender && profileData.gender !== '') {
    profile.gender = profileData.gender;
  }
  if (profileData.nationality && profileData.nationality !== '') {
    profile.nationality = profileData.nationality;
  }
  
  // Address object
  if (profileData.address) {
    profile.address = {};
    if (profileData.address.street && profileData.address.street !== '') {
      profile.address.street = profileData.address.street;
    }
    if (profileData.address.city && profileData.address.city !== '') {
      profile.address.city = profileData.address.city;
    }
    if (profileData.address.state && profileData.address.state !== '') {
      profile.address.state = profileData.address.state;
    }
    if (profileData.address.postalCode && profileData.address.postalCode !== '') {
      profile.address.postalCode = profileData.address.postalCode;
    }
    if (profileData.address.country && profileData.address.country !== '') {
      profile.address.country = profileData.address.country;
    }
  }
  
  // Academic Information object
  if (profileData.academicInfo) {
    profile.academicInfo = {};
    if (profileData.academicInfo.currentEducationLevel && profileData.academicInfo.currentEducationLevel !== '') {
      profile.academicInfo.currentEducationLevel = profileData.academicInfo.currentEducationLevel;
    }
    if (profileData.academicInfo.institution && profileData.academicInfo.institution !== '') {
      profile.academicInfo.institution = profileData.academicInfo.institution;
    }
    if (profileData.academicInfo.fieldOfStudy && profileData.academicInfo.fieldOfStudy !== '') {
      profile.academicInfo.fieldOfStudy = profileData.academicInfo.fieldOfStudy;
    }
    if (profileData.academicInfo.graduationYear && profileData.academicInfo.graduationYear !== '') {
      profile.academicInfo.graduationYear = profileData.academicInfo.graduationYear;
    }
    if (profileData.academicInfo.gpa && profileData.academicInfo.gpa !== '') {
      profile.academicInfo.gpa = profileData.academicInfo.gpa;
    }
    if (profileData.academicInfo.englishProficiency && profileData.academicInfo.englishProficiency !== '') {
      profile.academicInfo.englishProficiency = profileData.academicInfo.englishProficiency;
    }
  }
  
  // Study Preferences object
  if (profileData.studyPreferences) {
    profile.studyPreferences = {};
    
    // Handle interestedPrograms - can be array or object
    if (profileData.studyPreferences.interestedPrograms) {
      if (Array.isArray(profileData.studyPreferences.interestedPrograms)) {
        profile.studyPreferences.interestedPrograms = profileData.studyPreferences.interestedPrograms;
      } else if (typeof profileData.studyPreferences.interestedPrograms === 'object') {
        // Convert object to array of values
        profile.studyPreferences.interestedPrograms = Object.values(profileData.studyPreferences.interestedPrograms)
          .filter(v => typeof v === 'string' && v !== '');
      }
    }
    
    // Handle preferredCountries - can be array or object
    if (profileData.studyPreferences.preferredCountries) {
      if (Array.isArray(profileData.studyPreferences.preferredCountries)) {
        profile.studyPreferences.preferredCountries = profileData.studyPreferences.preferredCountries;
      } else if (typeof profileData.studyPreferences.preferredCountries === 'object') {
        // Convert object to array of values
        profile.studyPreferences.preferredCountries = Object.values(profileData.studyPreferences.preferredCountries)
          .filter(v => typeof v === 'string' && v !== '');
      }
    }
    
    if (profileData.studyPreferences.studyLevel && profileData.studyPreferences.studyLevel !== '') {
      profile.studyPreferences.studyLevel = profileData.studyPreferences.studyLevel;
    }
    if (profileData.studyPreferences.intakePreference && profileData.studyPreferences.intakePreference !== '') {
      profile.studyPreferences.intakePreference = profileData.studyPreferences.intakePreference;
    }
    if (profileData.studyPreferences.budgetRange && profileData.studyPreferences.budgetRange !== '') {
      profile.studyPreferences.budgetRange = profileData.studyPreferences.budgetRange;
    }
  }
  
  // Emergency Contact object
  if (profileData.emergencyContact) {
    profile.emergencyContact = {};
    if (profileData.emergencyContact.name && profileData.emergencyContact.name !== '') {
      profile.emergencyContact.name = profileData.emergencyContact.name;
    }
    if (profileData.emergencyContact.phone && profileData.emergencyContact.phone !== '') {
      profile.emergencyContact.phone = profileData.emergencyContact.phone;
    }
    if (profileData.emergencyContact.relation && profileData.emergencyContact.relation !== '') {
      profile.emergencyContact.relation = profileData.emergencyContact.relation;
    }
  }
  
  // Agent-specific fields
  if (profileData.companyName && profileData.companyName !== '') {
    profile.companyName = profileData.companyName;
  }
  
  // Create user
  const user = await User.create({
    firstName,
    lastName,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: roleDoc._id,
    profile,
    isActive: true,
    isApproved: roleName === 'student' // Students are auto-approved, agents need approval
  });
  
  // Populate role for response
  await user.populate('role');
  
  // Log user registration
  await logUserRegistration(user._id, user.role.name, req);
  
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

const loginUser = async (email, password, req = null) => {
  // Find user and populate role
  const user = await User.findOne({ email: email.toLowerCase() }).populate('role');
  
  if (!user) {
    throw new Error('Invalid email or password');
  }
  
  // Check if user is active
  if (!user.isActive) {
    throw new Error('Account is inactive');
  }
  
  // Check password
  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }
  
  // Generate tokens
  const tokenPayload = {
    userId: user._id,
    email: user.email,
    role: user.role.name
  };
  
  const tokens = generateTokenPair(tokenPayload);
  
  // Save refresh token
  user.refreshTokens.push(tokens.refreshToken);
  await user.save();
  
  // Log successful login
  await logUserLogin(user._id, req);
  
  return {
    user: {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      name: user.name,
      email: user.email,
      role: user.role.name,
      isActive: user.isActive,
      isApproved: user.isApproved
    },
    tokens
  };
};

const refreshToken = async (refreshToken) => {
  // Find user with this refresh token
  const user = await User.findOne({ refreshTokens: refreshToken }).populate('role');
  
  if (!user) {
    throw new Error('Invalid refresh token');
  }
  
  // Generate new tokens
  const tokenPayload = {
    userId: user._id,
    email: user.email,
    role: user.role.name
  };
  
  const tokens = generateTokenPair(tokenPayload);
  
  // Replace old refresh token with new one
  const tokenIndex = user.refreshTokens.indexOf(refreshToken);
  user.refreshTokens[tokenIndex] = tokens.refreshToken;
  await user.save();
  
  return tokens;
};

const logoutUser = async (userId, refreshToken, req = null) => {
  const user = await User.findById(userId);
  if (user && refreshToken) {
    // Remove the refresh token
    user.refreshTokens = user.refreshTokens.filter(token => token !== refreshToken);
    await user.save();
  }
  
  // Log user logout
  await logUserLogout(userId, req);
};

const getCurrentUser = async (userId) => {
  const user = await User.findById(userId).populate('role');
  
  if (!user) {
    throw new Error('User not found');
  }
  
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
    updatedAt: user.updatedAt
  };
};

const forgotPassword = async (email, req = null) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  
  // Don't reveal if user exists for security reasons
  // Always return success message
  if (!user) {
    return {
      success: true,
      message: 'If an account with that email exists, an OTP has been sent to your email.'
    };
  }
  
  // Check if user is active
  if (!user.isActive) {
    return {
      success: true,
      message: 'If an account with that email exists, an OTP has been sent to your email.'
    };
  }
  
  // Generate OTP
  const otp = user.createPasswordResetOTP();
  await user.save({ validateBeforeSave: false });
  
  // Display OTP in terminal for development
  console.log('\n=================================');
  console.log('🔐 PASSWORD RESET OTP');
  console.log('=================================');
  console.log(`Email: ${email}`);
  console.log(`OTP: ${otp}`);
  console.log(`Expires: ${new Date(user.passwordResetOTPExpires).toLocaleString()}`);
  console.log('=================================\n');
  
  // Log password reset request
  const { logAuditAction, AUDIT_ACTIONS } = require('../utils/logger');
  await logAuditAction(user._id, AUDIT_ACTIONS.PASSWORD_RESET_REQUESTED, {
    email: user.email,
    requestedAt: new Date(),
    ipAddress: req?.ip || 'unknown',
    method: 'OTP'
  });
  
  return {
    success: true,
    message: 'If an account with that email exists, an OTP has been sent to your email.',
    // In development, return the OTP for testing
    ...(process.env.NODE_ENV === 'development' && { otp })
  };
};

const resetPassword = async (email, otp, newPassword, req = null) => {
  // Find user with valid OTP that hasn't expired
  const user = await User.findOne({
    email: email.toLowerCase(),
    passwordResetOTP: otp,
    passwordResetOTPExpires: { $gt: Date.now() }
  });
  
  if (!user) {
    throw new Error('Invalid or expired OTP');
  }
  
  // Check if user is active
  if (!user.isActive) {
    throw new Error('Account is inactive');
  }
  
  // Hash new password
  const hashedPassword = await hashPassword(newPassword);
  
  // Update password and clear OTP
  user.password = hashedPassword;
  user.clearPasswordResetOTP();
  
  // Clear all refresh tokens (force re-login on all devices)
  user.refreshTokens = [];
  
  await user.save();
  
  // Log password reset completion
  const { logAuditAction, AUDIT_ACTIONS } = require('../utils/logger');
  await logAuditAction(user._id, AUDIT_ACTIONS.PASSWORD_RESET_COMPLETED, {
    email: user.email,
    resetAt: new Date(),
    ipAddress: req?.ip || 'unknown',
    method: 'OTP'
  });
  
  return {
    success: true,
    message: 'Password has been reset successfully. Please log in with your new password.'
  };
};

const verifyOTP = async (email, otp, req = null) => {
  // Find user with valid OTP that hasn't expired
  const user = await User.findOne({
    email: email.toLowerCase(),
    passwordResetOTP: otp,
    passwordResetOTPExpires: { $gt: Date.now() }
  });
  
  if (!user) {
    throw new Error('Invalid or expired OTP');
  }
  
  // Check if user is active
  if (!user.isActive) {
    throw new Error('Account is inactive');
  }
  
  // Log OTP verification
  const { logAuditAction, AUDIT_ACTIONS } = require('../utils/logger');
  await logAuditAction(user._id, AUDIT_ACTIONS.PASSWORD_RESET_OTP_VERIFIED, {
    email: user.email,
    verifiedAt: new Date(),
    ipAddress: req?.ip || 'unknown'
  });
  
  return {
    success: true,
    message: 'OTP verified successfully. You can now reset your password.'
  };
};

module.exports = {
  registerUser,
  loginUser,
  refreshToken,
  logoutUser,
  getCurrentUser,
  forgotPassword,
  resetPassword,
  verifyOTP
};