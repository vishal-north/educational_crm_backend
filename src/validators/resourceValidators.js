const { z } = require('zod');

const createTextResourceSchema = z.object({
  body: z.object({
    title: z.string()
      .min(1, 'Title is required')
      .max(200, 'Title must be less than 200 characters')
      .trim(),
    content: z.string()
      .min(1, 'Content is required')
      .max(10000, 'Content must be less than 10000 characters'),
    resourceType: z.enum(['PDF', 'DOCX', 'XLSX', 'MP4', 'HTML', 'JPG', 'TEXT'], {
      errorMap: () => ({ message: 'Resource type must be one of: PDF, DOCX, XLSX, MP4, HTML, JPG, TEXT' })
    }),
    category: z.enum(['Guides', 'Documents', 'Videos', 'Templates', 'Tools'], {
      errorMap: () => ({ message: 'Category must be one of: Guides, Documents, Videos, Templates, Tools' })
    })
  })
});

const createFileResourceSchema = z.object({
  body: z.object({
    title: z.string()
      .min(1, 'Title is required')
      .max(200, 'Title must be less than 200 characters')
      .trim(),
    resourceType: z.enum(['PDF', 'DOCX', 'XLSX', 'MP4', 'HTML', 'JPG'], {
      errorMap: () => ({ message: 'Resource type must be one of: PDF, DOCX, XLSX, MP4, HTML, JPG' })
    }),
    category: z.enum(['Guides', 'Documents', 'Videos', 'Templates', 'Tools'], {
      errorMap: () => ({ message: 'Category must be one of: Guides, Documents, Videos, Templates, Tools' })
    })
  })
});

const updateResourceSchema = z.object({
  body: z.object({
    title: z.string()
      .min(1, 'Title must not be empty')
      .max(200, 'Title must be less than 200 characters')
      .trim()
      .optional(),
    content: z.string()
      .min(1, 'Content must not be empty')
      .max(10000, 'Content must be less than 10000 characters')
      .optional(),
    resourceType: z.enum(['PDF', 'DOCX', 'XLSX', 'MP4', 'HTML', 'JPG', 'TEXT'], {
      errorMap: () => ({ message: 'Resource type must be one of: PDF, DOCX, XLSX, MP4, HTML, JPG, TEXT' })
    }).optional(),
    category: z.enum(['Guides', 'Documents', 'Videos', 'Templates', 'Tools'], {
      errorMap: () => ({ message: 'Category must be one of: Guides, Documents, Videos, Templates, Tools' })
    }).optional()
  })
});

const getResourcesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    search: z.string().max(100).optional(),
    resourceType: z.enum(['PDF', 'DOCX', 'XLSX', 'MP4', 'HTML', 'JPG', 'TEXT']).optional(),
    category: z.enum(['Guides', 'Documents', 'Videos', 'Templates', 'Tools']).optional()
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

module.exports = {
  createTextResourceSchema,
  createFileResourceSchema,
  updateResourceSchema,
  getResourcesSchema,
  idSchema
};