const express    = require('express');
const rateLimit  = require('express-rate-limit');
const mongoose   = require('mongoose');

const { requireAuth, optionalAuth, requireRole } = require('../middlewares/auth');
const {
  authValidators, usersValidators, dishesValidators,
  menusValidators, pollsValidators, ratingsValidators, qrScansValidators,
} = require('../middlewares/validate');

const authCtrl    = require('../controllers/auth.controller');
const usersCtrl   = require('../controllers/users.controller');
const dishesCtrl  = require('../controllers/dishes.controller');
const menusCtrl   = require('../controllers/menus.controller');
const qrScansCtrl = require('../controllers/qrScans.controller');
const pollsCtrl   = require('../controllers/polls.controller');
const ratingsCtrl = require('../controllers/ratings.controller');
const statsCtrl   = require('../controllers/stats.controller');

const router = express.Router();

// ─── Health ───────────────────────────────────────────────────────────────────

router.get('/health', (req, res) => {
  const dbState = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const mem     = process.memoryUsage();

  res.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    uptime:    Math.floor(process.uptime()),
    db:        dbState[mongoose.connection.readyState] || 'unknown',
    memory: {
      heapUsedMB: Math.round(mem.heapUsed  / 1024 / 1024),
      heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
      rssMB:       Math.round(mem.rss       / 1024 / 1024),
    },
  });
});

// ─── Auth ─────────────────────────────────────────────────────────────────────

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { status: 'error', message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authRouter = express.Router();
authRouter.post('/register',        requireAuth, requireRole(['admin']), authValidators.register, authCtrl.register);
authRouter.post('/login',           authLimiter, authValidators.login, authCtrl.login);
authRouter.post('/logout',          requireAuth, authCtrl.logout);
authRouter.post('/refresh',         authLimiter, authCtrl.refresh);
authRouter.post('/change-password', requireAuth, authValidators.changePassword, authCtrl.changePassword);
router.use('/api/auth', authRouter);

// ─── Users ────────────────────────────────────────────────────────────────────

const usersRouter = express.Router();
usersRouter.use(requireAuth);
usersRouter.get('/me',        usersCtrl.getCurrentUser);
usersRouter.patch('/me',      usersValidators.updateProfile, usersCtrl.updateCurrentUserProfile);
usersRouter.get('/',          requireRole(['admin', 'staff']), usersCtrl.listUsers);
usersRouter.get('/:id',       requireRole(['admin', 'staff']), usersCtrl.getUser);
usersRouter.patch('/:id',     requireRole(['admin', 'staff']), usersValidators.updateUser, usersCtrl.updateUser);
usersRouter.patch('/:id/active', requireRole(['admin', 'staff']), usersCtrl.updateUserActive);
usersRouter.delete('/:id',    requireRole(['admin']), usersCtrl.deleteUser);
router.use('/api/users', usersRouter);

// ─── Dishes ───────────────────────────────────────────────────────────────────

const dishesRouter = express.Router();
dishesRouter.use(optionalAuth);
dishesRouter.get('/',                                                                   dishesCtrl.listDishes);
dishesRouter.get('/:id',   requireAuth, requireRole(['admin', 'staff']),               dishesCtrl.getDish);
dishesRouter.post('/',     requireAuth, requireRole(['admin', 'staff']), dishesValidators.create, dishesCtrl.createDish);
dishesRouter.patch('/:id', requireAuth, requireRole(['admin', 'staff']), dishesValidators.update, dishesCtrl.updateDish);
dishesRouter.patch('/:id/active', requireAuth, requireRole(['admin', 'staff']),        dishesCtrl.updateDishActive);
dishesRouter.delete('/:id', requireAuth, requireRole(['admin']),                       dishesCtrl.deleteDish);
router.use('/api/dishes', dishesRouter);

// ─── Menus ────────────────────────────────────────────────────────────────────

const menusRouter = express.Router();
menusRouter.use(optionalAuth);
menusRouter.get('/',            menusCtrl.listMenus);
menusRouter.get('/today',       menusCtrl.listTodayMenus);
menusRouter.get('/upcoming',    menusCtrl.listUpcomingMenus);   // NEW
menusRouter.get('/by-date',     menusCtrl.getMenuForDate);
menusRouter.get('/:id',         menusCtrl.getMenu);
menusRouter.post('/',           requireAuth, requireRole(['admin', 'staff']), menusValidators.create, menusCtrl.createMenu);
menusRouter.patch('/:id',       requireAuth, requireRole(['admin', 'staff']), menusValidators.update, menusCtrl.updateMenu);
menusRouter.patch('/:id/finalized', requireAuth, requireRole(['admin', 'staff']),      menusCtrl.updateMenuFinalized);
menusRouter.delete('/:id',      requireAuth, requireRole(['admin']),                   menusCtrl.deleteMenu);
router.use('/api/menus', menusRouter);

// ─── QR Scans ─────────────────────────────────────────────────────────────────
// FIX: students can now scan for themselves; staff/admin see all scans.

const qrRouter = express.Router();
qrRouter.use(requireAuth);
qrRouter.get('/',              requireRole(['admin', 'staff']),   qrScansCtrl.listQrScans);
qrRouter.get('/mine',          requireRole(['student']),          qrScansCtrl.getMyScans);
qrRouter.get('/stats/slots',   requireRole(['admin', 'staff']),   qrScansCtrl.getSlotStats);
qrRouter.get('/stats/meals',   requireRole(['admin', 'staff']),   qrScansCtrl.getMealStats);
qrRouter.get('/:id',           requireRole(['admin', 'staff']),   qrScansCtrl.getQrScan);
qrRouter.post('/process',      requireRole(['admin', 'staff']),   qrScansCtrl.processQrScan);
qrRouter.post('/',             qrScansValidators.create,          qrScansCtrl.createQrScan);
qrRouter.patch('/:id',         requireRole(['admin', 'staff']),   qrScansCtrl.updateQrScan);
qrRouter.delete('/:id',        requireRole(['admin', 'staff']),   qrScansCtrl.deleteQrScan);
router.use('/api/qr-scans', qrRouter);

// ─── Polls ────────────────────────────────────────────────────────────────────

const pollsRouter = express.Router();
pollsRouter.use(requireAuth);
// /active must come before /:id so Express doesn't treat "active" as a Mongo ID
pollsRouter.get('/active',        requireRole(['student']),         pollsCtrl.getActivePolls);
pollsRouter.get('/',              requireRole(['admin', 'staff']),  pollsCtrl.listPolls);
pollsRouter.get('/:id',           pollsCtrl.getPoll);
pollsRouter.post('/',             requireRole(['admin', 'staff']),  pollsValidators.create,   pollsCtrl.createPoll);
pollsRouter.delete('/:id',        requireRole(['admin']),           pollsCtrl.deletePoll);
pollsRouter.post('/:id/vote',     requireRole(['student']),         pollsValidators.castVote, pollsCtrl.castVote);
router.use('/api/polls', pollsRouter);

// ─── Ratings ─────────────────────────────────────────────────────────────────

const ratingsRouter = express.Router();
ratingsRouter.use(requireAuth);
ratingsRouter.get('/stats',  requireRole(['admin', 'staff']),  ratingsCtrl.getRatingStats);
ratingsRouter.get('/me',     requireRole(['student']),         ratingsCtrl.getMyRatingForDish);
ratingsRouter.get('/mine',   requireRole(['student']),         ratingsCtrl.getMyRatings);
ratingsRouter.get('/',       requireRole(['admin', 'staff']),  ratingsCtrl.listRatings);
ratingsRouter.get('/:id',    requireRole(['admin', 'staff']),  ratingsCtrl.getRating);
ratingsRouter.post('/',      requireRole(['student']),         ratingsValidators.create, ratingsCtrl.createRating);
ratingsRouter.patch('/:id',  requireRole(['admin', 'staff']),  ratingsValidators.update, ratingsCtrl.updateRating);
ratingsRouter.delete('/:id', requireRole(['admin']),           ratingsCtrl.deleteRating);
router.use('/api/ratings', ratingsRouter);

// ─── Stats ────────────────────────────────────────────────────────────────────

const statsRouter = express.Router();
statsRouter.use(requireAuth, requireRole(['admin', 'staff']));
statsRouter.get('/', statsCtrl.getDashboardStats);
router.use('/api/stats', statsRouter);

// ─── 404 catch-all ───────────────────────────────────────────────────────────

router.use((req, res, next) => {
  // Only return JSON 404 for API and health routes — let the SPA fallback
  // in index.js handle all other paths (e.g. /login, /menus, /).
  if (!req.originalUrl.startsWith("/api") && req.originalUrl !== "/health") {
    return next();
  }
  res.status(404).json({
    status:  'error',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

module.exports = router;