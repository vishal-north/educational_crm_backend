const express = require('express');
const router = express.Router();

const applicationController = require('../controllers/applicationController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  createApplicationSchema,
  updateApplicationStatusSchema,
  getApplicationsSchema,
  idSchema,
  studentIdSchema
} = require('../validators/applicationValidators');

router.get('/',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(getApplicationsSchema),
  applicationController.getAllApplications
);

router.get('/student/:studentId',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(studentIdSchema),
  applicationController.getApplicationsByStudent
);

router.get('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  applicationController.getApplicationById
);

router.post('/',
  authenticate,
  authorize(['student', 'agent']),
  validate(createApplicationSchema),
  applicationController.createApplication
);

router.put('/:id',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  validate(updateApplicationStatusSchema),
  applicationController.updateApplicationStatus
);

router.delete('/:id',
  authenticate,
  authorize(['student', 'agent', 'admin', 'superadmin']),
  validate(idSchema),
  applicationController.deleteApplication
);

module.exports = router;