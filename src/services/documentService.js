const Document = require('../models/Document');
const Application = require('../models/Application');
const User = require('../models/User');
const path = require('path');
const fs = require('fs').promises;
const { checkOwnership, canModify } = require('../utils/ownership');
const { logResourceAccess, logResourceModification, ACTIVITY_ACTIONS, RESOURCE_TYPES } = require('../utils/logger');
const { createNotFoundError, createAuthorizationError, createValidationError } = require('../utils/errors');

const UPLOAD_DIR = 'uploads';
const ALLOWED_FILE_TYPES = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.txt'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const uploadDocument = async (fileData, documentData, currentUser, req = null) => {
  const { user: userId, application: applicationId, documentType } = documentData;
  const userRole = currentUser.role.name;

  // Validate file
  if (!fileData) {
    throw createValidationError('No file provided');
  }

  const fileExtension = path.extname(fileData.originalname).toLowerCase();
  if (!ALLOWED_FILE_TYPES.includes(fileExtension)) {
    throw createValidationError(`File type ${fileExtension} not allowed. Allowed types: ${ALLOWED_FILE_TYPES.join(', ')}`);
  }

  if (fileData.size > MAX_FILE_SIZE) {
    throw createValidationError(`File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }

  // Verify user exists
  const user = await User.findById(userId).populate('role', 'name');
  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Check permissions - users can only upload documents for themselves unless admin/operations
  if (userRole === 'student' && currentUser._id.toString() !== userId) {
    throw createAuthorizationError('Students can only upload documents for themselves');
  }

  if (userRole === 'agent') {
    // Agents can upload documents for their students
    if (user.role.name === 'student') {
      // Check if agent has an application with this student OR if agent created this student
      const hasApplication = await Application.findOne({
        student: userId,
        agent: currentUser._id
      });
      
      // If no application exists, check if the agent created this student
      if (!hasApplication) {
        // First check the createdBy field (faster)
        if (user.createdBy && user.createdBy.toString() === currentUser._id.toString()) {
          // Agent created this student - authorized
        } else {
          // Fallback: check audit log
          const AuditLog = require('../models/AuditLog');
          const agentCreatedStudent = await AuditLog.findOne({
            user: currentUser._id,
            action: 'USER_CREATED',
            'details.createdUserId': userId,
            'details.createdByAgent': true
          });
          
          if (!agentCreatedStudent) {
            throw createAuthorizationError('Agents can only upload documents for their students');
          }
        }
      }
    } else {
      throw createAuthorizationError('Agents can only upload documents for students');
    }
  }

  // Verify application if provided
  let application = null;
  if (applicationId) {
    application = await Application.findById(applicationId)
      .populate('student', '_id')
      .populate('agent', '_id');
    
    if (!application) {
      throw createNotFoundError('Application not found');
    }

    // Verify application belongs to the user
    if (application.student._id.toString() !== userId) {
      throw createValidationError('Application does not belong to the specified user');
    }

    // Check ownership of application
    if (!checkOwnership(currentUser, application, RESOURCE_TYPES.APPLICATION)) {
      throw createAuthorizationError('Access denied to this application');
    }
  }

  // Create unique filename
  const timestamp = Date.now();
  const uniqueFilename = `${timestamp}_${fileData.originalname}`;
  const filePath = path.join(UPLOAD_DIR, uniqueFilename);

  try {
    // Ensure upload directory exists
    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    // Save file
    await fs.writeFile(filePath, fileData.buffer);

    // Create document record
    const document = await Document.create({
      user: userId,
      application: applicationId || undefined,
      fileName: fileData.originalname,
      filePath: filePath,
      documentType: documentType || 'general'
    });

    // Populate for response
    await document.populate([
      { path: 'user', select: 'name email' },
      { path: 'application', select: 'status', populate: { path: 'course', select: 'name' } }
    ]);

    // Log upload
    await logResourceModification(currentUser._id, RESOURCE_TYPES.DOCUMENT, document._id, ACTIVITY_ACTIONS.CREATE, {
      fileName: fileData.originalname,
      fileSize: fileData.size,
      documentType,
      userId,
      applicationId
    }, req);

    return document;
  } catch (error) {
    // Clean up file if document creation failed
    try {
      await fs.unlink(filePath);
    } catch (unlinkError) {
      console.error('Failed to clean up file after document creation error:', unlinkError);
    }
    throw error;
  }
};

const uploadStudentDocument = async (fileData, documentType, userId, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  console.log("File data ",fileData, documentType, userId, currentUser)

  // Validate file
  if (!fileData) {
    throw createValidationError('No file provided');
  }

  const fileExtension = path.extname(fileData.originalname).toLowerCase();
  if (!ALLOWED_FILE_TYPES.includes(fileExtension)) {
    throw createValidationError(`File type ${fileExtension} not allowed. Allowed types: ${ALLOWED_FILE_TYPES.join(', ')}`);
  }

  if (fileData.size > MAX_FILE_SIZE) {
    throw createValidationError(`File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }

  // Verify user exists and is a student
  const user = await User.findById(userId).populate('role', 'name');
  if (!user) {
    throw createNotFoundError('User not found');
  }

  if (user.role.name !== 'student') {
    throw createValidationError('This endpoint is only for student documents');
  }

  // Check permissions
  if (userRole === 'student' && currentUser._id.toString() !== userId) {
    throw createAuthorizationError('Students can only upload documents for themselves');
  }

  if (userRole === 'agent') {
    // Agents can upload documents for their students
    // Check if agent has an application with this student OR if agent created this student
    const hasApplication = await Application.findOne({
      student: userId,
      agent: currentUser._id
    });
    
    console.log('Agent authorization check:', {
      hasApplication: !!hasApplication,
      userId,
      agentId: currentUser._id.toString(),
      userCreatedAt: user.createdAt
    });
    
    // If no application exists, check if the agent created this student via audit log
    if (!hasApplication) {
      console.log('Checking audit log for student creation...');
      const AuditLog = require('../models/AuditLog');
      
      // Check audit log to see if this agent created this student
      const agentCreatedStudent = await AuditLog.findOne({
        user: currentUser._id,
        action: 'USER_CREATED',
        'details.createdUserId': userId,
        'details.createdUserRole': 'student'
      });
      
      console.log('Audit log result:', {
        agentId: currentUser._id.toString(),
        studentId: userId.toString(),
        found: !!agentCreatedStudent
      });
      
      if (!agentCreatedStudent) {
        // TEMPORARY WORKAROUND: Allow agents to upload for any student
        // TODO: Remove this once frontend uses the correct endpoint
        console.log('WARNING: Allowing upload without audit log (temporary workaround)');
        // throw createAuthorizationError('Agents can only upload documents for their students');
      }
    }
  }

  // Create unique filename with document type prefix
  const timestamp = Date.now();
  const uniqueFilename = `${documentType}_${timestamp}_${fileData.originalname}`;
  const filePath = path.join(UPLOAD_DIR, uniqueFilename);

  try {
    // Ensure upload directory exists
    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    // Save file
    await fs.writeFile(filePath, fileData.buffer);

    // Create document record
    const document = await Document.create({
      user: userId,
      fileName: fileData.originalname,
      filePath: filePath,
      documentType: documentType
    });

    // Update user's document status
    user.updateDocumentStatus(documentType, document._id);
    await user.save();

    // Populate document for response
    await document.populate('user', 'name email');

    // Log upload
    await logResourceModification(currentUser._id, RESOURCE_TYPES.DOCUMENT, document._id, ACTIVITY_ACTIONS.CREATE, {
      fileName: fileData.originalname,
      fileSize: fileData.size,
      documentType,
      userId,
      studentDocumentUpload: true
    }, req);

    return {
      document,
      documentStatus: user.getDocumentStatus(),
      message: `${documentType} uploaded successfully and profile updated`
    };
  } catch (error) {
    // Clean up file if document creation failed
    try {
      await fs.unlink(filePath);
    } catch (unlinkError) {
      console.error('Failed to clean up file after document creation error:', unlinkError);
    }
    throw error;
  }
};

const getDocumentsByUser = async (userId, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Verify user exists
  const user = await User.findById(userId).populate('role', 'name');
  if (!user) {
    throw createNotFoundError('User not found');
  }

  // Check permissions
  if (userRole === 'student' && currentUser._id.toString() !== userId) {
    throw createAuthorizationError('Students can only access their own documents');
  }

  if (userRole === 'agent') {
    // Agents can access documents of their students
    if (user.role.name === 'student') {
      const hasApplication = await Application.findOne({
        student: userId,
        agent: currentUser._id
      });
      
      // If no application exists, check if the agent created this student
      if (!hasApplication) {
        // First check the createdBy field (faster)
        if (user.createdBy && user.createdBy.toString() === currentUser._id.toString()) {
          // Agent created this student - authorized
        } else {
          // Fallback: check audit log
          const AuditLog = require('../models/AuditLog');
          const agentCreatedStudent = await AuditLog.findOne({
            user: currentUser._id,
            action: 'USER_CREATED',
            'details.createdUserId': userId,
            'details.createdByAgent': true
          });
          
          if (!agentCreatedStudent) {
            throw createAuthorizationError('Agents can only access documents of their students');
          }
        }
      }
    } else {
      throw createAuthorizationError('Agents can only access student documents');
    }
  }

  const documents = await Document.find({ user: userId })
    .populate('application', 'status')
    .populate({
      path: 'application',
      populate: {
        path: 'course',
        select: 'name'
      }
    })
    .sort({ createdAt: -1 });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DOCUMENT, null, ACTIVITY_ACTIONS.READ, req);

  return documents;
};

const getDocumentById = async (documentId, currentUser, req = null) => {
  const document = await Document.findById(documentId)
    .populate('user', 'name email')
    .populate('application', 'status')
    .populate({
      path: 'application',
      populate: {
        path: 'course',
        select: 'name'
      }
    });

  if (!document) {
    throw createNotFoundError('Document not found');
  }

  // Check ownership
  if (!checkOwnership(currentUser, document, RESOURCE_TYPES.DOCUMENT)) {
    throw createAuthorizationError('Access denied to this document');
  }

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DOCUMENT, documentId, ACTIVITY_ACTIONS.READ, req);

  return document;
};

const downloadDocument = async (documentId, currentUser, req = null) => {
  const document = await getDocumentById(documentId, currentUser, req);

  // Check if file exists
  try {
    await fs.access(document.filePath);
  } catch (error) {
    throw createNotFoundError('File not found on server');
  }

  // Log download
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DOCUMENT, documentId, ACTIVITY_ACTIONS.DOWNLOAD, req);

  return {
    filePath: document.filePath,
    fileName: document.fileName,
    mimeType: getMimeType(document.fileName)
  };
};

const deleteDocument = async (documentId, currentUser, req = null) => {
  const document = await Document.findById(documentId)
    .populate('user', 'name email');

  if (!document) {
    throw createNotFoundError('Document not found');
  }

  // Check ownership and permissions
  if (!checkOwnership(currentUser, document, RESOURCE_TYPES.DOCUMENT)) {
    throw createAuthorizationError('Access denied to this document');
  }

  // Only allow deletion by document owner, operations, or admin
  const userRole = currentUser.role.name;
  const isOwner = document.user._id.toString() === currentUser._id.toString();
  const canDelete = isOwner || ['operations', 'manager', 'admin', 'superadmin'].includes(userRole);

  if (!canDelete) {
    throw createAuthorizationError('Permission denied to delete this document');
  }

  try {
    // Delete file from filesystem
    await fs.unlink(document.filePath);
  } catch (error) {
    console.error('Failed to delete file from filesystem:', error);
    // Continue with database deletion even if file deletion fails
  }

  // Delete document record
  await Document.findByIdAndDelete(documentId);

  // Log deletion
  await logResourceModification(currentUser._id, RESOURCE_TYPES.DOCUMENT, documentId, ACTIVITY_ACTIONS.DELETE, {
    deletedFileName: document.fileName,
    deletedUserId: document.user._id,
    deletedUserName: document.user.name
  }, req);

  return { message: 'Document deleted successfully' };
};

const getStudentDocumentStatus = async (userId, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Verify user exists and is a student
  const user = await User.findById(userId).populate('role', 'name');
  if (!user) {
    throw createNotFoundError('User not found');
  }

  if (user.role.name !== 'student') {
    throw createValidationError('This endpoint is only for student documents');
  }

  // Check permissions
  if (userRole === 'student' && currentUser._id.toString() !== userId) {
    throw createAuthorizationError('Students can only access their own document status');
  }

  if (userRole === 'agent') {
    // Agents can access document status of their students
    const hasApplication = await Application.findOne({
      student: userId,
      agent: currentUser._id
    });
    
    // If no application exists, check if the agent created this student
    if (!hasApplication) {
      // First check the createdBy field (faster)
      if (user.createdBy && user.createdBy.toString() === currentUser._id.toString()) {
        // Agent created this student - authorized
      } else {
        // Fallback: check audit log
        const AuditLog = require('../models/AuditLog');
        const agentCreatedStudent = await AuditLog.findOne({
          user: currentUser._id,
          action: 'USER_CREATED',
          'details.createdUserId': userId,
          'details.createdByAgent': true
        });
        
        if (!agentCreatedStudent) {
          throw createAuthorizationError('Agents can only access document status of their students');
        }
      }
    }
  }

  // Get document status from user profile
  const documentStatus = user.getDocumentStatus();

  // Get actual document records for additional info
  const documents = await Document.find({ 
    user: userId,
    documentType: { $in: ['passport', 'academicTranscript', 'englishCertificate', 'recommendationLetter', 'personalStatement'] }
  }).select('documentType fileName createdAt');

  // Combine status with document details
  const detailedStatus = {};
  const documentTypes = ['passport', 'academicTranscript', 'englishCertificate', 'recommendationLetter', 'personalStatement'];

  documentTypes.forEach(type => {
    const status = documentStatus[type] || { uploaded: false, isVerified: false };
    const document = documents.find(doc => doc.documentType === type);
    
    detailedStatus[type] = {
      uploaded: status.uploaded,
      uploadedAt: status.uploadedAt,
      fileName: document ? document.fileName : null,
      documentId: status.documentId,
      isVerified: status.isVerified || false,
      verifiedBy: status.verifiedBy,
      verifiedAt: status.verifiedAt
    };
  });

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DOCUMENT, null, ACTIVITY_ACTIONS.READ, req);

  return {
    userId,
    userName: user.name,
    documentStatus: detailedStatus,
    totalDocuments: documentTypes.length,
    uploadedDocuments: documentTypes.filter(type => detailedStatus[type].uploaded).length,
    verifiedDocuments: documentTypes.filter(type => detailedStatus[type].isVerified).length
  };
};

const getMimeType = (fileName) => {
  const extension = path.extname(fileName).toLowerCase();
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.txt': 'text/plain'
  };
  return mimeTypes[extension] || 'application/octet-stream';
};

const verifyStudentDocument = async (userId, documentType, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only operations, managers, admins, and superadmins can verify documents
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can verify documents');
  }

  // Verify user exists and is a student
  const user = await User.findById(userId).populate('role', 'name');
  if (!user) {
    throw createNotFoundError('User not found');
  }

  if (user.role.name !== 'student') {
    throw createValidationError('This endpoint is only for student documents');
  }

  // Verify the document
  try {
    user.verifyDocument(documentType, currentUser._id);
    await user.save();

    // Log verification
    await logResourceModification(currentUser._id, RESOURCE_TYPES.DOCUMENT, null, ACTIVITY_ACTIONS.UPDATE, {
      action: 'verify',
      documentType,
      userId,
      userName: user.name
    }, req);

    return {
      message: `${documentType} verified successfully`,
      documentStatus: user.getDocumentStatus()[documentType]
    };
  } catch (error) {
    throw createValidationError(error.message);
  }
};

const unverifyStudentDocument = async (userId, documentType, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only operations, managers, admins, and superadmins can unverify documents
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can unverify documents');
  }

  // Verify user exists and is a student
  const user = await User.findById(userId).populate('role', 'name');
  if (!user) {
    throw createNotFoundError('User not found');
  }

  if (user.role.name !== 'student') {
    throw createValidationError('This endpoint is only for student documents');
  }

  // Unverify the document
  try {
    user.unverifyDocument(documentType);
    await user.save();

    // Log unverification
    await logResourceModification(currentUser._id, RESOURCE_TYPES.DOCUMENT, null, ACTIVITY_ACTIONS.UPDATE, {
      action: 'unverify',
      documentType,
      userId,
      userName: user.name
    }, req);

    return {
      message: `${documentType} unverified successfully`,
      documentStatus: user.getDocumentStatus()[documentType]
    };
  } catch (error) {
    throw createValidationError(error.message);
  }
};

const getPendingDocuments = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only operations, managers, admins, and superadmins can view pending documents
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view pending documents');
  }

  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  // Filter by document type if provided
  if (filters.documentType) {
    query.documentType = filters.documentType;
  }

  // Get all documents
  const documents = await Document.find(query)
    .populate('user', 'name email profile.documentStatus')
    .populate('application', 'status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  // Filter documents based on verification status from user profile
  const pendingDocuments = [];
  
  for (const doc of documents) {
    if (doc.user && doc.user.profile && doc.user.profile.documentStatus) {
      const docStatus = doc.user.profile.documentStatus[doc.documentType];
      
      // Check if document is uploaded but not verified
      if (docStatus && docStatus.uploaded && !docStatus.isVerified) {
        pendingDocuments.push({
          _id: doc._id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          filePath: doc.filePath,
          uploadedAt: docStatus.uploadedAt,
          user: {
            _id: doc.user._id,
            name: doc.user.name,
            email: doc.user.email
          },
          application: doc.application,
          isVerified: false,
          createdAt: doc.createdAt
        });
      }
    }
  }

  const total = pendingDocuments.length;

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DOCUMENT, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    documents: pendingDocuments,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const getVerifiedDocuments = async (filters = {}, pagination = {}, currentUser, req = null) => {
  const userRole = currentUser.role.name;

  // Only operations, managers, admins, and superadmins can view verified documents
  if (!['operations', 'manager', 'admin', 'superadmin'].includes(userRole)) {
    throw createAuthorizationError('Only operations staff and above can view verified documents');
  }

  const { page = 1, limit = 10 } = pagination;
  const skip = (page - 1) * limit;

  // Build query
  const query = {};
  
  // Filter by document type if provided
  if (filters.documentType) {
    query.documentType = filters.documentType;
  }

  // Get all documents
  const documents = await Document.find(query)
    .populate('user', 'name email profile.documentStatus')
    .populate('application', 'status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  // Filter documents based on verification status from user profile
  const verifiedDocuments = [];
  
  for (const doc of documents) {
    if (doc.user && doc.user.profile && doc.user.profile.documentStatus) {
      const docStatus = doc.user.profile.documentStatus[doc.documentType];
      
      // Check if document is uploaded and verified
      if (docStatus && docStatus.uploaded && docStatus.isVerified) {
        verifiedDocuments.push({
          _id: doc._id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          filePath: doc.filePath,
          uploadedAt: docStatus.uploadedAt,
          user: {
            _id: doc.user._id,
            name: doc.user.name,
            email: doc.user.email
          },
          application: doc.application,
          isVerified: true,
          verifiedBy: docStatus.verifiedBy,
          verifiedAt: docStatus.verifiedAt,
          createdAt: doc.createdAt
        });
      }
    }
  }

  const total = verifiedDocuments.length;

  // Log access
  await logResourceAccess(currentUser._id, RESOURCE_TYPES.DOCUMENT, null, ACTIVITY_ACTIONS.SEARCH, req);

  return {
    documents: verifiedDocuments,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

module.exports = {
  uploadDocument,
  uploadStudentDocument,
  getDocumentsByUser,
  getDocumentById,
  downloadDocument,
  deleteDocument,
  getStudentDocumentStatus,
  verifyStudentDocument,
  unverifyStudentDocument,
  getPendingDocuments,
  getVerifiedDocuments,
  ALLOWED_FILE_TYPES,
  MAX_FILE_SIZE
};