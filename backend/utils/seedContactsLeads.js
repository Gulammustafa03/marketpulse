const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Company, Contact, Lead, User } = require('../models');

async function seedContactsLeads() {
  await connectDB();

  const rep = await User.findOne({ email: 'rep@marketpulse.io' });
  const manager = await User.findOne({ email: 'manager@marketpulse.io' });
  const companies = await Company.find({ isArchived: false });

  if (companies.length === 0) {
    throw new Error('No companies found. Run npm run seed:companies first.');
  }

  const byName = Object.fromEntries(companies.map((c) => [c.name, c]));

  const sampleContacts = [
    {
      firstName: 'Rahul',
      lastName: 'Sharma',
      email: 'rahul.sharma@abcjewellery.in',
      phone: '+91 98200 44101',
      designation: 'CEO',
      companyName: 'ABC Jewellery Pvt. Ltd.',
      isPrimary: true,
    },
    {
      firstName: 'Amit',
      lastName: 'Verma',
      email: 'amit.verma@abcjewellery.in',
      phone: '+91 98200 44102',
      designation: 'Marketing Manager',
      companyName: 'ABC Jewellery Pvt. Ltd.',
      isPrimary: false,
    },
    {
      firstName: 'Priya',
      lastName: 'Patel',
      email: 'priya.patel@abcjewellery.in',
      phone: '+91 98200 44103',
      designation: 'IT Manager',
      companyName: 'ABC Jewellery Pvt. Ltd.',
      isPrimary: false,
    },
    {
      firstName: 'Vikram',
      lastName: 'Zaveri',
      email: 'vikram@zaveriheritage.com',
      phone: '+91 98211 55201',
      designation: 'Managing Director',
      companyName: 'Zaveri Heritage Jewels',
      isPrimary: true,
    },
    {
      firstName: 'Meera',
      lastName: 'Rathore',
      email: 'meera@kundangoldcraft.in',
      phone: '+91 98290 33011',
      designation: 'Operations Head',
      companyName: 'Kundan Gold Craft LLP',
      isPrimary: true,
    },
    {
      firstName: 'Devansh',
      lastName: 'Shah',
      email: 'devansh@suratdiamondcut.com',
      phone: '+91 98250 88210',
      designation: 'VP Technology',
      companyName: 'Surat Diamond Cutting Co.',
      isPrimary: true,
    },
  ];

  const contactMap = {};
  for (const c of sampleContacts) {
    const company = byName[c.companyName] || companies[0];
    const doc = await Contact.findOneAndUpdate(
      { email: c.email },
      {
        $setOnInsert: {
          firstName: c.firstName,
          lastName: c.lastName,
          email: c.email,
          phone: c.phone,
          designation: c.designation,
          companyId: company._id,
          isPrimary: c.isPrimary,
          createdBy: manager?._id || rep?._id || null,
        },
      },
      { upsert: true, new: true }
    );
    contactMap[c.email] = doc;
  }

  const sampleLeads = [
    {
      title: 'AureliaERP Enterprise Suite — ABC Jewellery',
      companyName: 'ABC Jewellery Pvt. Ltd.',
      contactEmail: 'rahul.sharma@abcjewellery.in',
      status: 'Proposal',
      estimatedValue: 1850000,
      source: 'Pricing Page Enquiry',
      daysOffset: 2,
      note: 'IT Manager requested multi-branch inventory & RFID tagging demo.',
    },
    {
      title: 'Multi-Factory Manufacturing ERP — Zaveri Heritage',
      companyName: 'Zaveri Heritage Jewels',
      contactEmail: 'vikram@zaveriheritage.com',
      status: 'Negotiation',
      estimatedValue: 2600000,
      source: 'Brochure Download',
      daysOffset: 1,
      note: 'Finalizing annual license pricing for 410 staff across 3 workshops.',
    },
    {
      title: 'Wholesale Karigar Ledger Module — Kundan Gold',
      companyName: 'Kundan Gold Craft LLP',
      contactEmail: 'meera@kundangoldcraft.in',
      status: 'Qualified',
      estimatedValue: 920000,
      source: 'Outbound Demo',
      daysOffset: 4,
      note: 'Evaluated karigar wastage reconciliation workflow.',
    },
    {
      title: 'Diamond Inventory & Grading ERP — Surat Diamond',
      companyName: 'Surat Diamond Cutting Co.',
      contactEmail: 'devansh@suratdiamondcut.com',
      status: 'Contacted',
      estimatedValue: 3200000,
      source: 'Website Visit',
      daysOffset: 3,
      note: 'Discovery call scheduled with VP Technology.',
    },
    {
      title: 'Retail POS Rollout — Solitaire Vault',
      companyName: 'Solitaire Vault Retail',
      contactEmail: null,
      status: 'New',
      estimatedValue: 480000,
      source: 'Campaign Target',
      daysOffset: 5,
      note: 'Initial outreach queued for Surat showroom.',
    },
    {
      title: 'Artisan Workshop ERP — Meenakari Guild',
      companyName: 'Meenakari Artisans Guild',
      contactEmail: null,
      status: 'Converted',
      estimatedValue: 1250000,
      source: 'Referral',
      daysOffset: null,
      note: 'Signed 2-year enterprise contract.',
    },
  ];

  for (const l of sampleLeads) {
    const company = byName[l.companyName] || companies[0];
    const contact = l.contactEmail ? contactMap[l.contactEmail] : null;
    const nextFollowUp =
      l.daysOffset !== null
        ? new Date(Date.now() + l.daysOffset * 24 * 60 * 60 * 1000)
        : null;

    await Lead.findOneAndUpdate(
      { title: l.title },
      {
        $setOnInsert: {
          title: l.title,
          companyId: company._id,
          contactId: contact ? contact._id : null,
          assignedTo: rep ? rep._id : null,
          status: l.status,
          estimatedValue: l.estimatedValue,
          source: l.source,
          nextFollowUp,
          convertedAt: l.status === 'Converted' ? new Date() : null,
          notes: l.note
            ? [{ text: l.note, author: rep?._id || manager?._id, createdAt: new Date() }]
            : [],
          createdBy: manager?._id || rep?._id || null,
        },
      },
      { upsert: true, new: true }
    );
  }

  console.log('[Seed] Sample Contacts and 6-stage Leads ensured.');
  await mongoose.disconnect();
}

seedContactsLeads().catch((err) => {
  console.error('[Seed] Contacts/Leads failed:', err);
  process.exit(1);
});
