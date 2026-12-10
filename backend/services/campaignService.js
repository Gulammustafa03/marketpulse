const {
  Activity,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  CAMPAIGN_STATUSES,
  COMPANY_SIZES,
} = require('../models');
const ApiError = require('../utils/ApiError');
const { getRoleRecipientIds, notifyUsers } = require('./notificationService');

function buildAudienceFilter({
  targetIndustry = '',
  targetLocation = '',
  targetCompanySizes = [],
  minIntentScore = 0,
}) {
  const filter = { isArchived: false };

  if (targetIndustry && targetIndustry.trim()) {
    filter.industry = new RegExp(targetIndustry.trim(), 'i');
  }
  if (targetLocation && targetLocation.trim()) {
    filter.location = new RegExp(targetLocation.trim(), 'i');
  }
  if (Array.isArray(targetCompanySizes) && targetCompanySizes.length > 0) {
    const validSizes = targetCompanySizes.filter((s) => COMPANY_SIZES.includes(s));
    if (validSizes.length > 0) {
      filter.companySize = { $in: validSizes };
    }
  }
  const minScore = Math.max(0, Math.min(100, Number(minIntentScore) || 0));
  if (minScore > 0) {
    filter.intentScore = { $gte: minScore };
  }

  return filter;
}

async function previewAudience(criteria) {
  const filter = buildAudienceFilter(criteria);
  const companies = await Company.find(filter)
    .select('name industry location companySize intentScore intentTier status')
    .sort({ intentScore: -1 });
  return companies;
}

async function computeCampaignMetrics(campaignId) {
  const accountLinks = await CampaignAccount.find({ campaignId }).populate(
    'companyId',
    'name industry location companySize status intentScore intentTier'
  );

  const validLinks = accountLinks.filter((l) => l.companyId);
  const companyIds = validLinks.map((l) => l.companyId._id);

  if (companyIds.length === 0) {
    return {
      accounts: [],
      analytics: {
        totalTargetedCompanies: 0,
        totalContactsTargeted: 0,
        enquiriesCount: 0,
        convertedLeadsCount: 0,
        conversionRate: 0,
      },
    };
  }

  const [contactsByCompany, enquiriesByCompany, convertedByCompany] = await Promise.all([
    Contact.aggregate([
      { $match: { companyId: { $in: companyIds } } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]),
    Activity.aggregate([
      { $match: { companyId: { $in: companyIds }, eventType: 'CONTACT_FORM' } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: { companyId: { $in: companyIds }, status: 'Converted' } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (rows) =>
    Object.fromEntries(rows.map((r) => [r._id.toString(), r.count]));

  const contactMap = toMap(contactsByCompany);
  const enquiryMap = toMap(enquiriesByCompany);
  const convertedMap = toMap(convertedByCompany);

  let totalContactsTargeted = 0;
  let enquiriesCount = 0;
  let convertedLeadsCount = 0;
  let convertedAccountsCount = 0;

  const accounts = validLinks.map((link) => {
    const cid = link.companyId._id.toString();
    const contacts = contactMap[cid] || 0;
    const enquiries = enquiryMap[cid] || link.enquiriesCount || 0;
    const converted = convertedMap[cid] || link.convertedLeadsCount || 0;

    totalContactsTargeted += contacts;
    enquiriesCount += enquiries;
    convertedLeadsCount += converted;
    if (converted > 0) convertedAccountsCount += 1;

    let engagementStatus = link.engagementStatus;
    if (converted > 0) engagementStatus = 'Converted';
    else if (enquiries > 0) engagementStatus = 'Enquired';
    else if (link.companyId.intentScore >= 40) engagementStatus = 'Engaged';

    return {
      _id: link._id,
      company: link.companyId,
      contactsCount: contacts,
      enquiriesCount: enquiries,
      convertedLeadsCount: converted,
      engagementStatus,
      addedAt: link.addedAt,
    };
  });

  const totalTargetedCompanies = accounts.length;
  const conversionRate =
    totalTargetedCompanies > 0
      ? Number(((convertedAccountsCount / totalTargetedCompanies) * 100).toFixed(1))
      : 0;

  return {
    accounts,
    analytics: {
      totalTargetedCompanies,
      totalContactsTargeted,
      enquiriesCount,
      convertedLeadsCount,
      conversionRate,
    },
  };
}

async function listCampaigns(query) {
  const { search = '', status = '', page = 1, limit = 10 } = query;
  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (numericPage - 1) * numericLimit;

  const filter = {};
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { targetIndustry: regex }, { targetLocation: regex }];
  }
  if (status && CAMPAIGN_STATUSES.includes(status)) {
    filter.status = status;
  }

  const [campaigns, total] = await Promise.all([
    Campaign.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Campaign.countDocuments(filter),
  ]);

  const enriched = await Promise.all(
    campaigns.map(async (c) => {
      const { analytics } = await computeCampaignMetrics(c._id);
      return {
        ...c.toObject(),
        analytics,
      };
    })
  );

  return {
    campaigns: enriched,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

async function getCampaignById(campaignId) {
  const campaign = await Campaign.findById(campaignId).populate('createdBy', 'name email role');
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found.');
  }

  const { accounts, analytics } = await computeCampaignMetrics(campaign._id);
  return {
    campaign,
    accounts,
    analytics,
  };
}

async function attachCompaniesToCampaign(campaignId, companyIds) {
  if (!Array.isArray(companyIds) || companyIds.length === 0) return;

  const validCompanies = await Company.find({
    _id: { $in: companyIds },
    isArchived: false,
  }).select('_id');

  const ops = validCompanies.map((c) => ({
    updateOne: {
      filter: { campaignId, companyId: c._id },
      update: { $setOnInsert: { campaignId, companyId: c._id, engagementStatus: 'Targeted' } },
      upsert: true,
    },
  }));

  if (ops.length > 0) {
    await CampaignAccount.bulkWrite(ops);
  }
}

async function createCampaign(payload, currentUser) {
  const {
    name,
    description = '',
    targetIndustry = 'Jewellery',
    targetLocation = '',
    targetCompanySizes = [],
    minIntentScore = 0,
    startDate,
    endDate,
    status = 'Draft',
    selectedCompanyIds = null,
    autoMatch = true,
  } = payload;

  if (!name || !name.trim() || !startDate || !endDate) {
    throw new ApiError(400, 'Campaign name, startDate, and endDate are required.');
  }
  if (!CAMPAIGN_STATUSES.includes(status)) {
    throw new ApiError(400, `Invalid campaign status. Allowed: ${CAMPAIGN_STATUSES.join(', ')}`);
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, 'Invalid campaign startDate or endDate.');
  }
  if (end < start) {
    throw new ApiError(400, 'Campaign end date cannot be earlier than start date.');
  }

  const cleanSizes = Array.isArray(targetCompanySizes)
    ? targetCompanySizes.filter((s) => COMPANY_SIZES.includes(s))
    : [];

  const campaign = await Campaign.create({
    name: name.trim(),
    description: description.trim(),
    targetIndustry: targetIndustry.trim(),
    targetLocation: targetLocation.trim(),
    targetCompanySizes: cleanSizes,
    minIntentScore: Math.max(0, Math.min(100, Number(minIntentScore) || 0)),
    startDate: start,
    endDate: end,
    status,
    createdBy: currentUser._id,
  });

  if (Array.isArray(selectedCompanyIds)) {
    await attachCompaniesToCampaign(campaign._id, selectedCompanyIds);
  } else if (autoMatch) {
    const matched = await previewAudience({
      targetIndustry: campaign.targetIndustry,
      targetLocation: campaign.targetLocation,
      targetCompanySizes: campaign.targetCompanySizes,
      minIntentScore: campaign.minIntentScore,
    });
    await attachCompaniesToCampaign(
      campaign._id,
      matched.map((c) => c._id)
    );
  }

  const result = await getCampaignById(campaign._id);

  if (result.analytics.totalTargetedCompanies > 0) {
    const marketingIds = await getRoleRecipientIds(['Admin', 'Marketing Manager']);
    await notifyUsers({
      recipientIds: [currentUser._id, ...marketingIds],
      type: 'CAMPAIGN_TARGET',
      title: `Campaign Targeted ${result.analytics.totalTargetedCompanies} Accounts`,
      message: `"${campaign.name}" matched ${result.analytics.totalTargetedCompanies} companies (${result.analytics.totalContactsTargeted} contacts).`,
      entityType: 'Campaign',
      entityId: campaign._id,
    });
  }

  return result;
}

async function updateCampaign(campaignId, payload) {
  const campaign = await Campaign.findById(campaignId);
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found.');
  }

  if (payload.name !== undefined) {
    if (!payload.name.trim()) throw new ApiError(400, 'Campaign name cannot be empty.');
    campaign.name = payload.name.trim();
  }
  if (payload.description !== undefined) campaign.description = payload.description.trim();
  if (payload.targetIndustry !== undefined) campaign.targetIndustry = payload.targetIndustry.trim();
  if (payload.targetLocation !== undefined) campaign.targetLocation = payload.targetLocation.trim();
  if (payload.targetCompanySizes !== undefined) {
    campaign.targetCompanySizes = Array.isArray(payload.targetCompanySizes)
      ? payload.targetCompanySizes.filter((s) => COMPANY_SIZES.includes(s))
      : [];
  }
  if (payload.minIntentScore !== undefined) {
    campaign.minIntentScore = Math.max(0, Math.min(100, Number(payload.minIntentScore) || 0));
  }
  if (payload.startDate !== undefined) campaign.startDate = new Date(payload.startDate);
  if (payload.endDate !== undefined) campaign.endDate = new Date(payload.endDate);
  if (campaign.endDate < campaign.startDate) {
    throw new ApiError(400, 'Campaign end date cannot be earlier than start date.');
  }
  if (payload.status !== undefined) {
    if (!CAMPAIGN_STATUSES.includes(payload.status)) {
      throw new ApiError(400, `Invalid status. Allowed: ${CAMPAIGN_STATUSES.join(', ')}`);
    }
    campaign.status = payload.status;
  }

  await campaign.save();

  if (payload.rematchAudience === true) {
    const matched = await previewAudience({
      targetIndustry: campaign.targetIndustry,
      targetLocation: campaign.targetLocation,
      targetCompanySizes: campaign.targetCompanySizes,
      minIntentScore: campaign.minIntentScore,
    });
    await attachCompaniesToCampaign(
      campaign._id,
      matched.map((c) => c._id)
    );
  }

  return getCampaignById(campaign._id);
}

async function addCampaignAccounts(campaignId, companyIds) {
  const campaign = await Campaign.findById(campaignId);
  if (!campaign) throw new ApiError(404, 'Campaign not found.');
  await attachCompaniesToCampaign(campaign._id, companyIds);
  return getCampaignById(campaign._id);
}

async function removeCampaignAccount(campaignId, companyId) {
  const deleted = await CampaignAccount.findOneAndDelete({ campaignId, companyId });
  if (!deleted) {
    throw new ApiError(404, 'Company is not associated with this campaign.');
  }
  return getCampaignById(campaignId);
}

async function deleteCampaign(campaignId) {
  const campaign = await Campaign.findByIdAndDelete(campaignId);
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found.');
  }
  await CampaignAccount.deleteMany({ campaignId });
  return { message: 'Campaign deleted successfully.' };
}

module.exports = {
  previewAudience,
  listCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  addCampaignAccounts,
  removeCampaignAccount,
  deleteCampaign,
};
