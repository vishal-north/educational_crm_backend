const express = require('express');
const universityController = require('../controllers/universityController');
const { authenticate } = require('../middleware/auth');
const { hasMinimumRole } = require('../middleware/rbac');
const { validate, validateObjectId, validatePagination } = require('../middleware/validation');
const { createUniversitySchema, updateUniversitySchema, idSchema } = require('../validators/courseValidators');

const router = express.Router();

// All university routes require authentication
router.use(authenticate);

// GET /universities - List all universities (All authenticated users)
router.get('/', 
  validatePagination,
  universityController.getAllUniversities
);

// GET /universities/:id - Get university by ID (All authenticated users)
router.get('/:id',
  validateObjectId('id'),
  validate(idSchema),
  universityController.getUniversityById
);

// POST /universities - Create new university (Admin and above)
router.post('/',
  hasMinimumRole('admin'),
  validate(createUniversitySchema),
  universityController.createUniversity
);

// PUT /universities/:id - Update university (Admin and above)
router.put('/:id',
  hasMinimumRole('admin'),
  validateObjectId('id'),
  validate(idSchema),
  validate(updateUniversitySchema),
  universityController.updateUniversity
);

// DELETE /universities/:id - Delete university (Admin and above)
router.delete('/:id',
  hasMinimumRole('admin'),
  validateObjectId('id'),
  validate(idSchema),
  universityController.deleteUniversity
);

module.exports = router;