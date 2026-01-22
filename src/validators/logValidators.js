const { z } = require('zod');

const getLogsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
    action: z.string().max(50).optional(),
    resource: z.string().max(50).optional(),
    resourceId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format').optional(),
    startDate: z.string().datetime('Invalid start date format. Use ISO 8601 format').optional(),
    endDate: z.string().datetime('Invalid end date format. Use ISO 8601 format').optional()
  })
});

const getUserLogsSchema = z.object({
  params: z.object({
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
  }),
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    action: z.string().max(50).optional(),
    resource: z.string().max(50).optional(),
    resourceId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format').optional(),
    startDate: z.string().datetime('Invalid start date format. Use ISO 8601 format').optional(),
    endDate: z.string().datetime('Invalid end date format. Use ISO 8601 format').optional()
  })
});

const getResourceLogsSchema = z.object({
  params: z.object({
    resourceType: z.string().min(1, 'Resource type is required').max(50),
    resourceId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format')
  }),
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
    action: z.string().max(50).optional(),
    startDate: z.string().datetime('Invalid start date format. Use ISO 8601 format').optional(),
    endDate: z.string().datetime('Invalid end date format. Use ISO 8601 format').optional()
  })
});

const getAuditLogsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
    action: z.string().max(50).optional(),
    startDate: z.string().datetime('Invalid start date format. Use ISO 8601 format').optional(),
    endDate: z.string().datetime('Invalid end date format. Use ISO 8601 format').optional()
  })
});

const getUserAuditLogsSchema = z.object({
  params: z.object({
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
  }),
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    action: z.string().max(50).optional(),
    startDate: z.string().datetime('Invalid start date format. Use ISO 8601 format').optional(),
    endDate: z.string().datetime('Invalid end date format. Use ISO 8601 format').optional()
  })
});

module.exports = {
  getLogsSchema,
  getUserLogsSchema,
  getResourceLogsSchema,
  getAuditLogsSchema,
  getUserAuditLogsSchema
};