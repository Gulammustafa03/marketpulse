const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Activity, Company } = require('../models');

async function seedActivities() {
  await connectDB();

  const companies = await Company.find({ isArchived: false });
  if (companies.length === 0) {
    throw new Error('No companies found. Run npm run seed:companies first.');
  }

  const byName = Object.fromEntries(companies.map((c) => [c.name, c]));
  const abc = byName['ABC Jewellery Pvt. Ltd.'] || companies[0];
  const zaveri = byName['Zaveri Heritage Jewels'] || companies[1] || companies[0];

  const baseEvents = [
    {
      companyId: abc._id,
      eventType: 'HOMEPAGE_VISIT',
      page: '/erp-demo',
      sessionId: 'sess-abc-001',
      dedupeKey: `${abc._id}:sess-abc-001:HOMEPAGE_VISIT`,
      metadata: { source: 'Direct' },
      hoursAgo: 48,
    },
    {
      companyId: abc._id,
      eventType: 'PRODUCT_VISIT',
      page: '/erp-demo/product',
      sessionId: 'sess-abc-001',
      dedupeKey: `${abc._id}:sess-abc-001:PRODUCT_VISIT`,
      metadata: { section: 'Karigar & RFID Ledger' },
      hoursAgo: 47,
    },
    {
      companyId: abc._id,
      eventType: 'PRICING_VISIT',
      page: '/erp-demo/pricing',
      sessionId: 'sess-abc-002',
      dedupeKey: `${abc._id}:sess-abc-002:PRICING_VISIT`,
      metadata: { planViewed: 'Enterprise' },
      hoursAgo: 20,
    },
    {
      companyId: abc._id,
      eventType: 'REPEATED_VISIT',
      page: '/erp-demo/pricing',
      sessionId: 'sess-abc-002',
      dedupeKey: `${abc._id}:sess-abc-002:REPEATED_VISIT`,
      metadata: { trigger: 'Returning session detected' },
      hoursAgo: 20,
    },
    {
      companyId: abc._id,
      eventType: 'BROCHURE_DOWNLOAD',
      page: '/erp-demo/product',
      sessionId: 'sess-abc-002',
      dedupeKey: `${abc._id}:sess-abc-002:BROCHURE_DOWNLOAD`,
      metadata: { asset: 'AureliaERP-Jewellery-Suite-Brochure.txt' },
      hoursAgo: 19,
    },
    {
      companyId: abc._id,
      eventType: 'CONTACT_FORM',
      page: '/erp-demo/contact',
      sessionId: 'sess-abc-002',
      dedupeKey: `${abc._id}:sess-abc-002:CONTACT_FORM`,
      metadata: { contactName: 'Priya Patel', topic: 'Multi-branch ERP demo' },
      hoursAgo: 18,
    },
    {
      companyId: zaveri._id,
      eventType: 'PRICING_VISIT',
      page: '/erp-demo/pricing',
      sessionId: 'sess-zav-001',
      dedupeKey: `${zaveri._id}:sess-zav-001:PRICING_VISIT`,
      metadata: { planViewed: 'Bullion Group' },
      hoursAgo: 12,
    },
  ];

  for (const ev of baseEvents) {
    await Activity.findOneAndUpdate(
      { dedupeKey: ev.dedupeKey },
      {
        $setOnInsert: {
          companyId: ev.companyId,
          eventType: ev.eventType,
          page: ev.page,
          sessionId: ev.sessionId,
          dedupeKey: ev.dedupeKey,
          metadata: ev.metadata,
          occurredAt: new Date(Date.now() - ev.hoursAgo * 60 * 60 * 1000),
        },
      },
      { upsert: true, new: true }
    );
  }

  console.log('[Seed] Sample visitor activities ensured.');
  await mongoose.disconnect();
}

seedActivities().catch((err) => {
  console.error('[Seed] Activities failed:', err);
  process.exit(1);
});
