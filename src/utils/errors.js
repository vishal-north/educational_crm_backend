// Custom error creation functions (function-based, no classes)

const createValidationError = (message, details = []) => {
  const error = new Error(message);
  error.name = 'ValidationError';
  error.type = 'ValidationError';
  error.statusCode = 400;
  error.details = details;
  return error;
};

const createAuthenticationError = (message = 'Authentication failed') => {
  const error = new Error(message);
  error.name = 'AuthenticationError';
  error.type = 'AuthenticationError';
  error.statusCode = 401;
  return error;
};

const createAuthorizationError = (message = 'Insufficient permissions') => {
  const error = new Error(message);
  error.name = 'AuthorizationError';
  error.type = 'AuthorizationError';
  error.statusCode = 403;
  return error;
};

const createNotFoundError = (message = 'Resource not found') => {
  const error = new Error(message);
  error.name = 'NotFoundError';
  error.type = 'NotFoundError';
  error.statusCode = 404;
  return error;
};

const createConflictError = (message = 'Resource conflict') => {
  const error = new Error(message);
  error.name = 'ConflictError';
  error.type = 'ConflictError';
  error.statusCode = 409;
  return error;
};

const createDatabaseError = (message = 'Database operation failed') => {
  const error = new Error(message);
  error.name = 'DatabaseError';
  error.type = 'DatabaseError';
  error.statusCode = 500;
  return error;
};

const createInternalServerError = (message = 'Internal server error') => {
  const error = new Error(message);
  error.name = 'InternalServerError';
  error.type = 'InternalServerError';
  error.statusCode = 500;
  return error;
};

const createFileUploadError = (message = 'File upload failed') => {
  const error = new Error(message);
  error.name = 'FileUploadError';
  error.type = 'FileUploadError';
  error.statusCode = 400;
  return error;
};

// Error type checking functions
const isValidationError = (error) => {
  return error.name === 'ValidationError' || error.type === 'ValidationError';
};

const isAuthenticationError = (error) => {
  return error.name === 'AuthenticationError' || error.type === 'AuthenticationError';
};

const isAuthorizationError = (error) => {
  return error.name === 'AuthorizationError' || error.type === 'AuthorizationError';
};

const isNotFoundError = (error) => {
  return error.name === 'NotFoundError' || error.type === 'NotFoundError';
};

const isConflictError = (error) => {
  return error.name === 'ConflictError' || error.type === 'ConflictError';
};

const isDatabaseError = (error) => {
  return error.name === 'DatabaseError' || error.type === 'DatabaseError';
};

// Error serialization
const serializeError = (error) => {
  return {
    type: error.type || error.name || 'Error',
    message: error.message,
    details: error.details || undefined,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
  };
};

// MongoDB error handling
const handleMongoError = (error) => {
  if (error.code === 11000) {
    // Duplicate key error
    const field = error.keyPattern ? Object.keys(error.keyPattern)[0] : 'field';
    return createConflictError(`${field} already exists`);
  }
  
  if (error.name === 'ValidationError') {
    const details = error.errors ? Object.values(error.errors).map(err => ({
      field: err.path,
      message: err.message
    })) : [];
    return createValidationError('Validation failed', details);
  }
  
  if (error.name === 'CastError') {
    return createValidationError(`Invalid ${error.path}: ${error.value}`);
  }
  
  return createDatabaseError(error.message);
};

module.exports = {
  createValidationError,
  createAuthenticationError,
  createAuthorizationError,
  createNotFoundError,
  createConflictError,
  createDatabaseError,
  createInternalServerError,
  createFileUploadError,
  isValidationError,
  isAuthenticationError,
  isAuthorizationError,
  isNotFoundError,
  isConflictError,
  isDatabaseError,
  serializeError,
  handleMongoError
};