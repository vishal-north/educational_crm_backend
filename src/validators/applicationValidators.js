const { z } = require('zod');

const createApplicationSchema = z.object({
  body: z.object({
    student: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format'),
    course: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format')
  })
});

const updateApplicationStatusSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'approved', 'rejected', 'in_progress'], {
      errorMap: () => ({ message: 'Status must be pending, approved, rejected, or in_progress' })
    })
  })
});

const getApplicationsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    status: z.enum(['pending', 'approved', 'rejected', 'in_progress']).optional(),
    student: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    agent: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    course: z.string().regex(/^[0-9a-fA-F]{24}$/).optional()
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

const studentIdSchema = z.object({
  params: z.object({
    studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format')
  })
});

module.exports = {
  createApplicationSchema,
  updateApplicationStatusSchema,
  getApplicationsSchema,
  idSchema,
  studentIdSchema
};