const { Activity, Company } = require('../models');
const ApiError = require('../utils/ApiError');
const { getRoleRecipientIds, notifyUsers } = require('./notificationService');

const EVENT_SCORE_RULES = {
  HOMEPAGE_VISIT: 5,
  PRODUCT_VISIT: 10,
  PRICING_VISIT: 20,
  BROCHURE_DOWNLOAD: 15,
  CONTACT_FORM: 30,
  REPEATED_VISIT: 10,
};

const BREAKDOWN_FIELD_MAP = {
  HOMEPAGE_VISIT: 'homepageVisit',
  PRODUCT_VISIT: 'productVisit',
  PRICING_VISIT: 'pricingVisit',
  BROCHURE_DOWNLOAD: 'brochureDownload',
  CONTACT_FORM: 'contactForm',
  REPEATED_VISIT: 'repeatedVisit',
};

function getPointsForEvent(eventType) {
  return EVENT_SCORE_RULES[eventType] || 0;
}

function classifyIntentScore(score) {
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

/**
 * Recomputes a company's normalized (0-100) buying intent score, tier, and breakdown
 * directly from persisted Activity documents.
 */
async function recalculateCompanyIntent(companyId) {
  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Company not found for intent recalculation.');
  }

  const activities = await Activity.find({ companyId: company._id }).select(
    'eventType pointsAwarded'
  );

  const breakdown = {
    homepageVisit: 0,
    productVisit: 0,
    pricingVisit: 0,
    brochureDownload: 0,
    contactForm: 0,
    repeatedVisit: 0,
  };

  let rawTotal = 0;

  for (const act of activities) {
    const pts = act.pointsAwarded > 0 ? act.pointsAwarded : getPointsForEvent(act.eventType);
    rawTotal += pts;
    const key = BREAKDOWN_FIELD_MAP[act.eventType];
    if (key) {
      breakdown[key] += pts;
    }
  }

  const previousScore = company.intentScore || 0;
  const normalizedScore = Math.min(100, rawTotal);
  const intentTier = classifyIntentScore(normalizedScore);

  company.intentScore = normalizedScore;
  company.intentTier = intentTier;
  company.scoreBreakdown = breakdown;
  await company.save();

  if (previousScore < 70 && normalizedScore >= 70) {
    const managerAdminIds = await getRoleRecipientIds(['Admin', 'Sales Manager']);
    await notifyUsers({
      recipientIds: [company.assignedTo, ...managerAdminIds],
      type: 'HIGH_INTENT',
      title: `High-Intent Account: ${company.name}`,
      message: `${company.name} crossed into High Buying Intent (${normalizedScore}/100).`,
      entityType: 'Company',
      entityId: company._id,
    });
  }

  return {
    companyId: company._id,
    rawTotal,
    intentScore: normalizedScore,
    intentTier,
    scoreBreakdown: breakdown,
    activityCount: activities.length,
  };
}

module.exports = {
  EVENT_SCORE_RULES,
  getPointsForEvent,
  classifyIntentScore,
  recalculateCompanyIntent,
};
