const mongoose = require('mongoose');

const { Schema } = mongoose;

// ─── User ────────────────────────────────────────────────────────────────────

const userSchema = new Schema(
  {
    username:     { type: String, required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 50 },
    passwordHash: { type: String, required: true },
    role:         { type: String, enum: ['student', 'admin', 'staff'], required: true, default: 'student' },
    name:         { type: String, trim: true, maxlength: 100 },
    email:        { type: String, trim: true, lowercase: true, maxlength: 200 },
    isActive:     { type: Boolean, default: true },
    lastLoginAt:  { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });
userSchema.index({ email: 1 }, { unique: true, sparse: true }); // sparse = allows multiple null emails
userSchema.index({ isActive: 1 });

// ─── Dish ────────────────────────────────────────────────────────────────────

const dishSchema = new Schema(
  {
    name:               { type: String, required: true, trim: true, maxlength: 100 },
    category:           { type: String, enum: ['breakfast', 'main', 'side', 'snack', 'dessert', 'drink'], required: true },
    isVeg:              { type: Boolean, required: true },
    caloriesPerServing: { type: Number, required: true, min: 1 },
    isActive:           { type: Boolean, default: true },
    description:        { type: String, maxlength: 500 },
    allergens:          [{ type: String, maxlength: 50 }],
  },
  { timestamps: true }
);

dishSchema.index({ name: 1 });
dishSchema.index({ category: 1, isActive: 1 });
dishSchema.index({ isVeg: 1, isActive: 1 });

// ─── Menu ────────────────────────────────────────────────────────────────────

const menuDishSchema = new Schema(
  { dishId: { type: Schema.Types.ObjectId, ref: 'Dish', required: true } },
  { _id: false }
);

const menuSchema = new Schema(
  {
    date:      { type: Date, required: true },
    mealType:  { type: String, enum: ['breakfast', 'lunch', 'snacks', 'dinner'], required: true },
    dishes:    { type: [menuDishSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    finalized: { type: Boolean, default: false },
    notes:     { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

menuSchema.index({ date: 1, mealType: 1 }, { unique: true });
menuSchema.index({ date: 1, finalized: 1 });

// ─── QR Scan ─────────────────────────────────────────────────────────────────

const qrScanSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date:      { type: Date, required: true },
    mealType:  { type: String, enum: ['breakfast', 'lunch', 'snacks', 'dinner'], required: true },
    scanTime:  { type: Date, required: true },
    slotIn:    { type: Number, min: 1, max: 6, required: true },
    isDuplicate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

qrScanSchema.index({ studentId: 1, date: 1, mealType: 1 });
qrScanSchema.index({ date: 1, mealType: 1 });
qrScanSchema.index({ date: 1, isDuplicate: 1 });

// ─── Rating ──────────────────────────────────────────────────────────────────

const ratingSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date:      { type: Date, required: true },
    mealType:  { type: String, enum: ['breakfast', 'lunch', 'snacks', 'dinner'], required: true },
    dishId:    { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
    rating:    { type: Number, min: 1, max: 5, required: true },
    comment:   { type: String, maxlength: 1000 },
    sentiment: { type: String, enum: ['positive', 'neutral', 'negative'] },
  },
  { timestamps: true }
);

ratingSchema.index({ studentId: 1, date: 1, mealType: 1, dishId: 1 }, { unique: true });
ratingSchema.index({ dishId: 1, date: 1 });
ratingSchema.index({ mealType: 1, date: 1 });

// ─── Poll ─────────────────────────────────────────────────────────────────────

const POLL_CLOSE_HOURS = { breakfast: 0, lunch: 8, snacks: 12, dinner: 16 };

function computeClosesAt(targetDate, mealType) {
  // targetDate may be a Date object or a YYYY-MM-DD string.
  // Always anchor to IST so closesAt is e.g. 08:00 IST, not 08:00 UTC.
  const { parseISTDate: _parseISTDate, addDaysToIST: _addDaysToIST } = require('../utils/dates');
  const TZ = 'Asia/Kolkata';
  const dateStr = targetDate instanceof Date
    ? targetDate.toLocaleDateString('en-CA', { timeZone: TZ })
    : String(targetDate).slice(0, 10);

  const hour = POLL_CLOSE_HOURS[mealType] ?? 0;
  // "breakfast" closes at 00:00 IST on targetDate itself
  // others close at their hour on targetDate
  const h = String(hour).padStart(2, '0');
  return new Date(`${dateStr}T${h}:00:00+05:30`);
}

const pollSchema = new Schema(
  {
    title:      { type: String, required: true, trim: true, maxlength: 200 },
    targetDate: { type: Date, required: true },
    mealType:   { type: String, enum: ['breakfast', 'lunch', 'snacks', 'dinner'], required: true },
    dishes:     [{ type: Schema.Types.ObjectId, ref: 'Dish', required: true }],
    closesAt:   { type: Date, required: true },
    createdBy:  { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

pollSchema.index({ targetDate: 1, mealType: 1 });
pollSchema.index({ closesAt: 1 });

// ─── PollVote ─────────────────────────────────────────────────────────────────

const pollVoteSchema = new Schema(
  {
    pollId:    { type: Schema.Types.ObjectId, ref: 'Poll', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dishId:    { type: Schema.Types.ObjectId, ref: 'Dish', required: true },
  },
  { timestamps: true }
);

pollVoteSchema.index({ pollId: 1, studentId: 1 }, { unique: true });
pollVoteSchema.index({ pollId: 1, dishId: 1 });

// ─── Exports ─────────────────────────────────────────────────────────────────

const User     = mongoose.model('User',     userSchema);
const Dish     = mongoose.model('Dish',     dishSchema);
const Menu     = mongoose.model('Menu',     menuSchema);
const QrScan   = mongoose.model('QrScan',   qrScanSchema);
const Rating   = mongoose.model('Rating',   ratingSchema);
const Poll     = mongoose.model('Poll',     pollSchema);
const PollVote = mongoose.model('PollVote', pollVoteSchema);

module.exports = { User, Dish, Menu, QrScan, Rating, Poll, PollVote, computeClosesAt };