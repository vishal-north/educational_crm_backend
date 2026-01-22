const { 
  serializeError, 
  handleMongoError,
  isValidationError,
  isAuthenticationError,
  isAuthorizationError,
  isNotFoundError,
  isConflictError,
  isDatabaseError
} = require('../utils/errors');

const errorHandler = (err, req, res, next) => {
  let error = err;

  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  if (error.name === 'MongoError' || error.name === 'ValidationError' || error.name === 'CastError' || error.code === 11000) {
    error = handleMongoError(error);
  }

  if (error.name === 'JsonWebTokenError') {
    error.type = 'AuthenticationError';
    error.statusCode = 401;
    error.message = 'Invalid token';
  }

  if (error.name === 'TokenExpiredError') {
    error.type = 'AuthenticationError';
    error.statusCode = 401;
    error.message = 'Token expired';
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    error.type = 'FileUploadError';
    error.statusCode = 400;
    error.message = 'File size too large';
  }

  if (error.code === 'INVALID_FILE_TYPE') {
    error.type = 'FileUploadError';
    error.statusCode = 400;
    error.message = error.message || 'Invalid file type';
  }

  let statusCode = error.statusCode || 500;
  
  if (isValidationError(error)) statusCode = 400;
  else if (isAuthenticationError(error)) statusCode = 401;
  else if (isAuthorizationError(error)) statusCode = 403;
  else if (isNotFoundError(error)) statusCode = 404;
  else if (isConflictError(error)) statusCode = 409;
  else if (isDatabaseError(error)) statusCode = 500;

  const errorResponse = {
    success: false,
    error: serializeError(error),
    timestamp: new Date().toISOString(),
    path: req.url,
    method: req.method
  };

  if (req.id) {
    errorResponse.requestId = req.id;
  }

  res.status(statusCode).json(errorResponse);
};

const notFoundHandler = (req, res, next) => {
  const error = {
    type: 'NotFoundError',
    message: `Route ${req.method} ${req.url} not found`,
    statusCode: 404
  };

  const errorResponse = {
    success: false,
    error: serializeError(error),
    timestamp: new Date().toISOString(),
    path: req.url,
    method: req.method
  };

  res.status(404).json(errorResponse);
};

const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler
};