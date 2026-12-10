const path = require('path');
const asyncHandler = require('../utils/asyncHandler');
const activityService = require('../services/activityService');

const getDemoCompanies = asyncHandler(async (_req, res) => {
  const companies = await activityService.getDemoCompanies();
  res.status(200).json({
    success: true,
    companies,
  });
});

const listActivities = asyncHandler(async (req, res) => {
  const result = await activityService.listActivities(req.query, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const recordActivity = asyncHandler(async (req, res) => {
  const result = await activityService.recordActivity(req.body);
  res.status(result.duplicateSkipped ? 200 : 201).json({
    success: true,
    message: result.duplicateSkipped
      ? 'Duplicate session event ignored.'
      : 'Visitor activity recorded.',
    ...result,
  });
});

const downloadBrochure = asyncHandler(async (_req, res) => {
  const brochurePath = path.join(__dirname, '..', 'assets', 'AureliaERP-Product-Brochure.txt');
  res.download(brochurePath, 'AureliaERP-Jewellery-Suite-Brochure.txt');
});

module.exports = {
  getDemoCompanies,
  listActivities,
  recordActivity,
  downloadBrochure,
};
