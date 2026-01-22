const express = require('express');
const router = express.Router();

const intakeController = require('../controllers/intakeController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  createIntakeSchema,
  updateIntakeSchema,
  getIntakesSchema,
  idSchema
} = require('../validators/intakeValidators');

// Get all intakes (accessible to all authenticated users)
router.get('/',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(getIntakesSchema),
  intakeController.getAllIntakes
);

// Get active intakes (accessible to all authenticated users)
router.get('/active',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  intakeController.getActiveIntakes
);

// Get upcoming intakes (accessible to all authenticated users)
router.get('/upcoming',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  intakeController.getUpcomingIntakes
);

// Get single intake by ID
router.get('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  intakeController.getIntakeById
);

// Create new intake (admin only)
router.post('/',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(createIntakeSchema),
  intakeController.createIntake
);

// Update intake (admin only)
router.put('/:id',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  validate(updateIntakeSchema),
  intakeController.updateIntake
);

// Delete intake (admin only)
router.delete('/:id',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  intakeController.deleteIntake
);

module.exports = router;