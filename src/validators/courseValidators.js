const { z } = require('zod');

const createCourseSchema = z.object({
  body: z.object({
    name: z.string()
      .min(2, 'Course name must be at least 2 characters long')
      .max(200, 'Course name must be less than 200 characters')
      .trim(),
    university: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid university ID'),
    description: z.string()
      .min(10, 'Description must be at least 10 characters long')
      .max(2000, 'Description must be less than 2000 characters')
      .trim(),
    fees: z.number()
      .min(0, 'Fees must be a positive number'),
    duration: z.string()
      .max(50, 'Duration must be less than 50 characters')
      .trim()
      .optional(),
    level: z.enum(['Bachelors', 'Masters', 'PhD'], {
      errorMap: () => ({ message: 'Level must be Bachelors, Masters, or PhD' })
    }).optional(),
    // NEW FIELDS
    intake: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid intake ID')
      .optional(),
    applicationStartDate: z.string()
      .datetime({ message: 'Invalid application start date format' })
      .optional(),
    applicationEndDate: z.string()
      .datetime({ message: 'Invalid application end date format' })
      .optional(),
    eligibilityCriteria: z.string()
      .max(1000, 'Eligibility criteria must be less than 1000 characters')
      .trim()
      .optional(),
    availableSeats: z.number()
      .int('Available seats must be an integer')
      .min(0, 'Available seats must be a positive number')
      .optional(),
    applicationFee: z.number()
      .min(0, 'Application fee must be a positive number')
      .optional()
  })
});

const updateCourseSchema = z.object({
  body: z.object({
    name: z.string()
      .min(2, 'Course name must be at least 2 characters long')
      .max(200, 'Course name must be less than 200 characters')
      .trim()
      .optional(),
    university: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid university ID')
      .optional(),
    description: z.string()
      .min(10, 'Description must be at least 10 characters long')
      .max(2000, 'Description must be less than 2000 characters')
      .trim()
      .optional(),
    fees: z.number()
      .min(0, 'Fees must be a positive number')
      .optional(),
    duration: z.string()
      .max(50, 'Duration must be less than 50 characters')
      .trim()
      .optional(),
    level: z.enum(['Bachelors', 'Masters', 'PhD'], {
      errorMap: () => ({ message: 'Level must be Bachelors, Masters, or PhD' })
    }).optional(),
    // NEW FIELDS
    intake: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid intake ID')
      .optional(),
    applicationStartDate: z.string()
      .datetime({ message: 'Invalid application start date format' })
      .optional(),
    applicationEndDate: z.string()
      .datetime({ message: 'Invalid application end date format' })
      .optional(),
    eligibilityCriteria: z.string()
      .max(1000, 'Eligibility criteria must be less than 1000 characters')
      .trim()
      .optional(),
    availableSeats: z.number()
      .int('Available seats must be an integer')
      .min(0, 'Available seats must be a positive number')
      .optional(),
    applicationFee: z.number()
      .min(0, 'Application fee must be a positive number')
      .optional()
  })
});

const getCoursesSchema = z.object({
  query: z.object({
    university: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid university ID')
      .optional(),
    level: z.enum(['Bachelors', 'Masters', 'PhD']).optional(),
    minFees: z.string()
      .transform(val => parseFloat(val))
      .refine(val => !isNaN(val) && val >= 0, 'Min fees must be a positive number')
      .optional(),
    maxFees: z.string()
      .transform(val => parseFloat(val))
      .refine(val => !isNaN(val) && val >= 0, 'Max fees must be a positive number')
      .optional(),
    search: z.string()
      .max(200, 'Search query must be less than 200 characters')
      .optional(),
    // NEW FILTERS
    intake: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid intake ID')
      .optional(),
    courseStatus: z.enum(['upcoming', 'open', 'closed', 'expired']).optional(),
    page: z.string()
      .transform(val => parseInt(val))
      .refine(val => !isNaN(val) && val > 0, 'Page must be a positive number')
      .optional(),
    limit: z.string()
      .transform(val => parseInt(val))
      .refine(val => !isNaN(val) && val > 0 && val <= 100, 'Limit must be between 1 and 100')
      .optional()
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID')
  })
});

// University validation schemas
const createUniversitySchema = z.object({
  body: z.object({
    name: z.string()
      .min(2, 'University name must be at least 2 characters long')
      .max(200, 'University name must be less than 200 characters')
      .trim(),
    country: z.string()
      .min(2, 'Country must be at least 2 characters long')
      .max(100, 'Country must be less than 100 characters')
      .trim(),
    // Optional fields
    address: z.object({
      street: z.string().max(200).trim().optional(),
      city: z.string().max(100).trim().optional(),
      state: z.string().max(100).trim().optional(),
      postalCode: z.string().max(20).trim().optional(),
      fullAddress: z.string().max(500).trim().optional()
    }).optional(),
    website: z.string()
      .url('Website must be a valid URL')
      .optional(),
    establishedYear: z.number()
      .int('Established year must be an integer')
      .min(1000, 'Established year must be after year 1000')
      .max(new Date().getFullYear(), `Established year cannot be in the future`)
      .optional(),
    ranking: z.number()
      .int('Ranking must be an integer')
      .min(0, 'Ranking must be a positive number')
      .optional()
  }).strict() // Reject any extra fields not defined in schema
});

const updateUniversitySchema = z.object({
  body: z.object({
    name: z.string()
      .min(2, 'University name must be at least 2 characters long')
      .max(200, 'University name must be less than 200 characters')
      .trim()
      .optional(),
    country: z.string()
      .min(2, 'Country must be at least 2 characters long')
      .max(100, 'Country must be less than 100 characters')
      .trim()
      .optional(),
    address: z.object({
      street: z.string().max(200).trim().optional(),
      city: z.string().max(100).trim().optional(),
      state: z.string().max(100).trim().optional(),
      postalCode: z.string().max(20).trim().optional(),
      fullAddress: z.string().max(500).trim().optional()
    }).optional(),
    website: z.string()
      .url('Website must be a valid URL')
      .optional(),
    establishedYear: z.number()
      .int('Established year must be an integer')
      .min(1000, 'Established year must be after year 1000')
      .max(new Date().getFullYear(), `Established year cannot be in the future`)
      .optional(),
    ranking: z.number()
      .int('Ranking must be an integer')
      .min(0, 'Ranking must be a positive number')
      .optional()
  })
});

module.exports = {
  createCourseSchema,
  updateCourseSchema,
  getCoursesSchema,
  idSchema,
  createUniversitySchema,
  updateUniversitySchema
};
