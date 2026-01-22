const express = require('express');
const router = express.Router();

const documentController = require('../controllers/documentController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const { uploadLimiter } = require('../middleware/rateLimiting');
const {
  uploadDocumentSchema,
  studentDocumentUploadSchema,
  idSchema,
  userIdSchema
} = require('../validators/documentValidators');

router.post('/upload',
  authenticate,
  authorize(['student', 'agent', 'operations', 'admin', 'superadmin']),
  uploadLimiter,
  documentController.upload.single('document'),
  validate(uploadDocumentSchema),
  documentController.uploadDocument
);

router.post('/student/upload/:documentType',
  authenticate,
  authorize(['student', 'agent', 'operations', 'admin', 'superadmin']),
  uploadLimiter,
  documentController.upload.single('document'),
  validate(studentDocumentUploadSchema),
  documentController.uploadStudentDocument
);

router.get('/user/:userId',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(userIdSchema),
  documentController.getDocumentsByUser
);

router.get('/pending',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  documentController.getPendingDocuments
);

router.get('/verified',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  documentController.getVerifiedDocuments
);

router.get('/student/:userId/status',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(userIdSchema),
  documentController.getStudentDocumentStatus
);

router.patch('/student/:userId/verify/:documentType',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  documentController.verifyStudentDocument
);

// Unverify student document (operations+ only)
router.patch('/student/:userId/unverify/:documentType',
  authenticate,
  authorize(['operations', 'manager', 'admin', 'superadmin']),
  documentController.unverifyStudentDocument
);

// Get single document by ID
router.get('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  documentController.getDocumentById
);

// Download document
router.get('/:id/download',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  documentController.downloadDocument
);

// Delete document
router.delete('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'admin', 'superadmin']),
  validate(idSchema),
  documentController.deleteDocument
);


module.exports = router;