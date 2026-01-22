const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { hasMinimumRole } = require('../middleware/rbac');
const { validate, validateObjectId, validatePagination } = require('../middleware/validation');
const { getUsersSchema, createUserSchema, updateUserSchema, userIdSchema } = require('../validators/userValidators');
const { agentStudentRegisterSchema } = require('../validators/authValidators');

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

// GET /users - List all users (Operations and above)
router.get('/', 
  hasMinimumRole('operations'),
  validatePagination,
  validate(getUsersSchema),
  userController.getAllUsers
);

// GET /users/:id - Get user by ID (Admin and above, or own profile)
router.get('/:id',
  validateObjectId('id'),
  validate(userIdSchema),
  userController.getUserById
);

// POST /users - Create new user (Admin and above)
router.post('/',
  hasMinimumRole('admin'),
  validate(createUserSchema),
  userController.createUser
);

// POST /users/students - Agent creates student (Agent and above)
router.post('/students',
  hasMinimumRole('agent'),
  validate(agentStudentRegisterSchema),
  userController.createStudent
);

// GET /users/agents/:agentId/students - Get all students created by an agent
router.get('/agents/:agentId/students',
  hasMinimumRole('agent'),
  validateObjectId('agentId'),
  validatePagination,
  userController.getStudentsByAgent
);

// GET /users/:id/documents/status - Get document status for user
router.get('/:id/documents/status',
  validateObjectId('id'),
  validate(userIdSchema),
  userController.getDocumentStatus
);

// PUT /users/:id - Update user (Admin and above, or own profile)
router.put('/:id',
  validateObjectId('id'),
  validate(userIdSchema),
  validate(updateUserSchema),
  userController.updateUser
);

// DELETE /users/:id - Delete user (Admin and above)
router.delete('/:id',
  hasMinimumRole('admin'),
  validateObjectId('id'),
  validate(userIdSchema),
  userController.deleteUser
);

// PUT /users/:id/approve - Approve user (Admin and above)
router.put('/:id/approve',
  hasMinimumRole('admin'),
  validateObjectId('id'),
  validate(userIdSchema),
  userController.approveUser
);

module.exports = router;