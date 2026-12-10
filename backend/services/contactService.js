const { Company, Contact } = require('../models');
const ApiError = require('../utils/ApiError');

async function getAccessibleCompanyIds(currentUser) {
  if (currentUser.role !== 'Sales Representative') return null;
  const companies = await Company.find({ assignedTo: currentUser._id }).select('_id');
  return companies.map((c) => c._id);
}

async function ensureCompanyAccess(companyId, currentUser) {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Associated company not found.');
  }
  if (
    currentUser.role === 'Sales Representative' &&
    company.assignedTo?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. You can only manage contacts for your assigned companies.');
  }
  return company;
}

async function listContacts(query, currentUser) {
  const { search = '', companyId = '', page = 1, limit = 12 } = query;
  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(100, Math.max(1, Number(limit) || 12));
  const skip = (numericPage - 1) * numericLimit;

  const filter = {};
  const accessibleCompanyIds = await getAccessibleCompanyIds(currentUser);

  if (companyId) {
    if (
      accessibleCompanyIds &&
      !accessibleCompanyIds.some((id) => id.toString() === companyId.toString())
    ) {
      throw new ApiError(403, 'Access denied for contacts of this company.');
    }
    filter.companyId = companyId;
  } else if (accessibleCompanyIds) {
    filter.companyId = { $in: accessibleCompanyIds };
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { email: regex },
      { designation: regex },
      { phone: regex },
    ];
  }

  const [contacts, total] = await Promise.all([
    Contact.find(filter)
      .populate('companyId', 'name industry location')
      .sort({ isPrimary: -1, createdAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Contact.countDocuments(filter),
  ]);

  return {
    contacts,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

async function getContactById(contactId, currentUser) {
  const contact = await Contact.findById(contactId).populate('companyId', 'name industry location assignedTo');
  if (!contact) {
    throw new ApiError(404, 'Contact not found.');
  }
  if (
    currentUser.role === 'Sales Representative' &&
    contact.companyId?.assignedTo?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied for this contact.');
  }
  return contact;
}

async function createContact(payload, currentUser) {
  const { firstName, lastName, email, phone = '', designation, companyId, isPrimary = false } = payload;

  if (!firstName || !lastName || !email || !designation || !companyId) {
    throw new ApiError(
      400,
      'First name, last name, email, designation, and companyId are required.'
    );
  }

  await ensureCompanyAccess(companyId, currentUser);

  const contact = await Contact.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    designation: designation.trim(),
    companyId,
    isPrimary: Boolean(isPrimary),
    createdBy: currentUser._id,
  });

  return Contact.findById(contact._id).populate('companyId', 'name industry location');
}

async function updateContact(contactId, payload, currentUser) {
  const contact = await Contact.findById(contactId);
  if (!contact) {
    throw new ApiError(404, 'Contact not found.');
  }

  await ensureCompanyAccess(contact.companyId, currentUser);

  if (payload.companyId && payload.companyId.toString() !== contact.companyId.toString()) {
    await ensureCompanyAccess(payload.companyId, currentUser);
    contact.companyId = payload.companyId;
  }

  if (payload.firstName !== undefined) {
    if (!payload.firstName.trim()) throw new ApiError(400, 'First name cannot be empty.');
    contact.firstName = payload.firstName.trim();
  }
  if (payload.lastName !== undefined) {
    if (!payload.lastName.trim()) throw new ApiError(400, 'Last name cannot be empty.');
    contact.lastName = payload.lastName.trim();
  }
  if (payload.email !== undefined) {
    if (!payload.email.trim()) throw new ApiError(400, 'Email cannot be empty.');
    contact.email = payload.email.trim().toLowerCase();
  }
  if (payload.phone !== undefined) contact.phone = payload.phone.trim();
  if (payload.designation !== undefined) {
    if (!payload.designation.trim()) throw new ApiError(400, 'Designation cannot be empty.');
    contact.designation = payload.designation.trim();
  }
  if (payload.isPrimary !== undefined) contact.isPrimary = Boolean(payload.isPrimary);

  await contact.save();
  return Contact.findById(contact._id).populate('companyId', 'name industry location');
}

async function deleteContact(contactId, currentUser) {
  const contact = await Contact.findById(contactId);
  if (!contact) {
    throw new ApiError(404, 'Contact not found.');
  }

  await ensureCompanyAccess(contact.companyId, currentUser);
  await Contact.findByIdAndDelete(contactId);

  return { message: 'Contact deleted successfully.' };
}

module.exports = {
  listContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
};
