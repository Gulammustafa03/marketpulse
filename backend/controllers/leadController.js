const asyncHandler = require('../utils/asyncHandler');
const leadService = require('../services/leadService');

const listLeads = asyncHandler(async (req, res) => {
  const result = await leadService.listLeads(req.query, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getLead = asyncHandler(async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    lead,
  });
});

const createLead = asyncHandler(async (req, res) => {
  const lead = await leadService.createLead(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Lead created successfully.',
    lead,
  });
});

const updateLead = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLead(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Lead updated successfully.',
    lead,
  });
});

const addLeadNote = asyncHandler(async (req, res) => {
  const lead = await leadService.addLeadNote(req.params.id, req.body.text, req.user);
  res.status(201).json({
    success: true,
    message: 'Note added to lead.',
    lead,
  });
});

const deleteLead = asyncHandler(async (req, res) => {
  const result = await leadService.deleteLead(req.params.id);
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  listLeads,
  getLead,
  createLead,
  updateLead,
  addLeadNote,
  deleteLead,
};
