const { verifyAccessToken } = require('../config/auth');
const AppError = require('../utils/AppError');

function extractBearer(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7);
  return token || null;
}

/**
 * Verifies the Bearer JWT and attaches { id, role, token } to req.user.
 * Also checks the token revocation list (handles logout).
 * Hard-fails with 401 if missing, invalid, or revoked.
 */
async function requireAuth(req, res, next) {
  const token = extractBearer(req);
  if (!token) return next(AppError.unauthorized('Authorization token required'));

  try {
    const decoded = verifyAccessToken(token);
    req.user = { id: decoded.sub, role: decoded.role, token, exp: decoded.exp };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Optionally attaches req.user if a valid, non-revoked token is present.
 * Does NOT fail if no token — use for mixed public/private endpoints.
 */
async function optionalAuth(req, res, next) {
  const token = extractBearer(req);
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      req.user = { id: decoded.sub, role: decoded.role, token, exp: decoded.exp };
    } catch {
      // silently ignore invalid optional tokens
    }
  }
  next();
}

/**
 * Requires one of the specified roles. Must be used AFTER requireAuth.
 * @param {string[]} roles
 */
function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(AppError.forbidden(`Requires role: ${roles.join(' or ')}`));
    }
    next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole };