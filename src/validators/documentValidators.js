const { z } = require('zod');

const uploadDocumentSchema = z.object({
  body: z.object({
    user: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
    application: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid application ID format')
      .optional(),
    documentType: z.string()
      .min(1, 'Document type is required')
      .max(50, 'Document type must be less than 50 characters')
      .optional()
  })
});

const studentDocumentUploadSchema = z.object({
  params: z.object({
    documentType: z.enum(['passport', 'academicTranscript', 'englishCertificate', 'recommendationLetter', 'personalStatement'], {
      errorMap: () => ({ message: 'Invalid document type. Must be one of: passport, academicTranscript, englishCertificate, recommendationLetter, personalStatement' })
    })
  }),
  body: z.object({
    userId: z.string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
      .optional() // Optional for students (will use their own ID), required for agents
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

const userIdSchema = z.object({
  params: z.object({
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format')
  })
});

module.exports = {
  uploadDocumentSchema,
  studentDocumentUploadSchema,
  idSchema,
  userIdSchema
};