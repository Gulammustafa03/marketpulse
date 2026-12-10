const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Activity, Company } = require('../models');
const { getPointsForEvent, recalculateCompanyIntent } = require('../services/intentScoringService');

async function seedActivities() {
  await connectDB();

  const companies = await Company.find({ isArchived: false });
  if (companies.length === 0) {
    throw new Error('No companies found. Run npm run seed:companies first.');
  }

  const byName = Object.fromEntries(companies.map((c) => [c.name, c]));

  const buildEvents = (companyName, events) => {
    const company = byName[companyName];
    if (!company) return [];
    return events.map((ev) => ({
      companyId: company._id,
      eventType: ev.eventType,
      page: ev.page,
      sessionId: ev.sessionId,
      dedupeKey: `${company._id}:${ev.sessionId}:${ev.eventType}`,
      pointsAwarded: getPointsForEvent(ev.eventType),
      metadata: ev.metadata || {},
      occurredAt: new Date(Date.now() - ev.hoursAgo * 60 * 60 * 1000),
    }));
  };

  // Matches the specification example: ABC Jewellery = 5 + 10 + 20 + 15 + 30 = 80 (High Intent)
  const allEvents = [
    ...buildEvents('ABC Jewellery Pvt. Ltd.', [
      { eventType: 'HOMEPAGE_VISIT', page: '/erp-demo', sessionId: 'sess-abc-001', hoursAgo: 48 },
      { eventType: 'PRODUCT_VISIT', page: '/erp-demo/product', sessionId: 'sess-abc-001', hoursAgo: 47 },
      { eventType: 'PRICING_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-abc-001', hoursAgo: 20 },
      { eventType: 'BROCHURE_DOWNLOAD', page: '/erp-demo/product', sessionId: 'sess-abc-001', hoursAgo: 19 },
      { eventType: 'CONTACT_FORM', page: '/erp-demo/contact', sessionId: 'sess-abc-001', hoursAgo: 18 },
    ]),
    ...buildEvents('Zaveri Heritage Jewels', [
      { eventType: 'HOMEPAGE_VISIT', page: '/erp-demo', sessionId: 'sess-zav-001', hoursAgo: 72 },
      { eventType: 'PRODUCT_VISIT', page: '/erp-demo/product', sessionId: 'sess-zav-001', hoursAgo: 71 },
      { eventType: 'PRICING_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-zav-002', hoursAgo: 24 },
      { eventType: 'REPEATED_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-zav-002', hoursAgo: 24 },
      { eventType: 'BROCHURE_DOWNLOAD', page: '/erp-demo/product', sessionId: 'sess-zav-002', hoursAgo: 23 },
      { eventType: 'CONTACT_FORM', page: '/erp-demo/contact', sessionId: 'sess-zav-002', hoursAgo: 22 },
    ]),
    ...buildEvents('Kundan Gold Craft LLP', [
      { eventType: 'HOMEPAGE_VISIT', page: '/erp-demo', sessionId: 'sess-kun-001', hoursAgo: 40 },
      { eventType: 'PRODUCT_VISIT', page: '/erp-demo/product', sessionId: 'sess-kun-001', hoursAgo: 39 },
      { eventType: 'PRICING_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-kun-002', hoursAgo: 15 },
      { eventType: 'REPEATED_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-kun-002', hoursAgo: 15 },
    ]),
    ...buildEvents('Solitaire Vault Retail', [
      { eventType: 'HOMEPAGE_VISIT', page: '/erp-demo', sessionId: 'sess-sol-001', hoursAgo: 60 },
      { eventType: 'PRODUCT_VISIT', page: '/erp-demo/product', sessionId: 'sess-sol-001', hoursAgo: 59 },
    ]),
    ...buildEvents('Surat Diamond Cutting Co.', [
      { eventType: 'HOMEPAGE_VISIT', page: '/erp-demo', sessionId: 'sess-sur-001', hoursAgo: 30 },
      { eventType: 'PRODUCT_VISIT', page: '/erp-demo/product', sessionId: 'sess-sur-001', hoursAgo: 29 },
      { eventType: 'PRICING_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-sur-002', hoursAgo: 10 },
      { eventType: 'REPEATED_VISIT', page: '/erp-demo/pricing', sessionId: 'sess-sur-002', hoursAgo: 10 },
      { eventType: 'CONTACT_FORM', page: '/erp-demo/contact', sessionId: 'sess-sur-002', hoursAgo: 9 },
    ]),
  ];

  // Clear previously seeded demo sessions for clean deterministic scores, then upsert.
  await Activity.deleteMany({ sessionId: /^sess-/ });

  for (const ev of allEvents) {
    await Activity.findOneAndUpdate(
      { dedupeKey: ev.dedupeKey },
      { $set: ev },
      { upsert: true, new: true }
    );
  }

  for (const company of companies) {
    const count = await Activity.countDocuments({ companyId: company._id });
    if (count > 0) {
      await recalculateCompanyIntent(company._id);
    }
  }

  console.log('[Seed] Visitor activities and recalculated intent scores ensured.');
  await mongoose.disconnect();
}

seedActivities().catch((err) => {
  console.error('[Seed] Activities failed:', err);
  process.exit(1);
});
