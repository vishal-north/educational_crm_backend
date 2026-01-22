const { z } = require('zod');

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

const createEscalationSchema = z.object({
  body: z.object({
    title: z.string()
      .min(1, 'Title is required')
      .max(200, 'Title must be less than 200 characters')
      .trim(),
    description: z.string()
      .min(1, 'Description is required')
      .max(2000, 'Description must be less than 2000 characters')
      .trim()
  })
});

const getEscalationsSchema = z.object({
  query: z.object({
    status: z.enum(['pending', 'accepted', 'rejected']).optional(),
    createdBy: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional()
  }).optional()
});

module.exports = {
  idSchema,
  createEscalationSchema,
  getEscalationsSchema
};
