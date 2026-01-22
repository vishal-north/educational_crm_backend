const express = require('express');
const courseController = require('../controllers/courseController');
const { authenticate } = require('../middleware/auth');
const { hasMinimumRole } = require('../middleware/rbac');
const { validate, validateObjectId, validatePagination } = require('../middleware/validation');
const { createCourseSchema, updateCourseSchema, getCoursesSchema, idSchema } = require('../validators/courseValidators');

const router = express.Router();

router.use(authenticate);

// GET /courses - List all courses (All authenticated users)
router.get('/', 
  validatePagination,
  validate(getCoursesSchema),
  courseController.getAllCourses
);

// GET /courses/search - Search courses with advanced filtering (All authenticated users)
router.get('/search',
  validatePagination,
  validate(getCoursesSchema),
  courseController.searchCourses
);

// NEW: GET /courses/available - Get only open courses (All authenticated users)
router.get('/available',
  validatePagination,
  validate(getCoursesSchema),
  courseController.getAvailableCourses
);

// NEW: GET /courses/by-intake/:intakeId - Get courses by intake (All authenticated users)
router.get('/by-intake/:intakeId',
  validateObjectId('intakeId'),
  validatePagination,
  courseController.getCoursesByIntake
);

// GET /courses/:id - Get course by ID (All authenticated users)
router.get('/:id',
  validateObjectId('id'),
  validate(idSchema),
  courseController.getCourseById
);

// POST /courses - Create new course (Admin and above)
router.post('/',
  hasMinimumRole('admin'),
  validate(createCourseSchema),
  courseController.createCourse
);

// PUT /courses/:id - Update course (Admin and above)
router.put('/:id',
  hasMinimumRole('admin'),
  validateObjectId('id'),
  validate(idSchema),
  validate(updateCourseSchema),
  courseController.updateCourse
);

// DELETE /courses/:id - Delete course (Admin and above)
router.delete('/:id',
  hasMinimumRole('admin'),
  validateObjectId('id'),
  validate(idSchema),
  courseController.deleteCourse
);

module.exports = router;