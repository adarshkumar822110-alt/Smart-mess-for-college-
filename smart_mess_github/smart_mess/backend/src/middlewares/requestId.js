const { v4: uuidv4 } = require('uuid');

/**
 * Attaches a unique request ID to every request and response.
 * Respects an incoming X-Request-Id header so distributed systems
 * can propagate trace IDs end-to-end.
 */
function requestId(req, res, next) {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-Id', req.id);
  next();
}

module.exports = requestId;
