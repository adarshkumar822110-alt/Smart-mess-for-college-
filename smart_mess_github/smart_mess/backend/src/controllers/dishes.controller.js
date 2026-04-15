const { dishes } = require('../services');
const AppError   = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginationMeta } = require('../utils/pagination');

function toPublicDish(dish) {
  if (!dish) return null;
  return {
    id:                 dish._id,
    name:               dish.name,
    category:           dish.category,
    isVeg:              dish.isVeg,
    caloriesPerServing: dish.caloriesPerServing,
    description:        dish.description,
    allergens:          dish.allergens,
    isActive:           dish.isActive,
    createdAt:          dish.createdAt,
  };
}

const listDishes = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { category, isVeg, isActive, search } = req.query;
  const isAdminOrStaff = req.user && (req.user.role === 'admin' || req.user.role === 'staff');

  const filter = {};
  if (category) filter.category = category;
  if (typeof isVeg !== 'undefined') filter.isVeg = isVeg === 'true';
  if (typeof isActive !== 'undefined') {
    filter.isActive = isAdminOrStaff ? isActive === 'true' : true;
  } else if (!isAdminOrStaff) {
    filter.isActive = true;
  }
  if (search) filter.name = { $regex: search, $options: 'i' };

  const [docs, total] = await dishes.list(filter, { limit, skip });
  res.json({ data: docs.map(toPublicDish), meta: paginationMeta(total, page, limit) });
});

const getDish = asyncHandler(async (req, res) => {
  const dish = await dishes.findById(req.params.id);
  if (!dish) throw AppError.notFound('Dish not found');
  res.json(toPublicDish(dish));
});

const createDish = asyncHandler(async (req, res) => {
  const { name, category, isVeg, caloriesPerServing, isActive, description, allergens } = req.body;
  const dish = await dishes.create({ name, category, isVeg, caloriesPerServing, isActive, description, allergens });
  res.status(201).json(toPublicDish(dish));
});

const updateDish = asyncHandler(async (req, res) => {
  const { name, category, isVeg, caloriesPerServing, isActive, description, allergens } = req.body;
  const update = {};
  if (typeof name               !== 'undefined') update.name               = name;
  if (typeof category           !== 'undefined') update.category           = category;
  if (typeof isVeg              !== 'undefined') update.isVeg              = Boolean(isVeg);
  if (typeof caloriesPerServing !== 'undefined') update.caloriesPerServing = Number(caloriesPerServing);
  if (typeof isActive           !== 'undefined') update.isActive           = Boolean(isActive);
  if (typeof description        !== 'undefined') update.description        = description;
  if (typeof allergens          !== 'undefined') update.allergens          = allergens;

  if (!Object.keys(update).length) throw AppError.badRequest('No fields to update');

  const dish = await dishes.update(req.params.id, update);
  if (!dish) throw AppError.notFound('Dish not found');
  res.json(toPublicDish(dish));
});

const updateDishActive = asyncHandler(async (req, res) => {
  const dish = await dishes.setActive(req.params.id, Boolean(req.body.isActive));
  if (!dish) throw AppError.notFound('Dish not found');
  res.json(toPublicDish(dish));
});

const deleteDish = asyncHandler(async (req, res) => {
  const dish = await dishes.remove(req.params.id);
  if (!dish) throw AppError.notFound('Dish not found');
  res.status(204).end();
});

module.exports = { listDishes, getDish, createDish, updateDish, updateDishActive, deleteDish };
