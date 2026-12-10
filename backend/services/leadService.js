const { Company, Contact, Lead, User, LEAD_STATUSES } = require('../models');
const ApiError = require('../utils/ApiError');
const { getRoleRecipientIds, notifyUsers } = require('./notificationService');

function populateLeadQuery(query) {
  return query
    .populate('companyId', 'name industry location intentScore intentTier status')
    .populate('contactId', 'firstName lastName email phone designation')
    .populate('assignedTo', 'name email role')
    .populate('notes.author', 'name role');
}

async function listLeads(query, currentUser) {
  const {
    search = '',
    status = '',
    companyId = '',
    assignedTo = '',
    page = 1,
    limit = 50,
  } = query;

  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (numericPage - 1) * numericLimit;

  const scopeFilter = {};
  if (currentUser.role === 'Sales Representative') {
    scopeFilter.assignedTo = currentUser._id;
  } else if (assignedTo) {
    scopeFilter.assignedTo = assignedTo;
  }

  const filter = { ...scopeFilter };

  if (status && LEAD_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (companyId) {
    filter.companyId = companyId;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    const matchingCompanies = await Company.find({ name: regex }).select('_id');
    filter.$or = [
      { title: regex },
      { source: regex },
      { companyId: { $in: matchingCompanies.map((c) => c._id) } },
    ];
  }

  const [leads, total, stageSummary] = await Promise.all([
    populateLeadQuery(Lead.find(filter))
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Lead.countDocuments(filter),
    Lead.aggregate([
      { $match: scopeFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$estimatedValue' },
        },
      },
    ]),
  ]);

  const stageCounts = LEAD_STATUSES.reduce((acc, stage) => {
    acc[stage] = { count: 0, totalValue: 0 };
    return acc;
  }, {});

  for (const row of stageSummary) {
    if (stageCounts[row._id]) {
      stageCounts[row._id] = { count: row.count, totalValue: row.totalValue };
    }
  }

  return {
    leads,
    stageCounts,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

async function getLeadById(leadId, currentUser) {
  const lead = await populateLeadQuery(Lead.findById(leadId));
  if (!lead) {
    throw new ApiError(404, 'Lead not found.');
  }

  if (
    currentUser.role === 'Sales Representative' &&
    lead.assignedTo?._id?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. This lead is not assigned to you.');
  }

  return lead;
}

async function validateLeadAssociations({ companyId, contactId, assignedTo }) {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Associated company not found.');
  }

  if (contactId) {
    const contact = await Contact.findById(contactId);
    if (!contact) {
      throw new ApiError(404, 'Associated contact not found.');
    }
    if (contact.companyId.toString() !== company._id.toString()) {
      throw new ApiError(400, 'Selected contact does not belong to the chosen company.');
    }
  }

  if (assignedTo) {
    const rep = await User.findById(assignedTo);
    if (!rep) {
      throw new ApiError(404, 'Assigned sales representative not found.');
    }
  }

  return company;
}

async function createLead(payload, currentUser) {
  const {
    title,
    companyId,
    contactId = null,
    assignedTo = null,
    status = 'New',
    estimatedValue = 0,
    source = 'Manual Entry',
    nextFollowUp = null,
    initialNote = '',
  } = payload;

  if (!title || !title.trim() || !companyId) {
    throw new ApiError(400, 'Lead title and companyId are required.');
  }
  if (!LEAD_STATUSES.includes(status)) {
    throw new ApiError(400, `Invalid lead status. Allowed: ${LEAD_STATUSES.join(', ')}`);
  }

  const resolvedAssignedTo =
    currentUser.role === 'Sales Representative' ? currentUser._id : assignedTo || null;

  const company = await validateLeadAssociations({
    companyId,
    contactId,
    assignedTo: resolvedAssignedTo,
  });

  if (
    currentUser.role === 'Sales Representative' &&
    company.assignedTo &&
    company.assignedTo.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'You can only create leads for companies assigned to you.');
  }

  const notes =
    initialNote && initialNote.trim()
      ? [{ text: initialNote.trim(), author: currentUser._id, createdAt: new Date() }]
      : [];

  const lead = await Lead.create({
    title: title.trim(),
    companyId,
    contactId: contactId || null,
    assignedTo: resolvedAssignedTo,
    status,
    estimatedValue: Math.max(0, Number(estimatedValue) || 0),
    source: source.trim() || 'Manual Entry',
    nextFollowUp: nextFollowUp ? new Date(nextFollowUp) : null,
    convertedAt: status === 'Converted' ? new Date() : null,
    notes,
    createdBy: currentUser._id,
  });

  if (status === 'Converted' && company.status === 'Prospect') {
    company.status = 'Customer';
    await company.save();
  }

  if (resolvedAssignedTo) {
    await notifyUsers({
      recipientIds: [resolvedAssignedTo],
      type: 'LEAD_ASSIGNED',
      title: 'New Lead Assigned',
      message: `Lead "${lead.title}" for ${company.name} has been assigned to you.`,
      entityType: 'Lead',
      entityId: lead._id,
    });
  }

  return populateLeadQuery(Lead.findById(lead._id));
}

async function updateLead(leadId, payload, currentUser) {
  const lead = await Lead.findById(leadId);
  if (!lead) {
    throw new ApiError(404, 'Lead not found.');
  }

  if (
    currentUser.role === 'Sales Representative' &&
    lead.assignedTo?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. You can only update leads assigned to you.');
  }

  if (payload.title !== undefined) {
    if (!payload.title.trim()) throw new ApiError(400, 'Lead title cannot be empty.');
    lead.title = payload.title.trim();
  }

  if (payload.contactId !== undefined) {
    if (payload.contactId) {
      const contact = await Contact.findById(payload.contactId);
      if (!contact || contact.companyId.toString() !== lead.companyId.toString()) {
        throw new ApiError(400, 'Contact must belong to the lead company.');
      }
      lead.contactId = contact._id;
    } else {
      lead.contactId = null;
    }
  }

  const previousAssignedTo = lead.assignedTo?.toString() || null;
  const previousStatus = lead.status;

  if (
    payload.assignedTo !== undefined &&
    ['Admin', 'Sales Manager'].includes(currentUser.role)
  ) {
    if (payload.assignedTo) {
      const rep = await User.findById(payload.assignedTo);
      if (!rep) throw new ApiError(404, 'Assigned sales representative not found.');
      lead.assignedTo = rep._id;
    } else {
      lead.assignedTo = null;
    }
  }

  if (payload.status !== undefined) {
    if (!LEAD_STATUSES.includes(payload.status)) {
      throw new ApiError(400, `Invalid lead status. Allowed: ${LEAD_STATUSES.join(', ')}`);
    }
    lead.status = payload.status;
    if (payload.status === 'Converted') {
      lead.convertedAt = lead.convertedAt || new Date();
      await Company.findOneAndUpdate(
        { _id: lead.companyId, status: 'Prospect' },
        { $set: { status: 'Customer' } }
      );
    } else {
      lead.convertedAt = null;
    }
  }

  if (payload.estimatedValue !== undefined) {
    lead.estimatedValue = Math.max(0, Number(payload.estimatedValue) || 0);
  }
  if (payload.source !== undefined) {
    lead.source = payload.source.trim() || 'Manual Entry';
  }
  if (payload.nextFollowUp !== undefined) {
    lead.nextFollowUp = payload.nextFollowUp ? new Date(payload.nextFollowUp) : null;
  }

  await lead.save();

  const nextAssignedTo = lead.assignedTo?.toString() || null;
  if (nextAssignedTo && nextAssignedTo !== previousAssignedTo) {
    await notifyUsers({
      recipientIds: [nextAssignedTo],
      type: 'LEAD_ASSIGNED',
      title: 'Lead Reassigned to You',
      message: `You were assigned "${lead.title}".`,
      entityType: 'Lead',
      entityId: lead._id,
    });
  }

  if (lead.status !== previousStatus) {
    const managerIds = await getRoleRecipientIds(['Admin', 'Sales Manager']);
    await notifyUsers({
      recipientIds: [lead.assignedTo, ...managerIds],
      type: 'LEAD_STATUS_CHANGED',
      title: `Lead Moved to ${lead.status}`,
      message: `"${lead.title}" changed from ${previousStatus} to ${lead.status}.`,
      entityType: 'Lead',
      entityId: lead._id,
    });
  }

  return populateLeadQuery(Lead.findById(lead._id));
}

async function addLeadNote(leadId, text, currentUser) {
  if (!text || !text.trim()) {
    throw new ApiError(400, 'Note text is required.');
  }

  const lead = await Lead.findById(leadId);
  if (!lead) {
    throw new ApiError(404, 'Lead not found.');
  }

  if (
    currentUser.role === 'Sales Representative' &&
    lead.assignedTo?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied. You can only add notes to your assigned leads.');
  }

  lead.notes.unshift({
    text: text.trim(),
    author: currentUser._id,
    createdAt: new Date(),
  });

  await lead.save();
  return populateLeadQuery(Lead.findById(lead._id));
}

async function deleteLead(leadId) {
  const lead = await Lead.findByIdAndDelete(leadId);
  if (!lead) {
    throw new ApiError(404, 'Lead not found.');
  }
  return { message: 'Lead deleted successfully.' };
}

module.exports = {
  listLeads,
  getLeadById,
  createLead,
  updateLead,
  addLeadNote,
  deleteLead,
};
