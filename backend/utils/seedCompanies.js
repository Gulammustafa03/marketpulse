const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Company, User } = require('../models');

const SAMPLE_COMPANIES = [
  {
    name: 'ABC Jewellery Pvt. Ltd.',
    website: 'https://abcjewellery.in',
    industry: 'Jewellery',
    location: 'Mumbai, India',
    employeeCount: 320,
    annualRevenue: 145000000,
    companySize: 'Large',
    status: 'Prospect',
    intentScore: 80,
    intentTier: 'High',
  },
  {
    name: 'Zaveri Heritage Jewels',
    website: 'https://zaveriheritage.com',
    industry: 'Jewellery Manufacturing',
    location: 'Mumbai, India',
    employeeCount: 410,
    annualRevenue: 210000000,
    companySize: 'Large',
    status: 'Prospect',
    intentScore: 85,
    intentTier: 'High',
  },
  {
    name: 'Kundan Gold Craft LLP',
    website: 'https://kundangoldcraft.in',
    industry: 'Jewellery Wholesale',
    location: 'Jaipur, India',
    employeeCount: 115,
    annualRevenue: 62000000,
    companySize: 'Medium',
    status: 'Prospect',
    intentScore: 55,
    intentTier: 'Medium',
  },
  {
    name: 'Solitaire Vault Retail',
    website: 'https://solitairevault.co.in',
    industry: 'Jewellery Retail',
    location: 'Surat, India',
    employeeCount: 38,
    annualRevenue: 24000000,
    companySize: 'Small',
    status: 'Prospect',
    intentScore: 25,
    intentTier: 'Low',
  },
  {
    name: 'Meenakari Artisans Guild',
    website: 'https://meenakariartisans.in',
    industry: 'Jewellery Manufacturing',
    location: 'Jaipur, India',
    employeeCount: 180,
    annualRevenue: 78000000,
    companySize: 'Medium',
    status: 'Customer',
    intentScore: 72,
    intentTier: 'High',
  },
  {
    name: 'Deccan Bullion & Ornaments',
    website: 'https://deccanbullion.com',
    industry: 'Jewellery Wholesale',
    location: 'Hyderabad, India',
    employeeCount: 265,
    annualRevenue: 165000000,
    companySize: 'Large',
    status: 'Prospect',
    intentScore: 65,
    intentTier: 'Medium',
  },
  {
    name: 'Malabar Crown Retailers',
    website: 'https://malabarcrown.in',
    industry: 'Jewellery Retail',
    location: 'Chennai, India',
    employeeCount: 140,
    annualRevenue: 94000000,
    companySize: 'Medium',
    status: 'Customer',
    intentScore: 45,
    intentTier: 'Medium',
  },
  {
    name: 'Surat Diamond Cutting Co.',
    website: 'https://suratdiamondcut.com',
    industry: 'Diamond Processing',
    location: 'Surat, India',
    employeeCount: 520,
    annualRevenue: 310000000,
    companySize: 'Large',
    status: 'Prospect',
    intentScore: 75,
    intentTier: 'High',
  },
];

async function seedCompanies() {
  await connectDB();

  const rep = await User.findOne({ email: 'rep@marketpulse.io' });
  const admin = await User.findOne({ email: 'admin@marketpulse.io' });

  for (const item of SAMPLE_COMPANIES) {
    await Company.findOneAndUpdate(
      { name: item.name },
      {
        $setOnInsert: {
          ...item,
          assignedTo: rep ? rep._id : null,
          createdBy: admin ? admin._id : null,
        },
      },
      { upsert: true, new: true }
    );
  }

  console.log('[Seed] Sample Jewellery ERP target companies ensured.');
  await mongoose.disconnect();
}

seedCompanies().catch((err) => {
  console.error('[Seed] Companies failed:', err);
  process.exit(1);
});
