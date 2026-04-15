const { stats } = require('../services');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardStats = asyncHandler(async (req, res) => {
  const data = await stats.getDashboard();
  res.json(data);
});

module.exports = { getDashboardStats };
