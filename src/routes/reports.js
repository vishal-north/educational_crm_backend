const express = require('express');
const router = express.Router();

const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

// Agent Overview Report
// GET /api/reports/agent/:agentId/overview?startDate=2024-01-01&endDate=2024-12-31
router.get('/agent/:agentId/overview',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  reportController.getAgentOverviewReport
);

// Agent Student Report
// GET /api/reports/agent/:agentId/students?nationality=USA&studyLevel=Bachelor
router.get('/agent/:agentId/students',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  reportController.getAgentStudentReport
);

// Agent Revenue Report
// GET /api/reports/agent/:agentId/revenue?startDate=2024-01-01&endDate=2024-12-31
router.get('/agent/:agentId/revenue',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  reportController.getAgentRevenueReport
);

// Agent Performance Report
// GET /api/reports/agent/:agentId/performance?startDate=2024-01-01&endDate=2024-12-31
router.get('/agent/:agentId/performance',
  authenticate,
  authorize(['agent', 'operations', 'manager', 'admin', 'superadmin']),
  reportController.getAgentPerformanceReport
);

module.exports = router;


// ============================================
// OPERATIONS REPORTS
// ============================================

// System Overview Report
// GET /api/reports/operations/system?startDate=2024-01-01&endDate=2024-12-31
router.get('/operations/system',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  reportController.getOperationsSystemReport
);

// Applications Report
// GET /api/reports/operations/applications?status=approved&agent=123&startDate=2024-01-01
router.get('/operations/applications',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  reportController.getOperationsApplicationsReport
);

// Document Verification Report
// GET /api/reports/operations/documents
router.get('/operations/documents',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  reportController.getOperationsDocumentReport
);

// Agent Comparison Report
// GET /api/reports/operations/agents?startDate=2024-01-01&endDate=2024-12-31
router.get('/operations/agents',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  reportController.getOperationsAgentComparisonReport
);

// Revenue Report
// GET /api/reports/operations/revenue?startDate=2024-01-01&endDate=2024-12-31
router.get('/operations/revenue',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  reportController.getOperationsRevenueReport
);
