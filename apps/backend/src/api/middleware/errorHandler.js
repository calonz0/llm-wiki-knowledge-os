const logger = require('../../infrastructure/observability/logger');

function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';

  logger.error('Request error', {
    status,
    message,
    path: req.path,
    method: req.method,
    stack: status >= 500 ? err.stack : undefined,
  });

  res.status(status).json({
    error: message,
    status,
    path: req.path,
    timestamp: new Date().toISOString(),
  });
}

module.exports = errorHandler;
