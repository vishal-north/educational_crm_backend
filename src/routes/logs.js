const express = require('express');
const router = express.Router();

const logController = require('../controllers/logController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  getLogsSchema,
  getUserLogsSchema,
  getResourceLogsSchema,
  getAuditLogsSchema,
  getUserAuditLogsSchema
} = require('../validators/logValidators');

// Activity Log Routes

// Get all activity logs (admin and superadmin only)
router.get('/activity',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(getLogsSchema),
  logController.getAllActivityLogs
);

// Get activity logs for a specific user (admin and superadmin only, or own logs)
router.get('/activity/user/:userId',
  authenticate,
  authorize(['admin', 'superadmin']), // TODO: Add logic to allow users to see their own logs
  validate(getUserLogsSchema),
  logController.getUserActivityLogs
);

// Get activity logs for a specific resource (admin and superadmin only)
router.get('/activity/resource/:resourceType/:resourceId',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(getResourceLogsSchema),
  logController.getResourceActivityLogs
);

// Audit Log Routes

// Get all audit logs (admin and superadmin only)
router.get('/audit',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(getAuditLogsSchema),
  logController.getAllAuditLogs
);

// Get audit logs for a specific user (admin and superadmin only)
router.get('/audit/user/:userId',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(getUserAuditLogsSchema),
  logController.getUserAuditLogs
);

// Helper Routes

// Get available actions and resource types for filtering
router.get('/metadata',
  authenticate,
  authorize(['admin', 'superadmin']),
  logController.getLogMetadata
);

module.exports = router;