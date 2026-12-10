const { execSync } = require('child_process');
const path = require('path');

const scripts = [
  'utils/seedUsers.js',
  'utils/seedCompanies.js',
  'utils/seedContactsLeads.js',
  'utils/seedActivities.js',
  'utils/seedCampaigns.js',
  'utils/seedTasks.js',
];

const backendRoot = path.join(__dirname, '..');

console.log('[SeedAll] Running complete MarketPulse database seed sequence...');
for (const script of scripts) {
  console.log(`\n[SeedAll] -> ${script}`);
  execSync(`node ${script}`, { cwd: backendRoot, stdio: 'inherit' });
}
console.log('\n[SeedAll] All collections seeded successfully.');
