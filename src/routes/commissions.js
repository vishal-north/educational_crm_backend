const express = require('express');
const router = express.Router();

const commissionController = require('../controllers/commissionController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  idSchema,
  getCommissionsSchema,
  updateCommissionStatusSchema
} = require('../validators/commissionValidators');

// Get all commissions (agents see their own, operations+ see all)
router.get('/',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(getCommissionsSchema),
  commissionController.getAllCommissions
);

// Get commission by ID
router.get('/:id',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  commissionController.getCommissionById
);

// Approve commission (manager, admin, superadmin only)
router.patch('/:id/approve',
  authenticate,
  authorize(['manager', 'admin', 'superadmin']),
  validate(idSchema),
  commissionController.approveCommission
);

// Update commission status (admin, superadmin only)
router.patch('/:id/status',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  validate(updateCommissionStatusSchema),
  commissionController.updateCommissionStatus
);

module.exports = router;
