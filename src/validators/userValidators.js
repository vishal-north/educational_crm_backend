const { z } = require('zod');

const createUserSchema = z.object({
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
    role: z.enum(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin'], {
      errorMap: () => ({ message: 'Invalid role specified' })
    }),
    profile: z.object({
      dateOfBirth: z.string().datetime().optional(),
      address: z.string().max(500).optional(),
      phoneNumber: z.string().max(20).optional(),
      companyName: z.string().max(100).optional()
    }).optional()
  })
});

const updateUserSchema = z.object({
  body: z.object({
    firstName: z.string()
      .min(2, 'First name must be at least 2 characters long')
      .max(50, 'First name must be less than 50 characters')
      .trim()
      .optional(),
    lastName: z.string()
      .min(2, 'Last name must be at least 2 characters long')
      .max(50, 'Last name must be less than 50 characters')
      .trim()
      .optional(),
    email: z.string()
      .email('Invalid email format')
      .toLowerCase()
      .trim()
      .optional(),
    profile: z.object({
      dateOfBirth: z.string().datetime().optional(),
      address: z.string().max(500).optional(),
      phoneNumber: z.string().max(20).optional(),
      companyName: z.string().max(100).optional()
    }).optional(),
    isActive: z.boolean().optional(),
    isApproved: z.boolean().optional()
  })
});

const getUsersSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    role: z.enum(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']).optional(),
    isActive: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
    isApproved: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
    search: z.string().max(100).optional()
  })
});

const userIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
  })
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  getUsersSchema,
  userIdSchema
};