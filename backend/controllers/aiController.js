const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/aiService');

const getAccountSummary = asyncHandler(async (req, res) => {
  const result = await aiService.generateAccountSummary(req.params.companyId, req.user);
  res.status(200).json({ success: true, ...result });
});

const salesAssistant = asyncHandler(async (req, res) => {
  const result = await aiService.runSalesAssistant(req.body.question, req.user);
  res.status(200).json({ success: true, ...result });
});

const naturalSearch = asyncHandler(async (req, res) => {
  const result = await aiService.naturalLanguageSearch(req.body.query, req.user);
  res.status(200).json({ success: true, ...result });
});

const generateCampaignCopy = asyncHandler(async (req, res) => {
  const result = await aiService.generateCampaignCopy(req.body);
  res.status(200).json({ success: true, ...result });
});

module.exports = {
  getAccountSummary,
  salesAssistant,
  naturalSearch,
  generateCampaignCopy,
};
