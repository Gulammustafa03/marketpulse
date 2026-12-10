const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Company, Lead, Notification, Task, User } = require('../models');

async function seedTasks() {
  await connectDB();

  const rep = await User.findOne({ email: 'rep@marketpulse.io' });
  const manager = await User.findOne({ email: 'manager@marketpulse.io' });
  const admin = await User.findOne({ email: 'admin@marketpulse.io' });
  const companies = await Company.find({ isArchived: false }).limit(3);
  const leads = await Lead.find().limit(2);

  if (!rep) {
    throw new Error('Demo rep user not found. Run npm run seed:users first.');
  }

  const dayMs = 24 * 60 * 60 * 1000;
  const now = Date.now();

  const tasks = [
    {
      title: 'Send RFID Vault ROI Proposal to ABC Jewellery',
      description: 'Follow up with Priya Patel (IT Manager) after pricing page visits.',
      assignedTo: rep._id,
      createdBy: manager?._id || rep._id,
      companyId: companies[0]?._id || null,
      leadId: leads[0]?._id || null,
      dueDate: new Date(now + 12 * 60 * 60 * 1000),
      priority: 'High',
      status: 'In Progress',
    },
    {
      title: 'Schedule Bullion Rate Hedging Demo — Zaveri Heritage',
      description: 'Coordinate multi-factory walkthrough with Vikram Zaveri.',
      assignedTo: rep._id,
      createdBy: manager?._id || rep._id,
      companyId: companies[1]?._id || null,
      leadId: leads[1]?._id || null,
      dueDate: new Date(now + 2 * dayMs),
      priority: 'High',
      status: 'Pending',
    },
    {
      title: 'Review Karigar Wastage Feedback — Kundan Gold',
      description: 'Verify workshop reconciliation metrics before formal quote.',
      assignedTo: rep._id,
      createdBy: rep._id,
      companyId: companies[2]?._id || null,
      leadId: null,
      dueDate: new Date(now - 2 * dayMs),
      priority: 'Medium',
      status: 'Overdue',
    },
  ];

  for (const t of tasks) {
    await Task.findOneAndUpdate(
      { title: t.title },
      { $setOnInsert: t },
      { upsert: true, new: true }
    );
  }

  const recipients = [rep._id, manager?._id, admin?._id].filter(Boolean);
  for (const recipientId of recipients) {
    await Notification.findOneAndUpdate(
      { recipientId, title: 'High-Intent Account: ABC Jewellery Pvt. Ltd.' },
      {
        $setOnInsert: {
          recipientId,
          type: 'HIGH_INTENT',
          title: 'High-Intent Account: ABC Jewellery Pvt. Ltd.',
          message: 'ABC Jewellery reached Buying Intent Score 80/100 (High Intent).',
          entityType: 'Company',
          entityId: companies[0]?._id || null,
          isRead: false,
        },
      },
      { upsert: true }
    );
  }

  console.log('[Seed] Sample follow-up tasks and initial notifications ensured.');
  await mongoose.disconnect();
}

seedTasks().catch((err) => {
  console.error('[Seed] Tasks/Notifications failed:', err);
  process.exit(1);
});
