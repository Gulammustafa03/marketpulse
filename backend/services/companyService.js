const {
  Company,
  Contact,
  Lead,
  Activity,
  User,
  COMPANY_SIZES,
  COMPANY_STATUSES,
  INTENT_TIERS,
} = require('../models');
const ApiError = require('../utils/ApiError');

const ALLOWED_SORT_FIELDS = ['intentScore', 'annualRevenue', 'createdAt', 'name', 'employeeCount'];

function deriveCompanySize(employeeCount, explicitSize) {
  if (explicitSize && COMPANY_SIZES.includes(explicitSize)) {
    return explicitSize;
  }
  const count = Number(employeeCount) || 0;
  if (count >= 250) return 'Large';
  if (count >= 50) return 'Medium';
  return 'Small';
}

function buildCompanyAccessFilter(currentUser) {
  if (currentUser.role === 'Sales Representative') {
    return { assignedTo: currentUser._id };
  }
  return {};
}

async function listCompanies(query, currentUser) {
  const {
    search = '',
    industry = '',
    location = '',
    companySize = '',
    status = '',
    intentTier = '',
    includeArchived = 'false',
    sortBy = 'intentScore',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = query;

  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (numericPage - 1) * numericLimit;

  const baseScope = buildCompanyAccessFilter(currentUser);
  const filter = { ...baseScope };

  if (includeArchived !== 'true') {
    filter.isArchived = false;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { name: regex },
      { industry: regex },
      { location: regex },
      { website: regex },
    ];
  }

  if (industry && industry.trim()) {
    filter.industry = new RegExp(`^${industry.trim()}$`, 'i');
  }

  if (location && location.trim()) {
    filter.location = new RegExp(location.trim(), 'i');
  }

  if (companySize && COMPANY_SIZES.includes(companySize)) {
    filter.companySize = companySize;
  }

  if (status && COMPANY_STATUSES.includes(status)) {
    filter.status = status;
  }

  if (intentTier && INTENT_TIERS.includes(intentTier)) {
    filter.intentTier = intentTier;
  }

  const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'intentScore';
  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sortSpec = { [sortField]: sortDirection, createdAt: -1 };

  const activeScope = { ...baseScope, isArchived: false };

  const [companies, total, industries, locations, totalActive, highIntentCount, customerCount] =
    await Promise.all([
      Company.find(filter)
        .populate('assignedTo', 'name email role')
        .sort(sortSpec)
        .skip(skip)
        .limit(numericLimit),
      Company.countDocuments(filter),
      Company.distinct('industry', activeScope),
      Company.distinct('location', activeScope),
      Company.countDocuments(activeScope),
      Company.countDocuments({ ...activeScope, intentScore: { $gte: 70 } }),
      Company.countDocuments({ ...activeScope, status: 'Customer' }),
    ]);

  return {
    companies,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
    facets: {
      industries: industries.filter(Boolean).sort(),
      locations: locations.filter(Boolean).sort(),
    },
    summary: {
      totalActive,
      highIntentCount,
      customerCount,
    },
  };
}

async function getCompanyById(companyId, currentUser) {
  const company = await Company.findById(companyId)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  if (
    currentUser.role === 'Sales Representative' &&
    company.assignedTo?._id?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. This company is not assigned to you.');
  }

  const [contactsCount, leadsCount, activitiesCount] = await Promise.all([
    Contact.countDocuments({ companyId: company._id }),
    Lead.countDocuments({ companyId: company._id }),
    Activity.countDocuments({ companyId: company._id }),
  ]);

  return {
    company,
    counts: {
      contactsCount,
      leadsCount,
      activitiesCount,
    },
  };
}

async function validateAssignedRep(assignedToId) {
  if (!assignedToId) return null;
  const rep = await User.findById(assignedToId);
  if (!rep) {
    throw new ApiError(400, 'Assigned sales representative does not exist.');
  }
  return rep._id;
}

async function createCompany(payload, currentUser) {
  const {
    name,
    website = '',
    industry = 'Jewellery',
    location,
    employeeCount = 10,
    annualRevenue = 0,
    companySize,
    status = 'Prospect',
    assignedTo = null,
  } = payload;

  if (!name || !name.trim()) {
    throw new ApiError(400, 'Company name is required.');
  }
  if (!location || !location.trim()) {
    throw new ApiError(400, 'Company location is required.');
  }
  if (!COMPANY_STATUSES.includes(status)) {
    throw new ApiError(400, `Invalid status. Allowed values: ${COMPANY_STATUSES.join(', ')}`);
  }

  const resolvedAssignedTo =
    currentUser.role === 'Sales Representative'
      ? currentUser._id
      : await validateAssignedRep(assignedTo);

  const company = await Company.create({
    name: name.trim(),
    website: website.trim(),
    industry: industry.trim() || 'Jewellery',
    location: location.trim(),
    employeeCount: Math.max(1, Number(employeeCount) || 10),
    annualRevenue: Math.max(0, Number(annualRevenue) || 0),
    companySize: deriveCompanySize(employeeCount, companySize),
    status,
    assignedTo: resolvedAssignedTo,
    createdBy: currentUser._id,
  });

  return Company.findById(company._id).populate('assignedTo', 'name email role');
}

async function updateCompany(companyId, payload, currentUser) {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  if (
    currentUser.role === 'Sales Representative' &&
    company.assignedTo?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. You can only update companies assigned to you.');
  }

  if (payload.name !== undefined) {
    if (!payload.name.trim()) throw new ApiError(400, 'Company name cannot be empty.');
    company.name = payload.name.trim();
  }
  if (payload.website !== undefined) company.website = payload.website.trim();
  if (payload.industry !== undefined) {
    if (!payload.industry.trim()) throw new ApiError(400, 'Industry cannot be empty.');
    company.industry = payload.industry.trim();
  }
  if (payload.location !== undefined) {
    if (!payload.location.trim()) throw new ApiError(400, 'Location cannot be empty.');
    company.location = payload.location.trim();
  }
  if (payload.employeeCount !== undefined) {
    company.employeeCount = Math.max(1, Number(payload.employeeCount) || 1);
  }
  if (payload.annualRevenue !== undefined) {
    company.annualRevenue = Math.max(0, Number(payload.annualRevenue) || 0);
  }
  if (payload.companySize !== undefined) {
    if (!COMPANY_SIZES.includes(payload.companySize)) {
      throw new ApiError(400, `Invalid company size. Allowed: ${COMPANY_SIZES.join(', ')}`);
    }
    company.companySize = payload.companySize;
  }
  if (payload.status !== undefined) {
    if (!COMPANY_STATUSES.includes(payload.status)) {
      throw new ApiError(400, `Invalid status. Allowed: ${COMPANY_STATUSES.join(', ')}`);
    }
    company.status = payload.status;
  }

  if (
    payload.assignedTo !== undefined &&
    ['Admin', 'Sales Manager'].includes(currentUser.role)
  ) {
    company.assignedTo = payload.assignedTo ? await validateAssignedRep(payload.assignedTo) : null;
  }

  await company.save();
  return Company.findById(company._id).populate('assignedTo', 'name email role');
}

async function setArchiveState(companyId, isArchived) {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  company.isArchived = isArchived;
  company.archivedAt = isArchived ? new Date() : null;
  await company.save();

  return Company.findById(company._id).populate('assignedTo', 'name email role');
}

async function deleteCompany(companyId) {
  const company = await Company.findByIdAndDelete(companyId);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }
  return { message: 'Company deleted permanently.' };
}

module.exports = {
  listCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  setArchiveState,
  deleteCompany,
};
