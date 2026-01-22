const express = require('express');
const router = express.Router();

const escalationController = require('../controllers/escalationController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  idSchema,
  createEscalationSchema,
  getEscalationsSchema
} = require('../validators/escalationValidators');

// Create new escalation (operations users only)
router.post('/',
  authenticate,
  authorize(['operations']),
  validate(createEscalationSchema),
  escalationController.createEscalation
);

// Get all escalations (managers, admins, superadmins only)
router.get('/',
  authenticate,
  authorize(['manager', 'admin', 'superadmin']),
  validate(getEscalationsSchema),
  escalationController.getAllEscalations
);

// Get escalation by ID (managers, admins, superadmins, or operations user who created it)
router.get('/:id',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  escalationController.getEscalationById
);

// Accept escalation (manager, admin, superadmin only)
router.patch('/:id/accept',
  authenticate,
  authorize(['manager', 'admin', 'superadmin']),
  validate(idSchema),
  escalationController.acceptEscalation
);

// Reject escalation (manager, admin, superadmin only)
router.patch('/:id/reject',
  authenticate,
  authorize(['manager', 'admin', 'superadmin']),
  validate(idSchema),
  escalationController.rejectEscalation
);

module.exports = router;
