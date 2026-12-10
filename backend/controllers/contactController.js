const asyncHandler = require('../utils/asyncHandler');
const contactService = require('../services/contactService');

const listContacts = asyncHandler(async (req, res) => {
  const result = await contactService.listContacts(req.query, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getContact = asyncHandler(async (req, res) => {
  const contact = await contactService.getContactById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    contact,
  });
});

const createContact = asyncHandler(async (req, res) => {
  const contact = await contactService.createContact(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Contact created successfully.',
    contact,
  });
});

const updateContact = asyncHandler(async (req, res) => {
  const contact = await contactService.updateContact(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Contact updated successfully.',
    contact,
  });
});

const deleteContact = asyncHandler(async (req, res) => {
  const result = await contactService.deleteContact(req.params.id, req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  listContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
};
