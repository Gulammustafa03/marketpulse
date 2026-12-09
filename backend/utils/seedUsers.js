const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { User } = require('../models');

const DEMO_USERS = [
  {
    name: 'Aarav Mehta',
    email: 'admin@marketpulse.io',
    role: 'Admin',
    department: 'Platform Operations',
    phone: '+91 98201 11001',
  },
  {
    name: 'Neha Kapoor',
    email: 'manager@marketpulse.io',
    role: 'Sales Manager',
    department: 'Enterprise Sales',
    phone: '+91 98201 11002',
  },
  {
    name: 'Rohan Desai',
    email: 'rep@marketpulse.io',
    role: 'Sales Representative',
    department: 'West India Accounts',
    phone: '+91 98201 11003',
  },
  {
    name: 'Kavya Nair',
    email: 'marketing@marketpulse.io',
    role: 'Marketing Manager',
    department: 'Demand Generation',
    phone: '+91 98201 11004',
  },
];

async function seedUsers() {
  await connectDB();
  const defaultPasswordHash = await bcrypt.hash('MarketPulse@123', 10);

  for (const demo of DEMO_USERS) {
    await User.findOneAndUpdate(
      { email: demo.email },
      {
        $setOnInsert: {
          ...demo,
          passwordHash: defaultPasswordHash,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
  }

  console.log('[Seed] Role demo accounts ensured (password: MarketPulse@123).');
  await mongoose.disconnect();
}

seedUsers().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
