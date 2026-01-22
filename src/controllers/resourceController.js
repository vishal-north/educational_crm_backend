const resourceService = require('../services/resourceService');
const { createSuccessResponse } = require('../utils/responses');
const multer = require('multer');
const path = require('path');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = resourceService.ALLOWED_RESOURCE_FILE_TYPES;
  const fileExtension = path.extname(file.originalname).toLowerCase();
  
  if (allowedTypes.includes(fileExtension)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${fileExtension} not allowed. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: resourceService.MAX_RESOURCE_FILE_SIZE
  }
});

const getAllResources = async (req, res, next) => {
  try {
    const filters = {
      search: req.query.search,
      resourceType: req.query.resourceType,
      category: req.query.category
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await resourceService.getAllResources(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Resources retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getResourceById = async (req, res, next) => {
  try {
    const resource = await resourceService.getResourceById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Resource retrieved successfully',
      resource
    ));
  } catch (error) {
    next(error);
  }
};

const createTextResource = async (req, res, next) => {
  try {
    const resource = await resourceService.createTextResource(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Text resource created successfully',
      resource
    ));
  } catch (error) {
    next(error);
  }
};

const createFileResource = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    // Manual validation for multipart form data
    const { title, resourceType, category } = req.body;
    
    if (!title || title.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Title is required'
      });
    }

    if (title.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Title must be less than 200 characters'
      });
    }

    if (!resourceType) {
      return res.status(400).json({
        success: false,
        message: 'Resource type is required'
      });
    }

    const validResourceTypes = ['PDF', 'DOCX', 'XLSX', 'MP4', 'HTML', 'JPG'];
    if (!validResourceTypes.includes(resourceType)) {
      return res.status(400).json({
        success: false,
        message: 'Resource type must be one of: PDF, DOCX, XLSX, MP4, HTML, JPG'
      });
    }

    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'Category is required'
      });
    }

    const validCategories = ['Guides', 'Documents', 'Videos', 'Templates', 'Tools'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Category must be one of: Guides, Documents, Videos, Templates, Tools'
      });
    }

    const resourceData = {
      title: title.trim(),
      resourceType,
      category
    };

    const resource = await resourceService.createFileResource(req.file, resourceData, req.user, req);

    res.status(201).json(createSuccessResponse(
      'File resource created successfully',
      resource
    ));
  } catch (error) {
    next(error);
  }
};

const updateResource = async (req, res, next) => {
  try {
    const resource = await resourceService.updateResource(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Resource updated successfully',
      resource
    ));
  } catch (error) {
    next(error);
  }
};

const downloadResource = async (req, res, next) => {
  try {
    const fileInfo = await resourceService.downloadResource(req.params.id, req.user, req);
    
    console.log('Download file info:', fileInfo);
    
    const fs = require('fs');
    const absolutePath = path.resolve(fileInfo.filePath);
    
    console.log('Absolute file path:', absolutePath);
    
    // Check if file exists
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server'
      });
    }

    // Get file stats
    const stats = fs.statSync(absolutePath);
    
    // Set proper headers for file download
    res.setHeader('Content-Type', fileInfo.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileInfo.fileName}"`);
    res.setHeader('Content-Length', stats.size);
    res.setHeader('Cache-Control', 'no-cache');
    
    // Create read stream and pipe to response
    const fileStream = fs.createReadStream(absolutePath);
    
    fileStream.on('error', (err) => {
      console.error('File stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: 'Error reading file'
        });
      }
    });
    
    fileStream.pipe(res);
    
  } catch (error) {
    console.error('Download error:', error);
    next(error);
  }
};

const deleteResource = async (req, res, next) => {
  try {
    const result = await resourceService.deleteResource(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  upload,
  getAllResources,
  getResourceById,
  createTextResource,
  createFileResource,
  updateResource,
  downloadResource,
  deleteResource
};