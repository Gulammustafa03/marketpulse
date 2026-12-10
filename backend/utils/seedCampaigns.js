const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Campaign, CampaignAccount, Company, User } = require('../models');

async function seedCampaigns() {
  await connectDB();

  const marketer =
    (await User.findOne({ email: 'marketing@marketpulse.io' })) ||
    (await User.findOne({ role: 'Admin' }));

  if (!marketer) {
    throw new Error('No Marketing Manager or Admin user found. Run npm run seed:users first.');
  }

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const specs = [
    {
      name: 'Jewellery ERP High-Intent India Push',
      description:
        'ABM outreach targeting Medium & Large jewellery businesses in India with Intent Score >= 60.',
      targetIndustry: 'Jewellery',
      targetLocation: 'India',
      targetCompanySizes: ['Medium', 'Large'],
      minIntentScore: 60,
      startDate: new Date(now - 7 * dayMs),
      endDate: new Date(now + 23 * dayMs),
      status: 'Active',
    },
    {
      name: 'Surat & Jaipur Manufacturing Modernization',
      description: 'Targeted Karigar & RFID Vault ERP campaign for regional manufacturing clusters.',
      targetIndustry: 'Manufacturing',
      targetLocation: 'India',
      targetCompanySizes: ['Medium', 'Large'],
      minIntentScore: 40,
      startDate: new Date(now - 30 * dayMs),
      endDate: new Date(now - 2 * dayMs),
      status: 'Completed',
    },
  ];

  for (const spec of specs) {
    const campaign = await Campaign.findOneAndUpdate(
      { name: spec.name },
      {
        $setOnInsert: {
          ...spec,
          createdBy: marketer._id,
        },
      },
      { upsert: true, new: true }
    );

    const matchedCompanies = await Company.find({
      isArchived: false,
      industry: new RegExp(spec.targetIndustry, 'i'),
      location: new RegExp(spec.targetLocation, 'i'),
      companySize: { $in: spec.targetCompanySizes },
      intentScore: { $gte: spec.minIntentScore },
    }).select('_id');

    for (const co of matchedCompanies) {
      await CampaignAccount.findOneAndUpdate(
        { campaignId: campaign._id, companyId: co._id },
        { $setOnInsert: { campaignId: campaign._id, companyId: co._id, engagementStatus: 'Targeted' } },
        { upsert: true }
      );
    }
  }

  console.log('[Seed] Sample ABM Campaigns and targeted accounts ensured.');
  await mongoose.disconnect();
}

seedCampaigns().catch((err) => {
  console.error('[Seed] Campaigns failed:', err);
  process.exit(1);
});
