const documentService = require('../services/documentService');
const { createSuccessResponse } = require('../utils/responses');
const multer = require('multer');
const path = require('path');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = documentService.ALLOWED_FILE_TYPES;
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
    fileSize: documentService.MAX_FILE_SIZE
  }
});

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    const documentData = {
      user: req.body.user,
      application: req.body.application,
      documentType: req.body.documentType
    };

    const document = await documentService.uploadDocument(req.file, documentData, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Document uploaded successfully',
      document
    ));
  } catch (error) {
    next(error);
  }
};

const uploadStudentDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    const documentType = req.params.documentType;
    const userId = req.body.userId || req.user._id.toString(); // Use current user if not specified

    const result = await documentService.uploadStudentDocument(
      req.file, 
      documentType, 
      userId, 
      req.user, 
      req
    );

    res.status(201).json(createSuccessResponse(
      'Student document uploaded successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getDocumentsByUser = async (req, res, next) => {
  try {
    const documents = await documentService.getDocumentsByUser(req.params.userId, req.user, req);

    res.status(200).json(createSuccessResponse(
      'User documents retrieved successfully',
      documents
    ));
  } catch (error) {
    next(error);
  }
};

const getDocumentById = async (req, res, next) => {
  try {
    const document = await documentService.getDocumentById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Document retrieved successfully',
      document
    ));
  } catch (error) {
    next(error);
  }
};

const downloadDocument = async (req, res, next) => {
  try {
    const fileInfo = await documentService.downloadDocument(req.params.id, req.user, req);

    res.setHeader('Content-Type', fileInfo.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileInfo.fileName}"`);
    res.sendFile(path.resolve(fileInfo.filePath));
  } catch (error) {
    next(error);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const result = await documentService.deleteDocument(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

const getStudentDocumentStatus = async (req, res, next) => {
  try {
    const status = await documentService.getStudentDocumentStatus(req.params.userId, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Student document status retrieved successfully',
      status
    ));
  } catch (error) {
    next(error);
  }
};

const verifyStudentDocument = async (req, res, next) => {
  try {
    const { userId, documentType } = req.params;

    const result = await documentService.verifyStudentDocument(userId, documentType, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      result.documentStatus
    ));
  } catch (error) {
    next(error);
  }
};

const unverifyStudentDocument = async (req, res, next) => {
  try {
    const { userId, documentType } = req.params;

    const result = await documentService.unverifyStudentDocument(userId, documentType, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      result.documentStatus
    ));
  } catch (error) {
    next(error);
  }
};

const getPendingDocuments = async (req, res, next) => {
  try {
    const { documentType, status } = req.query;
    const { page, limit } = req.query;
    const result = await documentService.getPendingDocuments(
      { documentType, status },
      { page: parseInt(page) || 1, limit: parseInt(limit) || 10 },
      req.user,
      req
    );

    res.status(200).json(createSuccessResponse(
      'Pending documents retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getVerifiedDocuments = async (req, res, next) => {
  try {
    const { documentType } = req.query;
    const { page, limit } = req.query;
    const result = await documentService.getVerifiedDocuments(
      { documentType },
      { page: parseInt(page) || 1, limit: parseInt(limit) || 10 },
      req.user,
      req
    );

    res.status(200).json(createSuccessResponse(
      'Verified documents retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  upload,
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
  getVerifiedDocuments
};