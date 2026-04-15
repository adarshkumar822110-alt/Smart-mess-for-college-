const { menus } = require('../services');
const AppError   = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginationMeta } = require('../utils/pagination');

function toPublicDishEntry(entry) {
  const dish = entry && entry.dishId;
  if (!dish || !dish._id) return { dishId: entry ? entry.dishId : null };
  return {
    dishId:             dish._id,
    name:               dish.name,
    category:           dish.category,
    isVeg:              dish.isVeg,
    caloriesPerServing: dish.caloriesPerServing,
    isActive:           dish.isActive,
  };
}

function toPublicMenu(menu) {
  if (!menu) return null;
  return {
    id:        menu._id,
    date:      menu.date,
    mealType:  menu.mealType,
    dishes:    (menu.dishes || []).map(toPublicDishEntry),
    createdBy: menu.createdBy,
    finalized: menu.finalized,
    notes:     menu.notes,
    createdAt: menu.createdAt,
    updatedAt: menu.updatedAt,
  };
}

const listMenus = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { date, startDate, endDate, mealType, finalized } = req.query;
  const isAdminOrStaff = req.user && (req.user.role === 'admin' || req.user.role === 'staff');

  const filter = {};
  if (date) {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end   = new Date(date); end.setHours(23, 59, 59, 999);
    filter.date = { $gte: start, $lte: end };
  } else if (startDate || endDate) {
    filter.date = {};
    if (startDate) { const s = new Date(startDate); s.setHours(0, 0, 0, 0);   filter.date.$gte = s; }
    if (endDate)   { const e = new Date(endDate);   e.setHours(23, 59, 59, 999); filter.date.$lte = e; }
  } else if (!isAdminOrStaff) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    filter.date = { $gte: today };
  }
  if (mealType) filter.mealType = mealType;
  if (typeof finalized !== 'undefined') {
    filter.finalized = isAdminOrStaff ? finalized === 'true' : true;
  } else if (!isAdminOrStaff) {
    filter.finalized = true;
  }

  const [docs, total] = await menus.list(filter, { limit, skip });
  res.json({ data: docs.map(toPublicMenu), meta: paginationMeta(total, page, limit) });
});

const listTodayMenus = asyncHandler(async (req, res) => {
  const { mealType } = req.query;
  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

  const filter = { date: { $gte: today, $lt: tomorrow }, finalized: true };
  if (mealType) filter.mealType = mealType;

  const [docs] = await menus.list(filter, { sort: { mealType: 1 } });
  res.json({ data: docs.map(toPublicMenu) });
});

const listUpcomingMenus = asyncHandler(async (req, res) => {
  const days = Math.min(30, Math.max(1, Number(req.query.days) || 7));
  const [docs, total] = await menus.listUpcoming(days);
  res.json({ data: docs.map(toPublicMenu), meta: { total, days } });
});

const getMenu = asyncHandler(async (req, res) => {
  const menu = await menus.findById(req.params.id);
  const isAdminOrStaff = req.user && (req.user.role === 'admin' || req.user.role === 'staff');
  if (!menu || (!isAdminOrStaff && !menu.finalized)) throw AppError.notFound('Menu not found');
  res.json(toPublicMenu(menu));
});

const getMenuForDate = asyncHandler(async (req, res) => {
  const { date, mealType } = req.query;
  const menu = await menus.findByDateAndMealType(new Date(date), mealType);
  const isAdminOrStaff = req.user && (req.user.role === 'admin' || req.user.role === 'staff');
  if (!menu || (!isAdminOrStaff && !menu.finalized)) throw AppError.notFound('Menu not found');
  res.json(toPublicMenu(menu));
});

const createMenu = asyncHandler(async (req, res) => {
  const { date, mealType, dishes: dishList, finalized, notes } = req.body;
  const menu = await menus.create({
    date:      new Date(date),
    mealType,
    dishes:    Array.isArray(dishList) ? dishList : [],
    createdBy: req.user.id,
    finalized: Boolean(finalized),
    notes,
  });
  res.status(201).json(toPublicMenu(menu));
});

const updateMenu = asyncHandler(async (req, res) => {
  const { date, mealType, dishes: dishList, finalized, notes } = req.body;
  const update = {};
  if (typeof date      !== 'undefined') update.date      = new Date(date);
  if (typeof mealType  !== 'undefined') update.mealType  = mealType;
  if (typeof dishList  !== 'undefined') update.dishes    = Array.isArray(dishList) ? dishList : [];
  if (typeof finalized !== 'undefined') update.finalized = Boolean(finalized);
  if (typeof notes     !== 'undefined') update.notes     = notes;

  if (!Object.keys(update).length) throw AppError.badRequest('No fields to update');

  const menu = await menus.update(req.params.id, update);
  if (!menu) throw AppError.notFound('Menu not found');
  res.json(toPublicMenu(menu));
});

const updateMenuFinalized = asyncHandler(async (req, res) => {
  const menu = await menus.setFinalized(req.params.id, Boolean(req.body.finalized));
  if (!menu) throw AppError.notFound('Menu not found');
  res.json(toPublicMenu(menu));
});

const deleteMenu = asyncHandler(async (req, res) => {
  const menu = await menus.remove(req.params.id);
  if (!menu) throw AppError.notFound('Menu not found');
  res.status(204).end();
});

module.exports = {
  listMenus, listTodayMenus, listUpcomingMenus,
  getMenu, getMenuForDate,
  createMenu, updateMenu, updateMenuFinalized, deleteMenu,
};
