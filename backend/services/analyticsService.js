const { Campaign, Company, Contact, Lead, LEAD_STATUSES } = require('../models');

async function getDashboardAnalytics(currentUser) {
  const isSalesRep = currentUser.role === 'Sales Representative';
  const isMarketing = currentUser.role === 'Marketing Manager';

  const companyMatch = { isArchived: false };
  const leadMatch = {};

  if (isSalesRep) {
    companyMatch.assignedTo = currentUser._id;
    leadMatch.assignedTo = currentUser._id;
  }

  let contactFilter = {};
  if (isSalesRep) {
    const repCompanies = await Company.find(companyMatch).select('_id');
    contactFilter = { companyId: { $in: repCompanies.map((c) => c._id) } };
  }

  const [
    companyStats,
    totalContacts,
    leadStats,
    activeCampaigns,
    leadsByStatusRaw,
    companiesByIndustryRaw,
    monthlyLeadsRaw,
    campaignPerformanceRaw,
    highIntentCompanies,
    salesRepPerformanceRaw,
  ] = await Promise.all([
    Company.aggregate([
      { $match: companyMatch },
      {
        $group: {
          _id: null,
          totalCompanies: { $sum: 1 },
          highIntentAccounts: {
            $sum: { $cond: [{ $gte: ['$intentScore', 70] }, 1, 0] },
          },
        },
      },
    ]),
    Contact.countDocuments(contactFilter),
    isMarketing
      ? Promise.resolve([])
      : Lead.aggregate([
          { $match: leadMatch },
          {
            $group: {
              _id: null,
              totalLeads: { $sum: 1 },
              convertedLeads: {
                $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
              },
              revenuePipeline: {
                $sum: {
                  $cond: [
                    { $not: [{ $in: ['$status', ['Converted', 'Lost']] }] },
                    '$estimatedValue',
                    0,
                  ],
                },
              },
            },
          },
        ]),
    isSalesRep ? Promise.resolve(0) : Campaign.countDocuments({ status: 'Active' }),

    // Chart 1: Leads by Status
    isMarketing
      ? Promise.resolve([])
      : Lead.aggregate([
          { $match: leadMatch },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              value: { $sum: '$estimatedValue' },
            },
          },
        ]),

    // Chart 2: Companies by Industry
    Company.aggregate([
      { $match: companyMatch },
      {
        $group: {
          _id: '$industry',
          count: { $sum: 1 },
          avgIntent: { $avg: '$intentScore' },
        },
      },
      { $sort: { count: -1 } },
    ]),

    // Chart 3: Monthly Lead Generation
    isMarketing
      ? Promise.resolve([])
      : Lead.aggregate([
          { $match: leadMatch },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
              leads: { $sum: 1 },
              value: { $sum: '$estimatedValue' },
            },
          },
          { $sort: { _id: 1 } },
        ]),

    // Chart 4: Campaign Performance (hidden from Sales Rep)
    isSalesRep
      ? Promise.resolve([])
      : Campaign.aggregate([
          { $sort: { createdAt: -1 } },
          { $limit: 6 },
          {
            $lookup: {
              from: 'campaignaccounts',
              localField: '_id',
              foreignField: 'campaignId',
              as: 'accounts',
            },
          },
          {
            $lookup: {
              from: 'activities',
              let: { companyIds: '$accounts.companyId' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $in: ['$companyId', '$$companyIds'] },
                        { $eq: ['$eventType', 'CONTACT_FORM'] },
                      ],
                    },
                  },
                },
              ],
              as: 'enquiries',
            },
          },
          {
            $lookup: {
              from: 'leads',
              let: { companyIds: '$accounts.companyId' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $in: ['$companyId', '$$companyIds'] },
                        { $eq: ['$status', 'Converted'] },
                      ],
                    },
                  },
                },
              ],
              as: 'converted',
            },
          },
          {
            $project: {
              name: 1,
              status: 1,
              targetedAccounts: { $size: '$accounts' },
              enquiries: { $size: '$enquiries' },
              convertedLeads: { $size: '$converted' },
            },
          },
        ]),

    // Chart 5: High-Intent Companies
    Company.find({ ...companyMatch, intentScore: { $gte: 40 } })
      .select('name industry location companySize intentScore intentTier status')
      .sort({ intentScore: -1 })
      .limit(8),

    // Chart 6: Sales Representative Performance
    isMarketing
      ? Promise.resolve([])
      : Lead.aggregate([
          { $match: { ...leadMatch, assignedTo: { $ne: null } } },
          {
            $group: {
              _id: '$assignedTo',
              totalLeads: { $sum: 1 },
              convertedLeads: {
                $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
              },
              pipelineValue: {
                $sum: {
                  $cond: [
                    { $not: [{ $in: ['$status', ['Converted', 'Lost']] }] },
                    '$estimatedValue',
                    0,
                  ],
                },
              },
              wonValue: {
                $sum: {
                  $cond: [{ $eq: ['$status', 'Converted'] }, '$estimatedValue', 0],
                },
              },
            },
          },
          {
            $lookup: {
              from: 'users',
              localField: '_id',
              foreignField: '_id',
              as: 'rep',
            },
          },
          { $unwind: '$rep' },
          {
            $project: {
              name: '$rep.name',
              totalLeads: 1,
              convertedLeads: 1,
              pipelineValue: 1,
              wonValue: 1,
            },
          },
          { $sort: { totalLeads: -1 } },
        ]),
  ]);

  const cMetrics = companyStats[0] || { totalCompanies: 0, highIntentAccounts: 0 };
  const lMetrics = leadStats[0] || { totalLeads: 0, convertedLeads: 0, revenuePipeline: 0 };
  const conversionRate =
    lMetrics.totalLeads > 0
      ? Number(((lMetrics.convertedLeads / lMetrics.totalLeads) * 100).toFixed(1))
      : 0;

  const statusMap = Object.fromEntries(leadsByStatusRaw.map((r) => [r._id, r]));
  const leadsByStatus = LEAD_STATUSES.map((stage) => ({
    status: stage,
    count: statusMap[stage]?.count || 0,
    value: statusMap[stage]?.value || 0,
  }));

  const companiesByIndustry = companiesByIndustryRaw.map((row) => ({
    industry: row._id || 'Uncategorized',
    count: row.count,
    avgIntent: Math.round(row.avgIntent || 0),
  }));

  const monthlyLeadGeneration = monthlyLeadsRaw.map((row) => ({
    month: row._id,
    leads: row.leads,
    value: row.value,
  }));

  return {
    scope: currentUser.role,
    metrics: {
      totalCompanies: cMetrics.totalCompanies,
      totalContacts,
      totalLeads: lMetrics.totalLeads,
      highIntentAccounts: cMetrics.highIntentAccounts,
      activeCampaigns,
      convertedLeads: lMetrics.convertedLeads,
      conversionRate,
      revenuePipeline: lMetrics.revenuePipeline,
    },
    charts: {
      leadsByStatus,
      companiesByIndustry,
      monthlyLeadGeneration,
      campaignPerformance: campaignPerformanceRaw,
      highIntentCompanies,
      salesRepPerformance: salesRepPerformanceRaw,
    },
  };
}

module.exports = { getDashboardAnalytics };
