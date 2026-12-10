const asyncHandler = require('../utils/asyncHandler');
const campaignService = require('../services/campaignService');

const previewAudience = asyncHandler(async (req, res) => {
  const companies = await campaignService.previewAudience(req.body);
  res.status(200).json({
    success: true,
    count: companies.length,
    companies,
  });
});

const listCampaigns = asyncHandler(async (req, res) => {
  const result = await campaignService.listCampaigns(req.query);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getCampaign = asyncHandler(async (req, res) => {
  const result = await campaignService.getCampaignById(req.params.id);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const createCampaign = asyncHandler(async (req, res) => {
  const result = await campaignService.createCampaign(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Campaign created successfully.',
    ...result,
  });
});

const updateCampaign = asyncHandler(async (req, res) => {
  const result = await campaignService.updateCampaign(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Campaign updated successfully.',
    ...result,
  });
});

const addAccounts = asyncHandler(async (req, res) => {
  const result = await campaignService.addCampaignAccounts(req.params.id, req.body.companyIds || []);
  res.status(200).json({
    success: true,
    message: 'Target accounts updated.',
    ...result,
  });
});

const removeAccount = asyncHandler(async (req, res) => {
  const result = await campaignService.removeCampaignAccount(req.params.id, req.params.companyId);
  res.status(200).json({
    success: true,
    message: 'Company removed from campaign.',
    ...result,
  });
});

const deleteCampaign = asyncHandler(async (req, res) => {
  const result = await campaignService.deleteCampaign(req.params.id);
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  previewAudience,
  listCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  addAccounts,
  removeAccount,
  deleteCampaign,
};
