const asyncHandler = require('../utils/asyncHandler');
const analyticsService = require('../services/analyticsService');

const getDashboard = asyncHandler(async (req, res) => {
  const analytics = await analyticsService.getDashboardAnalytics(req.user);
  res.status(200).json({
    success: true,
    ...analytics,
  });
});

module.exports = { getDashboard };
