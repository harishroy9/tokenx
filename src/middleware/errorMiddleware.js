// Centralized Error Handling Middleware
// This catches all errors passed via next(error) and sends a proper response

const errorMiddleware = (err, req, res, next) => {
  console.error('Error:', err.message); // log the error for debugging

  // Default to 500 if no status code was set
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message: message,
    // Show stack trace only in development mode
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = { errorMiddleware };
