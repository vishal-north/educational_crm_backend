const { z } = require('zod');

const createCountrySchema = z.object({
  body: z.object({
    countryName: z.string()
      .min(2, 'Country name must be at least 2 characters long')
      .max(100, 'Country name must be less than 100 characters')
      .trim(),
    countryCode: z.string()
      .min(2, 'Country code must be at least 2 characters long')
      .max(3, 'Country code must be less than 3 characters')
      .regex(/^[A-Z]{2,3}$/, 'Country code must contain only uppercase letters')
      .trim(),
    numberOfUniversities: z.number()
      .int('Number of universities must be an integer')
      .min(0, 'Number of universities must be non-negative')
      .optional(),
    numberOfStudents: z.number()
      .int('Number of students must be an integer')
      .min(0, 'Number of students must be non-negative')
      .optional()
  })
});

const updateCountrySchema = z.object({
  body: z.object({
    countryName: z.string()
      .min(2, 'Country name must be at least 2 characters long')
      .max(100, 'Country name must be less than 100 characters')
      .trim()
      .optional(),
    countryCode: z.string()
      .min(2, 'Country code must be at least 2 characters long')
      .max(3, 'Country code must be less than 3 characters')
      .regex(/^[A-Z]{2,3}$/, 'Country code must contain only uppercase letters')
      .trim()
      .optional(),
    numberOfUniversities: z.number()
      .int('Number of universities must be an integer')
      .min(0, 'Number of universities must be non-negative')
      .optional(),
    numberOfStudents: z.number()
      .int('Number of students must be an integer')
      .min(0, 'Number of students must be non-negative')
      .optional()
  }).refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  })
});

const getCountriesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    search: z.string().max(100).optional(),
    minUniversities: z.string().regex(/^\d+$/).transform(Number).optional(),
    maxUniversities: z.string().regex(/^\d+$/).transform(Number).optional()
  })
});

const idSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format')
  })
});

module.exports = {
  createCountrySchema,
  updateCountrySchema,
  getCountriesSchema,
  idSchema
};