const { z } = require('zod');

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

const getCommissionsSchema = z.object({
  query: z.object({
    agent: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid agent ID format').optional(),
    status: z.enum(['pending', 'paid']).optional(),
    isApproved: z.enum(['true', 'false']).optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional()
  }).optional()
});

const updateCommissionStatusSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'paid'], {
      required_error: 'Status is required',
      invalid_type_error: 'Status must be either pending or paid'
    })
  })
});

module.exports = {
  idSchema,
  getCommissionsSchema,
  updateCommissionStatusSchema
};
