const express = require('express');
const router = express.Router();

const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { dashboardLimiter } = require('../middleware/rateLimiting');

// Get dashboard data based on user role (main endpoint) with rate limiting
router.get('/',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  dashboardLimiter,
  dashboardController.getDashboard
);

// Get specific role-based dashboards (for testing or specific access) with rate limiting
router.get('/student',
  authenticate,
  authorize(['student', 'admin', 'superadmin']),
  dashboardLimiter,
  dashboardController.getStudentDashboard
);

router.get('/agent',
  authenticate,
  authorize(['agent', 'admin', 'superadmin']),
  dashboardLimiter,
  dashboardController.getAgentDashboard
);

router.get('/operations',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  dashboardLimiter,
  dashboardController.getOperationsDashboard
);

router.get('/manager',
  authenticate,
  authorize(['manager', 'admin', 'superadmin']),
  dashboardLimiter,
  dashboardController.getManagerDashboard
);

router.get('/admin',
  authenticate,
  authorize(['admin', 'superadmin']),
  dashboardLimiter,
  dashboardController.getAdminDashboard
);

module.exports = router;