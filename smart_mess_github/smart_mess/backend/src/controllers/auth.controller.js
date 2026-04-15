const bcrypt    = require('bcryptjs');
const { users } = require('../services');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../config/auth');
const AppError  = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function toPublicUser(user) {
  return {
    id:       user._id,
    username: user.username,
    role:     user.role,
    name:     user.name,
    email:    user.email,
  };
}

function issueTokens(user) {
  return {
    accessToken:  signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

const register = asyncHandler(async (req, res) => {
  const { username, password, role, name, email } = req.body;

  const existing = await users.findByUsername(username.toLowerCase());
  if (existing) throw AppError.conflict(`Username "${username}" is already taken`);

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await users.create({
    username: username.toLowerCase(),
    passwordHash,
    role: role || 'student',
    name,
    email,
  });

  const tokens = issueTokens(user);
  res.status(201).json({ ...tokens, user: toPublicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  const user = await users.findByUsername(username.toLowerCase());
  if (!user) throw AppError.unauthorized('Invalid credentials');

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) throw AppError.unauthorized('Invalid credentials');

  if (!user.isActive) throw AppError.forbidden('Account is inactive. Contact an administrator.');

  await users.setLastLogin(user._id);

  const tokens = issueTokens(user);
  res.json({ ...tokens, user: toPublicUser(user) });
});

const logout = asyncHandler(async (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw AppError.badRequest('refreshToken is required');

  const decoded = verifyRefreshToken(refreshToken);
  const user    = await users.findById(decoded.sub);

  if (!user)         throw AppError.unauthorized('User not found');
  if (!user.isActive) throw AppError.forbidden('Account is inactive');

  const tokens = issueTokens(user);
  res.json(tokens);
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await users.findById(req.user.id);
  if (!user) throw AppError.notFound('User not found');

  const match = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!match) throw AppError.badRequest('Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await users.update(user._id, { passwordHash });

  res.json({ message: 'Password changed successfully' });
});

module.exports = { register, login, logout, refresh, changePassword };