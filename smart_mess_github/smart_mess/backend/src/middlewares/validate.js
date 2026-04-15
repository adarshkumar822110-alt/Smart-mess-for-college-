const { validationResult, body, query, param } = require('express-validator');
const AppError = require('../utils/AppError');

const MEAL_TYPES      = ['breakfast', 'lunch', 'snacks', 'dinner'];
const DISH_CATEGORIES = ['breakfast', 'main', 'side', 'snack', 'dessert', 'drink'];
const SENTIMENTS      = ['positive', 'neutral', 'negative'];
const ROLES           = ['student', 'admin', 'staff'];

/**
 * Run after validator chains — collects all errors and throws 400 if any exist.
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    return next(AppError.badRequest(messages.join('. ')));
  }
  next();
}

// ─── Reusable field validators ────────────────────────────────────────────────

const v = {
  mongoId: (field, location = 'params') => {
    const chain = location === 'params' ? param(field) : location === 'query' ? query(field) : body(field);
    return chain.isMongoId().withMessage(`${field} must be a valid ID`);
  },

  mealType: (location = 'body') => {
    const chain = location === 'query' ? query('mealType') : body('mealType');
    return chain.isIn(MEAL_TYPES).withMessage(`mealType must be one of: ${MEAL_TYPES.join(', ')}`);
  },

  date: (field = 'date', location = 'body') => {
    const chain = location === 'query' ? query(field) : body(field);
    return chain.isISO8601().withMessage(`${field} must be a valid ISO 8601 date`);
  },

  rating: () =>
    body('rating')
      .isFloat({ min: 1, max: 5 })
      .withMessage('rating must be between 1 and 5'),

  sentiment: (required = false) => {
    const chain = body('sentiment');
    if (required) return chain.isIn(SENTIMENTS).withMessage(`sentiment must be one of: ${SENTIMENTS.join(', ')}`);
    return chain.optional({ nullable: true }).isIn(SENTIMENTS).withMessage(`sentiment must be one of: ${SENTIMENTS.join(', ')}`);
  },
};

// ─── Auth ─────────────────────────────────────────────────────────────────────

const authValidators = {
  register: [
    body('username').trim().isLength({ min: 3, max: 50 }).withMessage('username must be 3–50 characters'),
    body('password').isLength({ min: 6 }).withMessage('password must be at least 6 characters'),
    body('role').optional().isIn(ROLES).withMessage(`role must be one of: ${ROLES.join(', ')}`),
    body('email').optional({ nullable: true }).isEmail().normalizeEmail().withMessage('Invalid email'),
    body('name').optional().trim().isLength({ max: 100 }).withMessage('name must be ≤ 100 characters'),
    handleValidationErrors,
  ],

  login: [
    body('username').notEmpty().withMessage('username is required'),
    body('password').notEmpty().withMessage('password is required'),
    handleValidationErrors,
  ],

  changePassword: [
    body('currentPassword').notEmpty().withMessage('currentPassword is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('newPassword must be at least 6 characters'),
    handleValidationErrors,
  ],
};

// ─── Users ────────────────────────────────────────────────────────────────────

const usersValidators = {
  updateProfile: [
    body('name').optional().trim().isLength({ max: 100 }).withMessage('name must be ≤ 100 characters'),
    body('email').optional({ nullable: true }).isEmail().normalizeEmail().withMessage('Invalid email'),
    handleValidationErrors,
  ],

  updateUser: [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('role').optional().isIn(ROLES).withMessage(`role must be one of: ${ROLES.join(', ')}`),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    handleValidationErrors,
  ],
};

// ─── Dishes ───────────────────────────────────────────────────────────────────

const dishesValidators = {
  create: [
    body('name').trim().notEmpty().isLength({ max: 100 }).withMessage('name is required (max 100 chars)'),
    body('category').isIn(DISH_CATEGORIES).withMessage(`category must be one of: ${DISH_CATEGORIES.join(', ')}`),
    body('isVeg').isBoolean().withMessage('isVeg must be boolean'),
    body('caloriesPerServing').isFloat({ min: 1 }).withMessage('caloriesPerServing must be > 0'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    body('description').optional().trim().isLength({ max: 500 }),
    handleValidationErrors,
  ],

  update: [
    param('id').isMongoId().withMessage('Invalid dish ID'),
    body('name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('category').optional().isIn(DISH_CATEGORIES).withMessage(`category must be one of: ${DISH_CATEGORIES.join(', ')}`),
    body('isVeg').optional().isBoolean().withMessage('isVeg must be boolean'),
    body('caloriesPerServing').optional().isFloat({ min: 1 }).withMessage('caloriesPerServing must be > 0'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    handleValidationErrors,
  ],
};

// ─── Menus ────────────────────────────────────────────────────────────────────

const menusValidators = {
  create: [
    v.date('date'),
    v.mealType(),
    body('finalized').optional().isBoolean().withMessage('finalized must be boolean'),
    body('dishes').optional().isArray().withMessage('dishes must be an array'),
    body('dishes.*.dishId').optional().isMongoId().withMessage('Each dishId must be valid'),
    handleValidationErrors,
  ],

  update: [
    param('id').isMongoId().withMessage('Invalid menu ID'),
    body('finalized').optional().isBoolean().withMessage('finalized must be boolean'),
    handleValidationErrors,
  ],
};

// ─── Votes ────────────────────────────────────────────────────────────────────

const votesValidators = {
  create: [
    body('targetDate').isISO8601().withMessage('targetDate must be a valid ISO 8601 date'),
    v.mealType(),
    body('dishId').isMongoId().withMessage('dishId must be a valid ID'),
    handleValidationErrors,
  ],
};

// ─── Ratings ─────────────────────────────────────────────────────────────────

const ratingsValidators = {
  create: [
    v.date('date'),
    v.mealType(),
    body('dishId').isMongoId().withMessage('dishId must be a valid ID'),
    v.rating(),
    body('comment').optional().trim().isLength({ max: 1000 }).withMessage('comment must be ≤ 1000 chars'),
    v.sentiment(),
    handleValidationErrors,
  ],

  update: [
    param('id').isMongoId().withMessage('Invalid rating ID'),
    v.rating().optional(),
    v.sentiment(),
    body('comment').optional().trim().isLength({ max: 1000 }),
    handleValidationErrors,
  ],
};

// ─── QR Scans ─────────────────────────────────────────────────────────────────

const qrScansValidators = {
  create: [
    v.date('date'),
    v.mealType(),
    body('scanTime').optional().isISO8601().withMessage('scanTime must be a valid ISO 8601 datetime'),
    handleValidationErrors,
  ],
};

// ─── Polls ────────────────────────────────────────────────────────────────────

const pollsValidators = {
  create: [
    body('title').trim().notEmpty().isLength({ max: 200 }).withMessage('title is required (max 200 chars)'),
    v.date('targetDate'),
    v.mealType(),
    body('dishes').isArray({ min: 2 }).withMessage('dishes must contain at least 2 dish IDs'),
    body('dishes.*').isMongoId().withMessage('Each dish must be a valid ID'),
    handleValidationErrors,
  ],

  castVote: [
    param('id').isMongoId().withMessage('Invalid poll ID'),
    body('dishId').isMongoId().withMessage('dishId must be a valid ID'),
    handleValidationErrors,
  ],
};

module.exports = {
  authValidators,
  usersValidators,
  dishesValidators,
  menusValidators,
  pollsValidators,
  ratingsValidators,
  qrScansValidators,
  handleValidationErrors,
  MEAL_TYPES,
  DISH_CATEGORIES,
  SENTIMENTS,
};