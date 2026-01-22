const { z } = require('zod');

const registerSchema = z.object({
  body: z.object({
    firstName: z.string()
      .min(2, 'First name must be at least 2 characters long')
      .max(50, 'First name must be less than 50 characters')
      .trim(),
    lastName: z.string()
      .min(2, 'Last name must be at least 2 characters long')
      .max(50, 'Last name must be less than 50 characters')
      .trim(),
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim(),
    password: z.string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/\d/, 'Password must contain at least one number')
      .regex(/[!@#$%^&*(),.?":{}|<>]/, 'Password must contain at least one special character'),
    role: z.enum(['student', 'agent'], {
      errorMap: () => ({ message: 'Role must be either student or agent' })
    })
  })
});

// Enhanced registration schema for students with comprehensive profile fields
const enhancedStudentRegisterSchema = z.object({
  body: z.object({
    // Required basic fields
    firstName: z.string()
      .min(2, 'First name must be at least 2 characters long')
      .max(50, 'First name must be less than 50 characters')
      .trim(),
    lastName: z.string()
      .min(2, 'Last name must be at least 2 characters long')
      .max(50, 'Last name must be less than 50 characters')
      .trim(),
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim(),
    password: z.string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/\d/, 'Password must contain at least one number')
      .regex(/[!@#$%^&*(),.?":{}|<>]/, 'Password must contain at least one special character'),
    
    // Optional role field (will be forced to 'student' in controller)
    role: z.string().optional(),
    
    // Extended profile fields (all optional)
    phone: z.string()
      .max(20, 'Phone number must be less than 20 characters')
      .optional()
      .or(z.literal('')),
    dateOfBirth: z.string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be in YYYY-MM-DD format')
      .optional()
      .or(z.literal('')),
    gender: z.enum(['male', 'female', 'other'], {
      errorMap: () => ({ message: 'Gender must be male, female, or other' })
    }).optional().or(z.literal('')),
    nationality: z.string()
      .max(50, 'Nationality must be less than 50 characters')
      .optional()
      .or(z.literal('')),
    
    // Address object (all optional)
    address: z.object({
      street: z.string().max(200).optional().or(z.literal('')),
      city: z.string().max(100).optional().or(z.literal('')),
      state: z.string().max(100).optional().or(z.literal('')),
      postalCode: z.string().max(20).optional().or(z.literal('')),
      country: z.string().max(100).optional().or(z.literal(''))
    }).optional(),
    
    // Academic Information object (all optional)
    academicInfo: z.object({
      currentEducationLevel: z.string().max(100).optional().or(z.literal('')),
      institution: z.string().max(200).optional().or(z.literal('')),
      fieldOfStudy: z.string().max(200).optional().or(z.literal('')),
      graduationYear: z.string().max(4).optional().or(z.literal('')),
      gpa: z.string().max(10).optional().or(z.literal('')),
      englishProficiency: z.string().max(50).optional().or(z.literal(''))
    }).optional(),
    
    // Study Preferences object (all optional)
    studyPreferences: z.object({
      interestedPrograms: z.union([
        z.array(z.string()),
        z.record(z.any()).transform((obj) => Object.values(obj).filter(v => typeof v === 'string')),
        z.literal('')
      ]).optional(),
      preferredCountries: z.union([
        z.array(z.string()),
        z.record(z.any()).transform((obj) => Object.values(obj).filter(v => typeof v === 'string')),
        z.literal('')
      ]).optional(),
      studyLevel: z.string().max(50).optional().or(z.literal('')),
      intakePreference: z.string().max(50).optional().or(z.literal('')),
      budgetRange: z.string().max(50).optional().or(z.literal(''))
    }).optional(),
    
    // Emergency Contact object (all optional)
    emergencyContact: z.object({
      name: z.string().max(100).optional().or(z.literal('')),
      phone: z.string().max(20).optional().or(z.literal('')),
      relation: z.string().max(50).optional().or(z.literal(''))
    }).optional()
  })
});

// Schema for agent-assisted student registration
const agentStudentRegisterSchema = z.object({
  body: z.object({
    // Required basic fields
    firstName: z.string()
      .min(2, 'First name must be at least 2 characters long')
      .max(50, 'First name must be less than 50 characters')
      .trim(),
    lastName: z.string()
      .min(2, 'Last name must be at least 2 characters long')
      .max(50, 'Last name must be less than 50 characters')
      .trim(),
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim(),
    password: z.string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/\d/, 'Password must contain at least one number')
      .regex(/[!@#$%^&*(),.?":{}|<>]/, 'Password must contain at least one special character'),
    
    // Personal Information
    dateOfBirth: z.string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be in YYYY-MM-DD format')
      .optional()
      .or(z.literal('')),
    phone: z.string()
      .max(20, 'Phone number must be less than 20 characters')
      .optional()
      .or(z.literal('')),
    gender: z.enum(['male', 'female', 'other']).optional().or(z.literal('')),
    nationality: z.string()
      .max(50, 'Nationality must be less than 50 characters')
      .optional()
      .or(z.literal('')),
    
    // Address as nested object
    address: z.object({
      street: z.string().max(200).optional().or(z.literal('')),
      city: z.string().max(100).optional().or(z.literal('')),
      state: z.string().max(100).optional().or(z.literal('')),
      postalCode: z.string().max(20).optional().or(z.literal('')),
      country: z.string().max(100).optional().or(z.literal(''))
    }).optional(),
    
    // Academic Information as nested object
    academicInfo: z.object({
      currentEducationLevel: z.string().max(100).optional().or(z.literal('')),
      institution: z.string().max(200).optional().or(z.literal('')),
      fieldOfStudy: z.string().max(100).optional().or(z.literal('')),
      graduationYear: z.string().max(4).optional().or(z.literal('')),
      gpa: z.string().max(10).optional().or(z.literal('')),
      englishProficiency: z.string().max(50).optional().or(z.literal(''))
    }).optional(),
    
    // Study Preferences as nested object
    studyPreferences: z.object({
      interestedPrograms: z.union([
        z.array(z.string()),
        z.record(z.string()).transform(obj => Object.values(obj))
      ]).optional(),
      preferredCountries: z.union([
        z.array(z.string()),
        z.record(z.string()).transform(obj => Object.values(obj))
      ]).optional(),
      studyLevel: z.string().max(50).optional().or(z.literal('')),
      intakePreference: z.string().max(50).optional().or(z.literal('')),
      budgetRange: z.string().max(50).optional().or(z.literal(''))
    }).optional(),
    
    // Emergency Contact as nested object
    emergencyContact: z.object({
      name: z.string().max(100).optional().or(z.literal('')),
      phone: z.string().max(20).optional().or(z.literal('')),
      relation: z.string().max(50).optional().or(z.literal(''))
    }).optional()
  })
});

const loginSchema = z.object({
  body: z.object({
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim(),
    password: z.string()
      .min(1, 'Password is required')
  })
});

const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string()
      .min(1, 'Refresh token is required')
  })
});

const logoutSchema = z.object({
  body: z.object({
    refreshToken: z.string().optional()
  })
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim()
  })
});

const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim(),
    otp: z.string()
      .length(6, 'OTP must be exactly 6 digits')
      .regex(/^\d{6}$/, 'OTP must contain only numbers'),
    newPassword: z.string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/\d/, 'Password must contain at least one number')
      .regex(/[!@#$%^&*(),.?":{}|<>]/, 'Password must contain at least one special character')
  })
});

const verifyOTPSchema = z.object({
  body: z.object({
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim(),
    otp: z.string()
      .length(6, 'OTP must be exactly 6 digits')
      .regex(/^\d{6}$/, 'OTP must contain only numbers')
  })
});

module.exports = {
  registerSchema,
  enhancedStudentRegisterSchema,
  agentStudentRegisterSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyOTPSchema
};