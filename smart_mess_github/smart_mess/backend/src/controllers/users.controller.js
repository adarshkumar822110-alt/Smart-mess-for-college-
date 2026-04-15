const { users } = require('../services');
const AppError   = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginationMeta } = require('../utils/pagination');

function toPublicUser(user) {
  if (!user) return null;
  return {
    id:          user._id,
    username:    user.username,
    role:        user.role,
    name:        user.name,
    email:       user.email,
    isActive:    user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt:   user.createdAt,
  };
}

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { role, isActive, search } = req.query;

  const filter = {};
  if (role)     filter.role     = role;
  if (typeof isActive !== 'undefined') filter.isActive = isActive === 'true';
  if (search) filter.$or = [
    { username: { $regex: search, $options: 'i' } },
    { name:     { $regex: search, $options: 'i' } },
    { email:    { $regex: search, $options: 'i' } },
  ];

  const [docs, total] = await users.list(filter, { limit, skip });
  res.json({ data: docs.map(toPublicUser), meta: paginationMeta(total, page, limit) });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await users.findById(req.params.id);
  if (!user) throw AppError.notFound('User not found');
  res.json(toPublicUser(user));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await users.findById(req.user.id);
  if (!user) throw AppError.notFound('User not found');
  res.json(toPublicUser(user));
});

const updateCurrentUserProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;
  const update = {};
  if (typeof name  !== 'undefined') update.name  = name;
  if (typeof email !== 'undefined') update.email = email;

  if (!Object.keys(update).length) throw AppError.badRequest('No fields to update');

  const user = await users.update(req.user.id, update);
  if (!user) throw AppError.notFound('User not found');
  res.json(toPublicUser(user));
});

const updateUser = asyncHandler(async (req, res) => {
  const { name, email, role, isActive } = req.body;
  const update = {};
  if (typeof name     !== 'undefined') update.name     = name;
  if (typeof email    !== 'undefined') update.email    = email;
  if (typeof role     !== 'undefined') update.role     = role;
  if (typeof isActive !== 'undefined') update.isActive = Boolean(isActive);

  if (!Object.keys(update).length) throw AppError.badRequest('No fields to update');

  const user = await users.update(req.params.id, update);
  if (!user) throw AppError.notFound('User not found');
  res.json(toPublicUser(user));
});

const updateUserActive = asyncHandler(async (req, res) => {
  const user = await users.setActive(req.params.id, req.body.isActive);
  if (!user) throw AppError.notFound('User not found');
  res.json(toPublicUser(user));
});

const deleteUser = asyncHandler(async (req, res) => {
  // FIX: prevent an admin from deleting their own account
  if (req.params.id === req.user.id) {
    throw AppError.badRequest('You cannot delete your own account');
  }

  const user = await users.remove(req.params.id);
  if (!user) throw AppError.notFound('User not found');
  res.status(204).end();
});

module.exports = {
  listUsers,
  getUser,
  getCurrentUser,
  updateCurrentUserProfile,
  updateUser,
  updateUserActive,
  deleteUser,
};
