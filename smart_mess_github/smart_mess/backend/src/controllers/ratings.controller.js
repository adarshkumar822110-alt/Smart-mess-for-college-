const { ratings, dishes } = require('../services');
const AppError     = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginationMeta } = require('../utils/pagination');
const { todayIST, istDayBounds, parseISTDate } = require('../utils/dates');

function toPublicRating(rating, dishName = null) {
  if (!rating) return null;
  return {
    id:        rating._id,
    studentId: rating.studentId,
    date:      rating.date,
    mealType:  rating.mealType,
    dishId:    rating.dishId,
    dishName:  dishName,
    rating:    rating.rating,
    comment:   rating.comment,
    sentiment: rating.sentiment,
    createdAt: rating.createdAt,
    updatedAt: rating.updatedAt,
  };
}

const listRatings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { studentId, date, mealType, dishId, sentiment } = req.query;

  const filter = {};
  if (studentId) filter.studentId = studentId;
  if (date)      filter.date      = parseISTDate(date);
  if (mealType)  filter.mealType  = mealType;
  if (dishId)    filter.dishId    = dishId;
  if (sentiment) filter.sentiment = sentiment;

  const [docs, total] = await ratings.list(filter, { limit, skip });

  // Batch-fetch dish names to avoid N+1
  const dishIds = [...new Set(docs.map(r => r.dishId?.toString()).filter(Boolean))];
  const dishMap = {};
  await Promise.all(dishIds.map(async id => {
    try { const d = await dishes.findById(id); if (d) dishMap[id] = d.name; } catch {}
  }));

  res.json({ data: docs.map(r => toPublicRating(r, dishMap[r.dishId?.toString()] || null)), meta: paginationMeta(total, page, limit) });
});

const getRating = asyncHandler(async (req, res) => {
  const rating = await ratings.findById(req.params.id);
  if (!rating) throw AppError.notFound('Rating not found');
  res.json(toPublicRating(rating));
});

const createRating = asyncHandler(async (req, res) => {
  const studentId = req.user.id;
  const { date, mealType, dishId, rating: score, comment, sentiment } = req.body;

  const parsedDate = parseISTDate(date);
  const { start: today, end: todayEnd } = istDayBounds(todayIST());
  if (parsedDate < today || parsedDate > todayEnd) {
    throw AppError.badRequest('Ratings can only be submitted for today');
  }

  // FIX: explicit duplicate check → clean 409 instead of index-violation 500
  const { rating: created, isDuplicate } = await ratings.createChecked({
    studentId,
    date:    parsedDate,
    mealType,
    dishId,
    rating:  Number(score),
    comment,
    sentiment,
  });

  if (isDuplicate) throw AppError.conflict('You have already rated this dish for this meal today');

  res.status(201).json(toPublicRating(created));
});

const updateRating = asyncHandler(async (req, res) => {
  const { rating: score, comment, sentiment } = req.body;
  const update = {};
  if (typeof score     !== 'undefined') update.rating    = Number(score);
  if (typeof comment   !== 'undefined') update.comment   = comment;
  if (typeof sentiment !== 'undefined') update.sentiment = sentiment;

  if (!Object.keys(update).length) throw AppError.badRequest('No fields to update');

  const updated = await ratings.update(req.params.id, update);
  if (!updated) throw AppError.notFound('Rating not found');
  res.json(toPublicRating(updated));
});

const deleteRating = asyncHandler(async (req, res) => {
  const rating = await ratings.remove(req.params.id);
  if (!rating) throw AppError.notFound('Rating not found');
  res.status(204).end();
});

const getRatingStats = asyncHandler(async (req, res) => {
  const { startDate, endDate, mealType, dishId, sentiment } = req.query;
  const filter = {};
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = parseISTDate(startDate);
    if (endDate)   filter.date.$lte = istDayBounds(endDate).end;
  }
  if (mealType)  filter.mealType  = mealType;
  if (dishId)    filter.dishId    = dishId;
  if (sentiment) filter.sentiment = sentiment;

  const statsData = await ratings.aggregateByDish(filter);
  res.json(statsData.map((s) => ({
    dishId:        s._id.dishId,
    dishName:      s.dishInfo?.name || null,
    averageRating: Math.round(s.averageRating * 100) / 100,
    count:         s.count,
    sentiment: {
      positive: s.positiveCount,
      neutral:  s.neutralCount,
      negative: s.negativeCount,
    },
  })));
});

const getMyRatingForDish = asyncHandler(async (req, res) => {
  const { date, mealType, dishId } = req.query;
  if (!date || !mealType || !dishId) {
    throw AppError.badRequest('date, mealType and dishId are required');
  }

  const rating = await ratings.findOne(req.user.id, parseISTDate(date), mealType, dishId);
  if (!rating) throw AppError.notFound('Rating not found');
  res.json(toPublicRating(rating));
});

const getMyRatings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { studentId: req.user.id };
  const [docs, total] = await ratings.list(filter, { limit, skip });

  const dishIds = [...new Set(docs.map(r => r.dishId?.toString()).filter(Boolean))];
  const dishMap = {};
  await Promise.all(dishIds.map(async id => {
    try { const d = await dishes.findById(id); if (d) dishMap[id] = d.name; } catch {}
  }));

  res.json({ data: docs.map(r => toPublicRating(r, dishMap[r.dishId?.toString()] || null)), meta: paginationMeta(total, page, limit) });
});

module.exports = {
  listRatings, getRating, createRating, updateRating, deleteRating,
  getRatingStats, getMyRatingForDish, getMyRatings,
};