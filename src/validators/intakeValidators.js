const { z } = require('zod');

const createIntakeSchema = z.object({
  body: z.object({
    intakeName: z.string()
      .min(2, 'Intake name must be at least 2 characters long')
      .max(100, 'Intake name must be less than 100 characters')
      .trim(),
    startDate: z.string()
      .datetime('Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)'),
    expectedApplications: z.number()
      .int('Expected applications must be an integer')
      .min(0, 'Expected applications must be non-negative')
      .optional(),
    status: z.enum(['open', 'close', 'incoming', 'in_progress'], {
      errorMap: () => ({ message: 'Status must be one of: open, close, incoming, in_progress' })
    }).optional()
  })
});

const updateIntakeSchema = z.object({
  body: z.object({
    intakeName: z.string()
      .min(2, 'Intake name must be at least 2 characters long')
      .max(100, 'Intake name must be less than 100 characters')
      .trim()
      .optional(),
    startDate: z.string()
      .datetime('Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)')
      .optional(),
    expectedApplications: z.number()
      .int('Expected applications must be an integer')
      .min(0, 'Expected applications must be non-negative')
      .optional(),
    status: z.enum(['open', 'close', 'incoming', 'in_progress'], {
      errorMap: () => ({ message: 'Status must be one of: open, close, incoming, in_progress' })
    }).optional()
  }).refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  })
});

const getIntakesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    search: z.string().max(100).optional(),
    status: z.enum(['open', 'close', 'incoming', 'in_progress']).optional(),
    startDateFrom: z.string().datetime().optional(),
    startDateTo: z.string().datetime().optional()
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

module.exports = {
  createIntakeSchema,
  updateIntakeSchema,
  getIntakesSchema,
  idSchema
};