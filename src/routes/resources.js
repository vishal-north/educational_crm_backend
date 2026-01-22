const express = require('express');
const router = express.Router();

const resourceController = require('../controllers/resourceController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const { uploadLimiter } = require('../middleware/rateLimiting');
const {
  createTextResourceSchema,
  createFileResourceSchema,
  updateResourceSchema,
  getResourcesSchema,
  idSchema
} = require('../validators/resourceValidators');

// Get all resources (accessible to all authenticated users)
router.get('/',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(getResourcesSchema),
  resourceController.getAllResources
);

// Get single resource by ID
router.get('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  resourceController.getResourceById
);

// Download resource file
router.get('/:id/download',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  resourceController.downloadResource
);

// Debug endpoint to test file info
router.get('/:id/debug',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  async (req, res, next) => {
    try {
      const resourceService = require('../services/resourceService');
      const fileInfo = await resourceService.downloadResource(req.params.id, req.user, req);
      const fs = require('fs');
      const path = require('path');
      const absolutePath = path.resolve(fileInfo.filePath);
      
      res.json({
        success: true,
        data: {
          ...fileInfo,
          absolutePath,
          fileExists: fs.existsSync(absolutePath),
          fileStats: fs.existsSync(absolutePath) ? fs.statSync(absolutePath) : null
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Create text resource (admin only)
router.post('/text',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(createTextResourceSchema),
  resourceController.createTextResource
);

// Create file resource (admin only) with rate limiting
router.post('/file',
  authenticate,
  authorize(['admin', 'superadmin']),
  uploadLimiter,
  resourceController.upload.single('resource'),
  resourceController.createFileResource
);

// Update resource (admin only)
router.put('/:id',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  validate(updateResourceSchema),
  resourceController.updateResource
);

// Delete resource (admin only)
router.delete('/:id',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  resourceController.deleteResource
);

module.exports = router;