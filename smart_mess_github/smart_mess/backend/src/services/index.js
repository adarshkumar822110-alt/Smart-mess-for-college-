const mongoose = require('mongoose');
const { User, Dish, Menu, QrScan, Rating, Poll, PollVote, computeClosesAt } = require('../models');

// ─── Users ────────────────────────────────────────────────────────────────────

const users = {
  create:          (data) => User.create(data),
  findById:        (id)   => User.findById(id).exec(),
  findByUsername:  (username) => User.findOne({ username }).exec(),

  list(filter = {}, { limit = 20, skip = 0, sort = { username: 1 } } = {}) {
    return Promise.all([
      User.find(filter).limit(limit).skip(skip).sort(sort).exec(),
      User.countDocuments(filter).exec(),
    ]);
  },

  update:       (id, data)     => User.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec(),
  setActive:    (id, isActive) => User.findByIdAndUpdate(id, { isActive }, { new: true }).exec(),
  remove:       (id)           => User.findByIdAndDelete(id).exec(),
  setLastLogin: (id)           => User.findByIdAndUpdate(id, { lastLoginAt: new Date() }).exec(),
};

// ─── Dishes ───────────────────────────────────────────────────────────────────

const dishes = {
  create:   (data) => Dish.create(data),
  findById: (id)   => Dish.findById(id).exec(),

  list(filter = {}, { limit = 20, skip = 0, sort = { name: 1 } } = {}) {
    return Promise.all([
      Dish.find(filter).limit(limit).skip(skip).sort(sort).exec(),
      Dish.countDocuments(filter).exec(),
    ]);
  },

  update:    (id, data)     => Dish.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec(),
  setActive: (id, isActive) => Dish.findByIdAndUpdate(id, { isActive }, { new: true }).exec(),
  remove:    (id)           => Dish.findByIdAndDelete(id).exec(),
};

// ─── Menus ────────────────────────────────────────────────────────────────────

const MEAL_ORDER = { breakfast: 0, lunch: 1, snacks: 2, dinner: 3 };

const menus = {
  create:   (data) => Menu.create(data),
  findById: (id)   => Menu.findById(id).populate('dishes.dishId').exec(),
  findByDateAndMealType: (date, mealType) =>
    Menu.findOne({ date, mealType }).populate('dishes.dishId').exec(),

  async list(filter = {}, { limit = 20, skip = 0, sort = { date: -1 } } = {}) {
    const docs = await Menu.find(filter).populate('dishes.dishId').limit(limit).skip(skip).sort(sort).exec();
    docs.sort((a, b) => {
      const dateDiff = new Date(b.date) - new Date(a.date);
      if (dateDiff !== 0) return dateDiff;
      return (MEAL_ORDER[a.mealType] ?? 99) - (MEAL_ORDER[b.mealType] ?? 99);
    });
    const total = await Menu.countDocuments(filter).exec();
    return [docs, total];
  },

  async listUpcoming(days = 7) {
    const today    = new Date(); today.setHours(0, 0, 0, 0);
    const future   = new Date(today); future.setDate(today.getDate() + days);
    const filter   = { date: { $gte: today, $lt: future }, finalized: true };
    const docs = await Menu.find(filter).populate('dishes.dishId').sort({ date: 1 }).exec();
    docs.sort((a, b) => {
      const dateDiff = new Date(a.date) - new Date(b.date);
      if (dateDiff !== 0) return dateDiff;
      return (MEAL_ORDER[a.mealType] ?? 99) - (MEAL_ORDER[b.mealType] ?? 99);
    });
    return [docs, docs.length];
  },

  update:       (id, data)      => Menu.findByIdAndUpdate(id, data, { new: true }).populate('dishes.dishId').exec(),
  setFinalized: (id, finalized) => Menu.findByIdAndUpdate(id, { finalized }, { new: true }).populate('dishes.dishId').exec(),
  remove:       (id)            => Menu.findByIdAndDelete(id).exec(),
};

// ─── QR Scans ─────────────────────────────────────────────────────────────────

const qrScans = {
  create:   (data) => QrScan.create(data),
  findById: (id)   => QrScan.findById(id).exec(),
  findLatestForStudentAndMeal: (studentId, date, mealType) =>
    QrScan.findOne({ studentId, date, mealType }).sort({ scanTime: -1 }).exec(),

  list(filter = {}, { limit = 20, skip = 0, sort = { date: 1, mealType: 1, scanTime: 1 } } = {}) {
    return Promise.all([
      QrScan.find(filter).limit(limit).skip(skip).sort(sort).exec(),
      QrScan.countDocuments(filter).exec(),
    ]);
  },

  aggregateBySlot: (filter) =>
    QrScan.aggregate([
      { $match: filter },
      { $group: { _id: '$slotIn', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).exec(),

  aggregateByMeal: (filter) =>
    QrScan.aggregate([
      { $match: filter },
      { $group: { _id: { date: '$date', mealType: '$mealType' }, count: { $sum: 1 } } },
      { $sort: { '_id.date': 1, '_id.mealType': 1 } },
    ]).exec(),

  update: (id, data) => QrScan.findByIdAndUpdate(id, data, { new: true }).exec(),
  remove: (id)       => QrScan.findByIdAndDelete(id).exec(),
};

// ─── Ratings ─────────────────────────────────────────────────────────────────

const ratings = {
  create:   (data)                                    => Rating.create(data),
  findById: (id)                                      => Rating.findById(id).exec(),
  findOne:  (studentId, date, mealType, dishId) =>
    Rating.findOne({ studentId, date, mealType, dishId }).exec(),

  // FIX: explicit duplicate check → clean 409 instead of index-violation 500.
  async createChecked(data) {
    const existing = await Rating.findOne({
      studentId: data.studentId,
      date:      data.date,
      mealType:  data.mealType,
      dishId:    data.dishId,
    }).exec();
    if (existing) return { rating: existing, isDuplicate: true };
    const rating = await Rating.create(data);
    return { rating, isDuplicate: false };
  },

  list(filter = {}, { limit = 20, skip = 0, sort = { date: -1 } } = {}) {
    return Promise.all([
      Rating.find(filter).limit(limit).skip(skip).sort(sort).exec(),
      Rating.countDocuments(filter).exec(),
    ]);
  },

  aggregateByDish: (filter) =>
    Rating.aggregate([
      { $match: filter },
      {
        $group: {
          _id:           { dishId: '$dishId' },
          averageRating: { $avg: '$rating' },
          count:         { $sum: 1 },
          positiveCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'positive'] }, 1, 0] } },
          neutralCount:  { $sum: { $cond: [{ $eq: ['$sentiment', 'neutral'] },  1, 0] } },
          negativeCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'negative'] }, 1, 0] } },
        },
      },
      { $sort: { averageRating: -1 } },
      {
        $lookup: {
          from:         'dishes',
          localField:   '_id.dishId',
          foreignField: '_id',
          as:           'dishInfo',
        },
      },
      { $unwind: { path: '$dishInfo', preserveNullAndEmptyArrays: true } },
    ]).exec(),

  update: (id, data) => Rating.findByIdAndUpdate(id, data, { new: true }).exec(),
  remove: (id)       => Rating.findByIdAndDelete(id).exec(),
};

// ─── Polls ────────────────────────────────────────────────────────────────────

const polls = {
  // Auto-compute closesAt from targetDate + mealType before saving
  create(data) {
    const closesAt = computeClosesAt(data.targetDate, data.mealType);
    return Poll.create({ ...data, closesAt });
  },

  findById: (id) => Poll.findById(id).populate('dishes').exec(),

  list(filter = {}, { limit = 20, skip = 0 } = {}) {
    return Promise.all([
      Poll.find(filter).populate('dishes').sort({ targetDate: 1, closesAt: 1 }).limit(limit).skip(skip).exec(),
      Poll.countDocuments(filter).exec(),
    ]);
  },

  // Only polls whose closesAt is still in the future
  listActive: () =>
    Poll.find({ closesAt: { $gt: new Date() } }).populate('dishes').sort({ closesAt: 1 }).exec(),

  remove: (id) => Poll.findByIdAndDelete(id).exec(),

  findVote:  (pollId, studentId) => PollVote.findOne({ pollId, studentId }).exec(),
  getMyVotes: (studentId, pollIds) => PollVote.find({ studentId, pollId: { $in: pollIds } }).exec(),

  castVote:   (data)                      => PollVote.create(data),
  updateVote: (pollId, studentId, dishId) =>
    PollVote.findOneAndUpdate({ pollId, studentId }, { dishId }, { new: true }).exec(),
  removeVotes: (pollId) => PollVote.deleteMany({ pollId }).exec(),

  getResults: (pollId) => {
    const oid = pollId instanceof mongoose.Types.ObjectId
      ? pollId
      : new mongoose.Types.ObjectId(String(pollId));
    return PollVote.aggregate([
      { $match: { pollId: oid } },
      { $group: { _id: '$dishId', count: { $sum: 1 } } },
      { $lookup: { from: 'dishes', localField: '_id', foreignField: '_id', as: 'dish' } },
      { $unwind: { path: '$dish', preserveNullAndEmptyArrays: true } },
      { $sort: { count: -1 } },
    ]).exec();
  },

  totalVotes: (pollId) => {
    const oid = pollId instanceof mongoose.Types.ObjectId
      ? pollId
      : new mongoose.Types.ObjectId(String(pollId));
    return PollVote.countDocuments({ pollId: oid }).exec();
  },

  // Batch results for multiple polls in one aggregation (used by listPolls)
  getResultsForPolls: (pollIds) => {
    const oids = pollIds.map(id =>
      id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(String(id))
    );
    return PollVote.aggregate([
      { $match: { pollId: { $in: oids } } },
      { $group: { _id: { pollId: '$pollId', dishId: '$dishId' }, count: { $sum: 1 } } },
      { $lookup: { from: 'dishes', localField: '_id.dishId', foreignField: '_id', as: 'dish' } },
      { $unwind: { path: '$dish', preserveNullAndEmptyArrays: true } },
      { $sort: { '_id.pollId': 1, count: -1 } },
    ]).exec();
  },
};

// ─── Stats ────────────────────────────────────────────────────────────────────

const stats = {
  async getDashboard() {
    const today    = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const weekAgo  = new Date(today); weekAgo.setDate(today.getDate() - 7);

    const [
      totalUsers,
      activeStudents,
      totalDishes,
      activeDishes,
      todayScans,
      weekScans,
      todayMenus,
      recentRatings,
      pendingMenus,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student', isActive: true }),
      Dish.countDocuments(),
      Dish.countDocuments({ isActive: true }),
      QrScan.countDocuments({ date: { $gte: today, $lt: tomorrow }, isDuplicate: false }),
      QrScan.countDocuments({ date: { $gte: weekAgo }, isDuplicate: false }),
      Menu.countDocuments({ date: { $gte: today, $lt: tomorrow }, finalized: true }),
      Rating.aggregate([
        { $match: { date: { $gte: weekAgo } } },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]),
      Menu.countDocuments({ finalized: false }),
    ]);

    return {
      users:   { total: totalUsers, activeStudents },
      dishes:  { total: totalDishes, active: activeDishes },
      today:   { mealScans: todayScans, menusFinalized: todayMenus },
      week:    {
        mealScans:     weekScans,
        averageRating: recentRatings[0] ? Math.round(recentRatings[0].avg * 100) / 100 : null,
        ratingsCount:  recentRatings[0]?.count ?? 0,
      },
      pendingMenus,
      generatedAt: new Date(),
    };
  },
};

module.exports = { users, dishes, menus, qrScans, ratings, polls, stats };