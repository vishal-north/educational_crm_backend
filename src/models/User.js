const mongoose = require('mongoose');

// User schema as specified in README.md
const userSchema = new mongoose.Schema({
  firstName: { 
    type: String, 
    required: true 
  },
  lastName: { 
    type: String, 
    required: true 
  },
  name: { 
    type: String 
  }, // Will be auto-generated from firstName + lastName
  email: { 
    type: String, 
    required: true, 
    unique: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Role', 
    required: true 
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' // Reference to the user (agent) who created this user
  },
  profile: {
    // Personal Information
    dateOfBirth: { type: Date },
    phone: { type: String }, // Changed from phoneNumber to phone
    gender: { 
      type: String,
      enum: ['male', 'female', 'other']
    },
    nationality: { type: String },
    
    // Address as nested object
    address: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      postalCode: { type: String },
      country: { type: String } // Country as string, not ObjectId
    },
    
    // Academic Information as nested object
    academicInfo: {
      currentEducationLevel: { type: String },
      institution: { type: String },
      fieldOfStudy: { type: String },
      graduationYear: { type: String }, // Keep as string to match payload
      gpa: { type: String }, // Keep as string to match payload
      englishProficiency: { type: String }
    },
    
    // Study Preferences as nested object
    studyPreferences: {
      interestedPrograms: [{ type: String }],
      preferredCountries: [{ type: String }],
      studyLevel: { type: String },
      intakePreference: { type: String },
      budgetRange: { type: String }
    },
    
    // Emergency Contact as nested object
    emergencyContact: {
      name: { type: String },
      phone: { type: String },
      relation: { type: String }
    },
    
    // Agent-specific fields (existing)
    companyName: { type: String }, // For agents
    
    // Document Status Tracking
    documentStatus: {
      passport: {
        uploaded: { type: Boolean, default: false },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
        uploadedAt: { type: Date },
        isVerified: { type: Boolean, default: false },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        verifiedAt: { type: Date }
      },
      academicTranscript: {
        uploaded: { type: Boolean, default: false },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
        uploadedAt: { type: Date },
        isVerified: { type: Boolean, default: false },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        verifiedAt: { type: Date }
      },
      englishCertificate: {
        uploaded: { type: Boolean, default: false },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
        uploadedAt: { type: Date },
        isVerified: { type: Boolean, default: false },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        verifiedAt: { type: Date }
      },
      recommendationLetter: {
        uploaded: { type: Boolean, default: false },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
        uploadedAt: { type: Date },
        isVerified: { type: Boolean, default: false },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        verifiedAt: { type: Date }
      },
      personalStatement: {
        uploaded: { type: Boolean, default: false },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
        uploadedAt: { type: Date },
        isVerified: { type: Boolean, default: false },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        verifiedAt: { type: Date }
      }
    }
  },
  // Additional fields for authentication and approval
  isActive: { 
    type: Boolean, 
    default: true 
  },
  isApproved: { 
    type: Boolean, 
    default: false 
  }, // For agent approval
  refreshTokens: [String], // For JWT refresh tokens
  passwordResetOTP: {
    type: String,
    default: null
  },
  passwordResetOTPExpires: {
    type: Date,
    default: null
  }
}, { 
  timestamps: true 
});

// Add indexes for performance (email index is automatically created by unique: true)
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdBy: 1, role: 1 }); // Index for querying students by creator
userSchema.index({ 'profile.phone': 1 });
userSchema.index({ 'profile.address.country': 1 });
userSchema.index({ 'profile.nationality': 1 });
userSchema.index({ 'profile.academicInfo.graduationYear': 1 });
userSchema.index({ 'profile.academicInfo.englishProficiency': 1 });
userSchema.index({ 'profile.documentStatus.passport.uploaded': 1 });
userSchema.index({ 'profile.documentStatus.academicTranscript.uploaded': 1 });

// Pre-save middleware to ensure email is lowercase and generate full name
userSchema.pre('save', function(next) {
  if (this.email) {
    this.email = this.email.toLowerCase();
  }
  
  // Auto-generate full name from firstName and lastName
  if (this.firstName && this.lastName) {
    this.name = `${this.firstName} ${this.lastName}`;
  }
  
  // Initialize document status for new users if not already set
  if (this.isNew && this.profile && !this.profile.documentStatus) {
    this.profile.documentStatus = {
      passport: { uploaded: false, isVerified: false },
      academicTranscript: { uploaded: false, isVerified: false },
      englishCertificate: { uploaded: false, isVerified: false },
      recommendationLetter: { uploaded: false, isVerified: false },
      personalStatement: { uploaded: false, isVerified: false }
    };
  }
  
  next();
});

// Add validation methods
userSchema.methods.getDocumentStatus = function() {
  if (!this.profile || !this.profile.documentStatus) {
    return {
      passport: { uploaded: false, isVerified: false },
      academicTranscript: { uploaded: false, isVerified: false },
      englishCertificate: { uploaded: false, isVerified: false },
      recommendationLetter: { uploaded: false, isVerified: false },
      personalStatement: { uploaded: false, isVerified: false }
    };
  }
  return this.profile.documentStatus;
};

userSchema.methods.updateDocumentStatus = function(documentType, documentId) {
  if (!this.profile) {
    this.profile = {};
  }
  if (!this.profile.documentStatus) {
    this.profile.documentStatus = {
      passport: { uploaded: false, isVerified: false },
      academicTranscript: { uploaded: false, isVerified: false },
      englishCertificate: { uploaded: false, isVerified: false },
      recommendationLetter: { uploaded: false, isVerified: false },
      personalStatement: { uploaded: false, isVerified: false }
    };
  }
  
  if (this.profile.documentStatus[documentType]) {
    this.profile.documentStatus[documentType].uploaded = true;
    this.profile.documentStatus[documentType].documentId = documentId;
    this.profile.documentStatus[documentType].uploadedAt = new Date();
  }
};

userSchema.methods.verifyDocument = function(documentType, verifierId) {
  if (!this.profile || !this.profile.documentStatus || !this.profile.documentStatus[documentType]) {
    throw new Error('Document type not found');
  }
  
  if (!this.profile.documentStatus[documentType].uploaded) {
    throw new Error('Document has not been uploaded yet');
  }
  
  this.profile.documentStatus[documentType].isVerified = true;
  this.profile.documentStatus[documentType].verifiedBy = verifierId;
  this.profile.documentStatus[documentType].verifiedAt = new Date();
};

userSchema.methods.unverifyDocument = function(documentType) {
  if (!this.profile || !this.profile.documentStatus || !this.profile.documentStatus[documentType]) {
    throw new Error('Document type not found');
  }
  
  this.profile.documentStatus[documentType].isVerified = false;
  this.profile.documentStatus[documentType].verifiedBy = undefined;
  this.profile.documentStatus[documentType].verifiedAt = undefined;
};

userSchema.methods.getProfileCompleteness = function() {
  if (!this.profile) return 0;
  
  const fields = [
    'dateOfBirth', 'phone', 'gender', 'nationality',
    'address.street', 'address.city', 'address.state', 'address.postalCode', 'address.country',
    'academicInfo.currentEducationLevel', 'academicInfo.institution', 'academicInfo.fieldOfStudy',
    'academicInfo.graduationYear', 'academicInfo.gpa', 'academicInfo.englishProficiency',
    'studyPreferences.studyLevel', 'studyPreferences.intakePreference', 'studyPreferences.budgetRange',
    'emergencyContact.name', 'emergencyContact.phone', 'emergencyContact.relation'
  ];
  
  const completedFields = fields.filter(field => {
    const fieldParts = field.split('.');
    let value = this.profile;
    
    for (const part of fieldParts) {
      if (value && value[part] !== undefined && value[part] !== null && value[part] !== '') {
        value = value[part];
      } else {
        return false;
      }
    }
    
    // Special handling for arrays
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    
    return true;
  }).length;
  
  return Math.round((completedFields / fields.length) * 100);
};

// Password reset methods
userSchema.methods.createPasswordResetOTP = function() {
  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Store OTP directly (no hashing needed for OTP)
  this.passwordResetOTP = otp;
  
  // Set expire time (10 minutes)
  this.passwordResetOTPExpires = Date.now() + 10 * 60 * 1000;
  
  // Return OTP (this will be sent via email/displayed in terminal)
  return otp;
};

userSchema.methods.clearPasswordResetOTP = function() {
  this.passwordResetOTP = null;
  this.passwordResetOTPExpires = null;
};

// Clear any existing model to force schema reload
if (mongoose.models.User) {
  delete mongoose.models.User;
  delete mongoose.connection.models.User;
}

const User = mongoose.model('User', userSchema);

module.exports = User;