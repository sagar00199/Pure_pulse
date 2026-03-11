import dotenv from 'dotenv';

dotenv.config();

console.log('\n🔍 PurePulse Google Fit Configuration Check\n');

// Check required environment variables
const requiredEnvVars = [
  { key: 'GOOGLE_FIT_CLIENT_ID', placeholder: 'your_google_client_id_here' },
  { key: 'GOOGLE_FIT_CLIENT_SECRET', placeholder: 'your_google_client_secret_here' },
  { key: 'GOOGLE_FIT_REDIRECT_URI', placeholder: null },
];

let allConfigured = true;

requiredEnvVars.forEach(({ key, placeholder }) => {
  const value = process.env[key];
  const isConfigured = value && value !== placeholder;
  
  if (isConfigured) {
    console.log(`✅ ${key}: Configured`);
  } else {
    console.log(`❌ ${key}: Not configured`);
    allConfigured = false;
  }
});

console.log('\n📋 Configuration Status:');

if (allConfigured) {
  console.log('✅ All Google Fit API credentials are configured!');
  console.log('\n🚀 Next steps:');
  console.log('1. Make sure backend server is running: npm run dev');
  console.log('2. Start frontend: npm run dev (from main directory)');
  console.log('3. Go to Health Metrics tab and test Google Fit connection');
} else {
  console.log('❌ Google Fit API setup incomplete');
  console.log('\n📝 Required setup steps:');
  console.log('1. Go to: https://console.cloud.google.com/');
  console.log('2. Enable Google Fitness API');
  console.log('3. Create OAuth 2.0 credentials');
  console.log('4. Update .env file with CLIENT_ID and CLIENT_SECRET');
  console.log('5. Run this check again: node config-check.js');
}

console.log('\n📖 Full setup guide: ./GOOGLE_SETUP_GUIDE.md\n');