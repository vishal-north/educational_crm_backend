const Resource = require('../models/Resource');
const User = require('../models/User');
const path = require('path');
const fs = require('fs').promises;
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createAuthorizationError, createValidationError } = require('../utils/errors');

const RESOURCE_UPLOAD_DIR = 'uploads/resources';
const ALLOWED_RESOURCE_FILE_TYPES = ['.pdf', '.doc', '.docx', '.xlsx', '.xls', '.jpg', '.jpeg', '.png', '.txt', '.mp4', '.mp3', '.html', '.htm'];
const MAX_RESOURCE_FILE_SIZE = 50 * 1024 * 1024; // 50MB for resources

const getAllResources = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;
  const userRole = currentUser.role.name;

  // Build query
  const query = {};
  
  // Apply filters
  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: 'i' } },
      { content: { $regex: filters.search, $options: 'i' } }
    ];
  }

  if (filters.resourceType) {
    query.resourceType = filters.resourceType;
  }

  if (filters.category) {
    query.category = filters.category;
  }

  const resources = await Resource.find(query)
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Resource.countDocuments(query);

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.RESOURCE, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    resources,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getResourceById = async (resourceId, currentUser, req = null) => {
  const resource = await Resource.findById(resourceId)
    .populate('createdBy', 'name email');

  if (!resource) {
    throw createNotFoundError('Resource not found');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.RESOURCE, resourceId, ACTIVITY_ACTIONS.READ, req);

  return resource;
};

const createTextResource = async (resourceData, currentUser, req = null) => {
  const { title, content, resourceType, category } = resourceData;
  const userRole = currentUser.role.name;

  // Only admins and superadmins can create resources
  if (!['admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only administrators can create resources');
  }

  if (!title || !content) {
    throw createValidationError('Title and content are required for text resources');
  }

  if (!resourceType || !category) {
    throw createValidationError('Resource type and category are required');
  }

  const resource = await Resource.create({
    title,
    content,
    resourceType,
    category,
    createdBy: currentUser._id
  });

  // Populate for response
  await resource.populate('createdBy', 'name email');

  // Log creation
  await logResourceModification(currentUser._id, RESOURCE_TYPES.RESOURCE, resource._id, ACTIVITY_ACTIONS.CREATE, {
    title,
    type: 'text',
    resourceType,
    category,
    contentLength: content.length
  }, req);

  return resource;
};

const createFileResource = async (fileData, resourceData, currentUser, req = null) => {
  const { title, resourceType, category } = resourceData;
  const userRole = currentUser.role.name;

  // Only admins and superadmins can create resources
  if (!['admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only administrators can create resources');
  }

  // Validate file
  if (!fileData) {
    throw createValidationError('No file provided');
  }

  const fileExtension = path.extname(fileData.originalname).toLowerCase();
  if (!ALLOWED_RESOURCE_FILE_TYPES.includes(fileExtension)) {
    throw createValidationError(`File type ${fileExtension} not allowed. Allowed types: ${ALLOWED_RESOURCE_FILE_TYPES.join(', ')}`);
  }

  if (fileData.size > MAX_RESOURCE_FILE_SIZE) {
    throw createValidationError(`File size exceeds maximum limit of ${MAX_RESOURCE_FILE_SIZE / (1024 * 1024)}MB`);
  }

  if (!title) {
    throw createValidationError('Title is required for file resources');
  }

  if (!resourceType || !category) {
    throw createValidationError('Resource type and category are required');
  }

  // Validate that resourceType matches file extension
  const resourceTypeToExtension = {
    'PDF': ['.pdf'],
    'DOCX': ['.doc', '.docx'],
    'XLSX': ['.xlsx', '.xls'],
    'MP4': ['.mp4'],
    'HTML': ['.html', '.htm'],
    'JPG': ['.jpg', '.jpeg', '.png']
  };

  if (resourceTypeToExtension[resourceType] && !resourceTypeToExtension[resourceType].includes(fileExtension)) {
    throw createValidationError(`File extension ${fileExtension} does not match resource type ${resourceType}`);
  }

  // Create unique filename
  const timestamp = Date.now();
  const uniqueFilename = `${timestamp}_${fileData.originalname}`;
  const filePath = path.join(RESOURCE_UPLOAD_DIR, uniqueFilename);

  try {
    // Ensure upload directory exists
    await fs.mkdir(RESOURCE_UPLOAD_DIR, { recursive: true });

    // Save file
    await fs.writeFile(filePath, fileData.buffer);

    // Create resource record
    const resource = await Resource.create({
      title,
      filePath: filePath,
      resourceType,
      category,
      createdBy: currentUser._id
    });

    // Populate for response
    await resource.populate('createdBy', 'name email');

    // Log creation
    await logResourceModification(currentUser._id, RESOURCE_TYPES.RESOURCE, resource._id, ACTIVITY_ACTIONS.CREATE, {
      title,
      type: 'file',
      resourceType,
      category,
      fileName: fileData.originalname,
      fileSize: fileData.size
    }, req);

    return resource;
  } catch (error) {
    // Clean up file if resource creation failed
    try {
      await fs.unlink(filePath);
    } catch (unlinkError) {
      console.error('Failed to clean up file after resource creation error:', unlinkError);
    }
    throw error;
  }
};

const updateResource = async (resourceId, updateData, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only admins and superadmins can update resources
  if (!['admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only administrators can update resources');
  }

  const resource = await Resource.findById(resourceId);
  if (!resource) {
    throw createNotFoundError('Resource not found');
  }

  // Update allowed fields
  const allowedUpdates = ['title', 'content', 'resourceType', 'category'];
  const updates = {};
  
  allowedUpdates.forEach(field => {
    if (updateData[field] !== undefined) {
      updates[field] = updateData[field];
    }
  });

  if (Object.keys(updates).length === 0) {
    throw createValidationError('No valid fields to update');
  }

  const updatedResource = await Resource.findByIdAndUpdate(
    resourceId,
    updates,
    { new: true, runValidators: true }
  ).populate('createdBy', 'name email');

  // Log update
  await logResourceModification(currentUser._id, RESOURCE_TYPES.RESOURCE, resourceId, ACTIVITY_ACTIONS.UPDATE, {
    updatedFields: Object.keys(updates),
    updates
  }, req);

  return updatedResource;
};

const downloadResource = async (resourceId, currentUser, req = null) => {
  const resource = await Resource.findById(resourceId);
  if (!resource) {
    throw createNotFoundError('Resource not found');
  }

  if (!resource.filePath) {
    throw createValidationError('This resource is not a downloadable file');
  }

  // Check if file exists
  try {
    await fs.access(resource.filePath);
  } catch (error) {
    throw createNotFoundError('File not found on server');
  }
console.log("resource to download", resource)
  // Log download
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.RESOURCE, resourceId, ACTIVITY_ACTIONS.DOWNLOAD, req);

  return {
    filePath: resource.filePath,
    fileName: path.basename(resource.filePath),
    mimeType: getMimeType(resource.filePath)
  };
};

const deleteResource = async (resourceId, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only admins and superadmins can delete resources
  if (!['admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only administrators can delete resources');
  }

  const resource = await Resource.findById(resourceId);
  if (!resource) {
    throw createNotFoundError('Resource not found');
  }

  // Delete file if it exists
  if (resource.filePath) {
    try {
      await fs.unlink(resource.filePath);
    } catch (error) {
      console.error('Failed to delete resource file from filesystem:', error);
      // Continue with database deletion even if file deletion fails
    }
  }

  // Delete resource record
  await Resource.findByIdAndDelete(resourceId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.RESOURCE, resourceId, ACTIVITY_ACTIONS.DELETE, {
    deletedTitle: resource.title,
    deletedType: resource.filePath ? 'file' : 'text'
  }, req);

  return { message: 'Resource deleted successfully' };
};

const getMimeType = (fileName) => {
  const extension = path.extname(fileName).toLowerCase();
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xls': 'application/vnd.ms-excel',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.txt': 'text/plain',
    '.mp4': 'video/mp4',
    '.mp3': 'audio/mpeg',
    '.html': 'text/html',
    '.htm': 'text/html'
  };
  return mimeTypes[extension] || 'application/octet-stream';
};

module.exports = {
  getAllResources,
  getResourceById,
  createTextResource,
  createFileResource,
  updateResource,
  downloadResource,
  deleteResource,
  ALLOWED_RESOURCE_FILE_TYPES,
  MAX_RESOURCE_FILE_SIZE
};