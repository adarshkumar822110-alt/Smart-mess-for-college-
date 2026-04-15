const { polls }           = require('../services');
const { computeClosesAt } = require('../models');
const AppError            = require('../utils/AppError');
const asyncHandler        = require('../utils/asyncHandler');
const { parseISTDate }    = require('../utils/dates');
const { parsePagination, paginationMeta } = require('../utils/pagination');

// ─── Serialisers ─────────────────────────────────────────────────────────────

function toPublicDish(d) {
  if (!d || !d._id) return null;
  return { id: d._id, name: d.name, category: d.category, isVeg: d.isVeg };
}

function toPublicPoll(poll, extra = {}) {
  if (!poll) return null;
  return {
    id:         poll._id,
    title:      poll.title,
    targetDate: poll.targetDate,
    mealType:   poll.mealType,
    dishes:     (poll.dishes || []).map(toPublicDish).filter(Boolean),
    closesAt:   poll.closesAt,
    isOpen:     poll.closesAt > new Date(),
    createdBy:  poll.createdBy,
    createdAt:  poll.createdAt,
    ...extra,
  };
}

function formatResults(rawResults) {
  return rawResults.map(r => ({
    dishId: r._id.dishId ?? r._id,
    name:   r.dish?.name  || 'Unknown dish',
    isVeg:  r.dish?.isVeg,
    count:  r.count,
  }));
}

// ─── Admin / staff ────────────────────────────────────────────────────────────

/**
 * GET /api/polls
 * Returns all polls with vote counts. Admin/staff only.
 */
const listPolls = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { targetDate, mealType, open } = req.query;

  const filter = {};
  if (targetDate)       filter.targetDate = parseISTDate(targetDate);
  if (mealType)         filter.mealType   = mealType;
  if (open === 'true')  filter.closesAt   = { $gt: new Date() };
  if (open === 'false') filter.closesAt   = { $lte: new Date() };

  const [docs, total] = await polls.list(filter, { limit, skip });
  const pollIds = docs.map(p => p._id);

  const [allResults] = await Promise.all([
    pollIds.length ? polls.getResultsForPolls(pollIds) : Promise.resolve([]),
  ]);

  // Index results by pollId
  const resultsByPoll = {};
  allResults.forEach(r => {
    const key = r._id.pollId.toString();
    if (!resultsByPoll[key]) resultsByPoll[key] = [];
    resultsByPoll[key].push(r);
  });

  const data = docs.map(poll => {
    const pid        = poll._id.toString();
    const pollResults = resultsByPoll[pid] || [];
    const totalVotes  = pollResults.reduce((s, r) => s + r.count, 0);
    return {
      ...toPublicPoll(poll),
      results:    formatResults(pollResults),
      totalVotes,
    };
  });

  res.json({ data, meta: paginationMeta(total, page, limit) });
});

/**
 * GET /api/polls/:id
 * Single poll with full results breakdown and own vote.
 */
const getPoll = asyncHandler(async (req, res) => {
  const poll = await polls.findById(req.params.id);
  if (!poll) throw AppError.notFound('Poll not found');

  const [rawResults, myVoteDoc] = await Promise.all([
    polls.getResults(poll._id),
    req.user?.role === 'student' ? polls.findVote(req.params.id, req.user.id) : null,
  ]);

  const totalVotes = rawResults.reduce((s, r) => s + r.count, 0);
  const results    = rawResults.map(r => ({
    dishId:     r._id.dishId ?? r._id,
    name:       r.dish?.name  || 'Unknown',
    isVeg:      r.dish?.isVeg,
    count:      r.count,
    percentage: totalVotes ? Math.round((r.count / totalVotes) * 100) : 0,
  }));

  res.json(toPublicPoll(poll, {
    myVote:     myVoteDoc?.dishId ?? null,
    results,
    totalVotes,
  }));
});

/**
 * POST /api/polls
 * Create a poll. closesAt is auto-derived:
 *   breakfast→00:00 | lunch→08:00 | snacks→12:00 | dinner→16:00  (all on targetDate)
 */
const createPoll = asyncHandler(async (req, res) => {
  const { title, targetDate, mealType, dishes: dishIds } = req.body;

  const poll = await polls.create({
    title,
    targetDate: parseISTDate(targetDate),
    mealType,
    dishes:    dishIds || [],
    createdBy: req.user.id,
  });

  const populated = await polls.findById(poll._id);
  res.status(201).json(toPublicPoll(populated));
});

/**
 * DELETE /api/polls/:id
 * Delete poll and all its votes. Admin only.
 */
const deletePoll = asyncHandler(async (req, res) => {
  const poll = await polls.remove(req.params.id);
  if (!poll) throw AppError.notFound('Poll not found');
  await polls.removeVotes(req.params.id);
  res.status(204).end();
});

// ─── Student endpoints ────────────────────────────────────────────────────────

/**
 * GET /api/polls/active
 * Returns currently open polls for the logged-in student.
 * Includes their vote (if any) and live results only after voting.
 */
const getActivePolls = asyncHandler(async (req, res) => {
  const studentId  = req.user.id;
  const activeDocs = await polls.listActive();

  if (activeDocs.length === 0) return res.json({ data: [] });

  const pollIds  = activeDocs.map(p => p._id);
  const myVotes  = await polls.getMyVotes(studentId, pollIds);
  const myVoteMap = Object.fromEntries(myVotes.map(v => [String(v.pollId), String(v.dishId)]));

  const data = await Promise.all(activeDocs.map(async (poll) => {
    const myVote     = myVoteMap[String(poll._id)] ?? null;
    const rawResults = myVote ? await polls.getResults(poll._id) : null;
    return toPublicPoll(poll, {
      myVote,
      results: rawResults ? formatResults(rawResults) : null,
    });
  }));

  res.json({ data });
});

/**
 * POST /api/polls/:id/vote
 * Cast or update a student's vote. Returns live results.
 */
const castVote = asyncHandler(async (req, res) => {
  const poll = await polls.findById(req.params.id);
  if (!poll)                      throw AppError.notFound('Poll not found');
  if (poll.closesAt <= new Date()) throw AppError.badRequest('This poll has closed');

  const { dishId } = req.body;
  const dishBelongs = poll.dishes.some(d => String(d._id) === String(dishId));
  if (!dishBelongs) throw AppError.badRequest('Dish does not belong to this poll');

  const existing = await polls.findVote(req.params.id, req.user.id);
  if (existing) {
    await polls.updateVote(req.params.id, req.user.id, dishId);
  } else {
    await polls.castVote({ pollId: req.params.id, studentId: req.user.id, dishId });
  }

  const rawResults = await polls.getResults(req.params.id);
  const totalVotes = rawResults.reduce((s, r) => s + r.count, 0);
  const results    = rawResults.map(r => ({
    dishId:     r._id.dishId ?? r._id,
    name:       r.dish?.name || 'Unknown',
    isVeg:      r.dish?.isVeg,
    count:      r.count,
    percentage: totalVotes ? Math.round((r.count / totalVotes) * 100) : 0,
  }));

  res.json({ myVote: dishId, results, totalVotes });
});

module.exports = {
  listPolls,
  getPoll,
  createPoll,
  deletePoll,
  getActivePolls,
  castVote,
};