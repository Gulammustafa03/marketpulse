const asyncHandler = require('../utils/asyncHandler');
const companyService = require('../services/companyService');
const intentScoringService = require('../services/intentScoringService');

const listCompanies = asyncHandler(async (req, res) => {
  const result = await companyService.listCompanies(req.query, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getCompany = asyncHandler(async (req, res) => {
  const result = await companyService.getCompanyById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const createCompany = asyncHandler(async (req, res) => {
  const company = await companyService.createCompany(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Company created successfully.',
    company,
  });
});

const updateCompany = asyncHandler(async (req, res) => {
  const company = await companyService.updateCompany(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Company updated successfully.',
    company,
  });
});

const archiveCompany = asyncHandler(async (req, res) => {
  const company = await companyService.setArchiveState(req.params.id, true);
  res.status(200).json({
    success: true,
    message: 'Company archived.',
    company,
  });
});

const restoreCompany = asyncHandler(async (req, res) => {
  const company = await companyService.setArchiveState(req.params.id, false);
  res.status(200).json({
    success: true,
    message: 'Company restored from archive.',
    company,
  });
});

const deleteCompany = asyncHandler(async (req, res) => {
  const result = await companyService.deleteCompany(req.params.id);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const recalculateIntent = asyncHandler(async (req, res) => {
  const intentSummary = await intentScoringService.recalculateCompanyIntent(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Company buying intent score recalculated.',
    intentSummary,
  });
});

module.exports = {
  listCompanies,
  getCompany,
  createCompany,
  updateCompany,
  archiveCompany,
  restoreCompany,
  deleteCompany,
  recalculateIntent,
};
