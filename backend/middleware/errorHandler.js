// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.stack);

  // Default error response
  let error = {
    success: false,
    message: 'Internal server error',
    ...err
  };

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message);
    error = {
      success: false,
      message: 'Validation Error',
      errors: message
    };
    return res.status(400).json(error);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = {
      success: false,
      message,
      field: Object.keys(err.keyValue)[0]
    };
    return res.status(400).json(error);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = {
      success: false,
      message: 'Invalid token'
    };
    return res.status(401).json(error);
  }

  if (err.name === 'TokenExpiredError') {
    error = {
      success: false,
      message: 'Token expired'
    };
    return res.status(401).json(error);
  }

  // Database connection errors
  if (err.name === 'SequelizeConnectionError') {
    error = {
      success: false,
      message: 'Database connection failed'
    };
    return res.status(503).json(error);
  }

  // Sequelize validation errors
  if (err.name === 'SequelizeValidationError') {
    const message = err.errors.map(e => e.message);
    error = {
      success: false,
      message: 'Validation Error',
      errors: message
    };
    return res.status(400).json(error);
  }

  // File upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    error = {
      success: false,
      message: 'File too large'
    };
    return res.status(400).json(error);
  }

  // Rate limiting errors
  if (err.statusCode === 429) {
    error = {
      success: false,
      message: 'Too many requests, please try again later'
    };
    return res.status(429).json(error);
  }

  // Custom API errors
  if (err.statusCode) {
    error = {
      success: false,
      message: err.message,
      statusCode: err.statusCode
    };
    return res.status(err.statusCode).json(error);
  }

  // Default server error
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Something went wrong!' 
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
};

// 404 handler
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
};

// Async error handler wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  notFound,
  asyncHandler
};