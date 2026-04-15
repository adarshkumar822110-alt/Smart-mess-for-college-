const { qrScans } = require('../services');
const AppError    = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginationMeta } = require('../utils/pagination');
const { istDayBounds: parseISTDay, parseISTDate, getISTHourMinute } = require('../utils/dates');

// Meal window start hours in IST — each meal gets 6 × 30-min slots from this hour
const MEAL_START_HOURS = { breakfast: 7, lunch: 12, snacks: 16, dinner: 19 };

function getSlotFromScanTime(scanTime, mealType) {
  const mealStartHour = MEAL_START_HOURS[mealType] ?? 8;
  // Use IST hour/minute — server runs UTC so getHours() would be wrong
  const { hour, minute } = getISTHourMinute(scanTime);
  const minutesSinceMealStart = (hour - mealStartHour) * 60 + minute;
  return Math.max(1, Math.min(6, Math.floor(minutesSinceMealStart / 30) + 1));
}

function toPublicScan(scan) {
  if (!scan) return null;
  return {
    id:          scan._id,
    studentId:   scan.studentId,
    date:        scan.date,
    mealType:    scan.mealType,
    scanTime:    scan.scanTime,
    slotIn:      scan.slotIn,
    isDuplicate: scan.isDuplicate,
    createdAt:   scan.createdAt,
  };
}

const listQrScans = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { studentId, date, mealType, slotIn, isDuplicate } = req.query;

  const filter = {};
  if (studentId)                           filter.studentId   = studentId;
  if (date) {
    const { start, end } = parseISTDay(date);
    filter.date = { $gte: start, $lte: end };
  }
  if (mealType)                            filter.mealType    = mealType;
  if (typeof slotIn !== 'undefined')       filter.slotIn      = Number(slotIn);
  if (typeof isDuplicate !== 'undefined')  filter.isDuplicate = isDuplicate === 'true';

  const [docs, total] = await qrScans.list(filter, { limit, skip });
  res.json({ data: docs.map(toPublicScan), meta: paginationMeta(total, page, limit) });
});

const getQrScan = asyncHandler(async (req, res) => {
  const scan = await qrScans.findById(req.params.id);
  if (!scan) throw AppError.notFound('QR scan not found');
  res.json(toPublicScan(scan));
});

const createQrScan = asyncHandler(async (req, res) => {
  const isAdminOrStaff = req.user.role === 'admin' || req.user.role === 'staff';
  const studentId = isAdminOrStaff && req.body.studentId
    ? req.body.studentId
    : req.user.id;

  const { date, mealType, scanTime } = req.body;

  const parsedDate     = parseISTDate(date);
  const parsedScanTime = scanTime ? new Date(scanTime) : new Date();
  const slotIn         = getSlotFromScanTime(parsedScanTime, mealType);
  const latestScan     = await qrScans.findLatestForStudentAndMeal(studentId, parsedDate, mealType);

  // Don't store duplicates — just return the existing scan with a flag
  if (latestScan) {
    return res.status(200).json({
      ...toPublicScan(latestScan),
      isDuplicate: true,
      message: `Already checked in for ${mealType}`,
    });
  }

  const scan = await qrScans.create({
    studentId,
    date: parsedDate,
    mealType,
    scanTime:    parsedScanTime,
    slotIn,
    isDuplicate: false,
  });
  res.status(201).json(toPublicScan(scan));
});

const updateQrScan = asyncHandler(async (req, res) => {
  const { date, mealType, scanTime, isDuplicate } = req.body;
  const update = {};
  if (typeof date        !== 'undefined') update.date        = parseISTDate(date);
  if (typeof mealType    !== 'undefined') update.mealType    = mealType;
  if (typeof scanTime    !== 'undefined') update.scanTime    = new Date(scanTime);
  if (typeof isDuplicate !== 'undefined') update.isDuplicate = Boolean(isDuplicate);

  if (!Object.keys(update).length) throw AppError.badRequest('No fields to update');

  if (update.scanTime || update.mealType) {
    const existing = await qrScans.findById(req.params.id);
    if (!existing) throw AppError.notFound('QR scan not found');
    update.slotIn = getSlotFromScanTime(
      update.scanTime || existing.scanTime,
      update.mealType || existing.mealType
    );
  }

  const scan = await qrScans.update(req.params.id, update);
  if (!scan) throw AppError.notFound('QR scan not found');
  res.json(toPublicScan(scan));
});

const deleteQrScan = asyncHandler(async (req, res) => {
  const scan = await qrScans.remove(req.params.id);
  if (!scan) throw AppError.notFound('QR scan not found');
  res.status(204).end();
});

const getSlotStats = asyncHandler(async (req, res) => {
  const { date, mealType } = req.query;
  const { start, end } = parseISTDay(date);
  const filter = { date: { $gte: start, $lte: end }, isDuplicate: false };
  if (mealType) filter.mealType = mealType;
  const statsData = await qrScans.aggregateBySlot(filter);
  res.json(statsData.map((s) => ({ date: start, mealType: mealType || 'all', slotIn: s._id, count: s.count })));
});

const getMealStats = asyncHandler(async (req, res) => {
  const { date, mealType } = req.query;
  const { start, end } = parseISTDay(date);
  const filter = { date: { $gte: start, $lte: end }, isDuplicate: false };
  if (mealType) filter.mealType = mealType;
  const statsData = await qrScans.aggregateByMeal(filter);
  res.json(statsData.map((s) => ({ date: s._id.date, mealType: s._id.mealType, count: s.count })));
});

const processQrScan = asyncHandler(async (req, res) => {
  const { studentId, mealType, date, scanTime } = req.body;
  if (!studentId) throw AppError.badRequest('studentId is required');
  if (!mealType)  throw AppError.badRequest('mealType is required');

  const { users } = require('../services');
  const student = await users.findById(studentId);
  if (!student)                    throw AppError.notFound('Student not found');
  if (student.role !== 'student')  throw AppError.badRequest('QR code does not belong to a student');
  if (!student.isActive)           throw AppError.badRequest('Student account is inactive');

  const parsedScanTime = scanTime ? new Date(scanTime) : new Date();
  const istDateStr = parsedScanTime.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const istDate    = parseISTDate(istDateStr);
  const slotIn     = getSlotFromScanTime(parsedScanTime, mealType);
  const latestScan = await qrScans.findLatestForStudentAndMeal(studentId, istDate, mealType);

  // Don't store duplicates — just return the existing scan with a flag
  if (latestScan) {
    return res.status(200).json({
      scan:        toPublicScan(latestScan),
      student:     { id: student._id, name: student.name, username: student.username, email: student.email },
      isDuplicate: true,
      message:     `Already scanned for ${mealType} today`,
    });
  }

  const scan = await qrScans.create({
    studentId,
    date:        istDate,
    mealType,
    scanTime:    parsedScanTime,
    slotIn,
    isDuplicate: false,
  });

  res.status(201).json({
    scan:        toPublicScan(scan),
    student:     { id: student._id, name: student.name, username: student.username, email: student.email },
    isDuplicate: false,
    message:     `Checked in for ${mealType}`,
  });
});

const getMyScans = asyncHandler(async (req, res) => {
  const { date } = req.query;
  const filter = { studentId: req.user.id };
  if (date) {
    const { start, end } = parseISTDay(date);
    filter.date = { $gte: start, $lte: end };
  }
  const [docs] = await qrScans.list(filter, { limit: 50, skip: 0 });
  res.json({ data: docs.map(toPublicScan) });
});

module.exports = {
  listQrScans, getQrScan, createQrScan, updateQrScan, deleteQrScan,
  getSlotStats, getMealStats, processQrScan, getMyScans,
};