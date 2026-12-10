const { Activity, Company, Contact, Lead, ACTIVITY_TYPES } = require('../models');
const ApiError = require('../utils/ApiError');
const { getPointsForEvent, recalculateCompanyIntent } = require('./intentScoringService');

const BURST_COOLDOWN_MS = 60 * 1000;

async function getDemoCompanies() {
  return Company.find({ isArchived: false })
    .select('_id name industry location companySize intentScore intentTier')
    .sort({ name: 1 })
    .limit(50);
}

async function listActivities(query, currentUser) {
  const { companyId = '', eventType = '', page = 1, limit = 25 } = query;
  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (numericPage - 1) * numericLimit;

  const filter = {};

  if (currentUser.role === 'Sales Representative') {
    const assignedCompanies = await Company.find({ assignedTo: currentUser._id }).select('_id');
    const allowedIds = assignedCompanies.map((c) => c._id.toString());

    if (companyId) {
      if (!allowedIds.includes(companyId.toString())) {
        throw new ApiError(403, 'Access denied for activities of this company.');
      }
      filter.companyId = companyId;
    } else {
      filter.companyId = { $in: allowedIds };
    }
  } else if (companyId) {
    filter.companyId = companyId;
  }

  if (eventType && ACTIVITY_TYPES.includes(eventType)) {
    filter.eventType = eventType;
  }

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('companyId', 'name industry location intentScore intentTier')
      .sort({ occurredAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Activity.countDocuments(filter),
  ]);

  return {
    activities,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

/**
 * Records a website visitor event, guards against duplicates, recalculates buying intent,
 * and optionally creates a Contact + Lead on CONTACT_FORM submissions.
 */
async function recordActivity(payload) {
  const {
    companyId,
    eventType,
    page,
    sessionId,
    metadata = {},
    createLead = false,
    enquiry = null,
  } = payload;

  if (!companyId || !eventType || !page || !sessionId) {
    throw new ApiError(400, 'companyId, eventType, page, and sessionId are required.');
  }

  if (!ACTIVITY_TYPES.includes(eventType)) {
    throw new ApiError(400, `Invalid eventType. Allowed: ${ACTIVITY_TYPES.join(', ')}`);
  }

  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Target company not found.');
  }

  const cleanSession = sessionId.trim();
  const dedupeKey = `${company._id}:${cleanSession}:${eventType}`;
  const isBurstProtectedAction = eventType === 'CONTACT_FORM' || eventType === 'BROCHURE_DOWNLOAD';

  if (isBurstProtectedAction) {
    const recentDuplicate = await Activity.findOne({
      companyId: company._id,
      sessionId: cleanSession,
      eventType,
      occurredAt: { $gte: new Date(Date.now() - BURST_COOLDOWN_MS) },
    });
    if (recentDuplicate) {
      return {
        activity: recentDuplicate,
        duplicateSkipped: true,
        repeatActivity: null,
        createdLead: null,
        intentSummary: {
          intentScore: company.intentScore,
          intentTier: company.intentTier,
          scoreBreakdown: company.scoreBreakdown,
        },
      };
    }
  } else {
    const existingInSession = await Activity.findOne({ dedupeKey });
    if (existingInSession) {
      return {
        activity: existingInSession,
        duplicateSkipped: true,
        repeatActivity: null,
        createdLead: null,
        intentSummary: {
          intentScore: company.intentScore,
          intentTier: company.intentTier,
          scoreBreakdown: company.scoreBreakdown,
        },
      };
    }
  }

  // Detect returning visitor across distinct sessions on the first event of a new session.
  let repeatActivity = null;
  if (eventType !== 'REPEATED_VISIT') {
    const priorDistinctSession = await Activity.findOne({
      companyId: company._id,
      sessionId: { $ne: cleanSession },
    });
    const repeatKey = `${company._id}:${cleanSession}:REPEATED_VISIT`;
    const repeatAlreadyRecorded = await Activity.findOne({ dedupeKey: repeatKey });

    if (priorDistinctSession && !repeatAlreadyRecorded) {
      repeatActivity = await Activity.create({
        companyId: company._id,
        eventType: 'REPEATED_VISIT',
        page: page.trim(),
        sessionId: cleanSession,
        dedupeKey: repeatKey,
        pointsAwarded: getPointsForEvent('REPEATED_VISIT'),
        metadata: { trigger: 'Returning session detected' },
        occurredAt: new Date(),
      });
    }
  }

  const activity = await Activity.create({
    companyId: company._id,
    eventType,
    page: page.trim(),
    sessionId: cleanSession,
    dedupeKey,
    pointsAwarded: getPointsForEvent(eventType),
    metadata,
    occurredAt: new Date(),
  });

  const intentSummary = await recalculateCompanyIntent(company._id);

  let createdLead = null;
  if (eventType === 'CONTACT_FORM' && createLead && enquiry) {
    let contactDoc = null;
    if (enquiry.email && enquiry.fullName) {
      const parts = enquiry.fullName.trim().split(/\s+/);
      const firstName = parts[0] || 'Enquiry';
      const lastName = parts.slice(1).join(' ') || 'Contact';

      contactDoc = await Contact.findOne({
        companyId: company._id,
        email: enquiry.email.trim().toLowerCase(),
      });

      if (!contactDoc) {
        contactDoc = await Contact.create({
          firstName,
          lastName,
          email: enquiry.email.trim().toLowerCase(),
          phone: (enquiry.phone || '').trim(),
          designation: (enquiry.designation || 'Website Enquiry').trim(),
          companyId: company._id,
        });
      }
    }

    createdLead = await Lead.create({
      title: `AureliaERP Enquiry — ${company.name}`,
      companyId: company._id,
      contactId: contactDoc ? contactDoc._id : null,
      assignedTo: company.assignedTo || null,
      status: 'New',
      estimatedValue:
        company.companySize === 'Large' ? 1800000 : company.companySize === 'Medium' ? 850000 : 350000,
      source: 'AureliaERP Contact Form',
      notes: enquiry.message
        ? [
            {
              text: `Website Enquiry: ${enquiry.message.trim()}`,
              author: company.assignedTo || company.createdBy || contactDoc?._id,
              createdAt: new Date(),
            },
          ].filter((n) => n.author)
        : [],
    });
  }

  const populatedActivity = await Activity.findById(activity._id).populate(
    'companyId',
    'name industry location intentScore intentTier'
  );

  return {
    activity: populatedActivity,
    duplicateSkipped: false,
    repeatActivity,
    createdLead,
    intentSummary,
  };
}

module.exports = {
  getDemoCompanies,
  listActivities,
  recordActivity,
};
