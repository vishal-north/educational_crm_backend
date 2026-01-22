const { z } = require('zod');

const createTaskSchema = z.object({
  body: z.object({
    title: z.string()
      .min(1, 'Title is required')
      .max(200, 'Title must be less than 200 characters')
      .trim(),
    description: z.string()
      .max(1000, 'Description must be less than 1000 characters')
      .optional(),
    assignedTo: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
      .optional(),
    dueDate: z.string()
      .datetime('Invalid date format')
      .optional()
  })
});

const updateTaskSchema = z.object({
  body: z.object({
    title: z.string()
      .min(1, 'Title must not be empty')
      .max(200, 'Title must be less than 200 characters')
      .trim()
      .optional(),
    description: z.string()
      .max(1000, 'Description must be less than 1000 characters')
      .optional(),
    assignedTo: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
      .optional(),
    dueDate: z.string()
      .datetime('Invalid date format')
      .optional(),
    status: z.enum(['pending', 'in_progress', 'completed'], {
      errorMap: () => ({ message: 'Status must be pending, in_progress, or completed' })
    }).optional()
  })
});

const updateTaskStatusSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'in_progress', 'completed'], {
      errorMap: () => ({ message: 'Status must be pending, in_progress, or completed' })
    })
  })
});

const getTasksSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    status: z.enum(['pending', 'in_progress', 'completed']).optional(),
    assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    assignedToMe: z.enum(['true', 'false']).optional(),
    dueDateFrom: z.string().datetime().optional(),
    dueDateTo: z.string().datetime().optional()
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  getTasksSchema,
  idSchema
};