const express = require('express');
const router = express.Router();

const taskController = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  getTasksSchema,
  idSchema
} = require('../validators/taskValidators');

// Get all tasks (role-based filtering applied in service)
router.get('/',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(getTasksSchema),
  taskController.getAllTasks
);

// Get my tasks (tasks assigned to current user)
router.get('/my-tasks',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  taskController.getMyTasks
);

// Get single task by ID
router.get('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  taskController.getTaskById
);

// Create new task
router.post('/',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  validate(createTaskSchema),
  taskController.createTask
);

// Update task status only
router.patch('/:id/status',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  validate(updateTaskStatusSchema),
  taskController.updateTaskStatus
);

// Update full task details
router.put('/:id',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  validate(updateTaskSchema),
  taskController.updateTask
);

// Delete task
router.delete('/:id',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  taskController.deleteTask
);

module.exports = router;