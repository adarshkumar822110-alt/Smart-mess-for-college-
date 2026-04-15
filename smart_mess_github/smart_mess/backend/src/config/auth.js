const jwt       = require('jsonwebtoken');
const AppError  = require('../utils/AppError');

const ACCESS_EXPIRES  = process.env.JWT_EXPIRES_IN         || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

// ─── Token signing ───────────────────────────────────────────────────────────

function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, type: 'access' },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_EXPIRES }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES }
  );
}

// ─── Token verification ──────────────────────────────────────────────────────

function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'access') throw new Error('Wrong token type');
    return decoded;
  } catch {
    throw AppError.unauthorized('Invalid or expired access token');
  }
}

function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    if (decoded.type !== 'refresh') throw new Error('Wrong token type');
    return decoded;
  } catch {
    throw AppError.unauthorized('Invalid or expired refresh token');
  }
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};