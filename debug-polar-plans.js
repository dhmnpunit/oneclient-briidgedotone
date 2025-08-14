// Debug script to check POLAR_PLANS configuration
// Manually load env vars from .env.local
const fs = require('fs');
const path = require('path');

// Read .env.local file
const envPath = path.join(__dirname, '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');

// Parse and set environment variables
envContent.split('\n').forEach(line => {
  if (line.trim() && !line.startsWith('#')) {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  }
});

const POLAR_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyPriceId: process.env.POLAR_FREELANCER_MONTHLY_PRICE_ID,
    yearlyPriceId: process.env.POLAR_FREELANCER_YEARLY_PRICE_ID,
    clientLimit: 10,
    features: [
      "Up to 10 clients",
      "Project management", 
      "Invoice generation",
      "Basic client portal",
      "Email support"
    ]
  },
  agency: {
    name: "Agency",
    monthlyPrice: 29,
    yearlyPrice: 300,
    monthlyPriceId: process.env.POLAR_TEAM_MONTHLY_PRICE_ID,
    yearlyPriceId: process.env.POLAR_TEAM_YEARLY_PRICE_ID,
    clientLimit: 15, // per member
    features: [
      "15 clients per team member",
      "Team workspace",
      "Advanced client portal",
      "Project templates", 
      "Priority support"
    ]
  }
};

console.log('Environment Variables:');
console.log('POLAR_FREELANCER_MONTHLY_PRICE_ID:', process.env.POLAR_FREELANCER_MONTHLY_PRICE_ID);
console.log('POLAR_FREELANCER_YEARLY_PRICE_ID:', process.env.POLAR_FREELANCER_YEARLY_PRICE_ID);
console.log('POLAR_TEAM_MONTHLY_PRICE_ID:', process.env.POLAR_TEAM_MONTHLY_PRICE_ID);
console.log('POLAR_TEAM_YEARLY_PRICE_ID:', process.env.POLAR_TEAM_YEARLY_PRICE_ID);

console.log('\nPOLAR_PLANS Configuration:');
console.log('Freelancer Monthly Price ID:', POLAR_PLANS.freelancer.monthlyPriceId);
console.log('Freelancer Yearly Price ID:', POLAR_PLANS.freelancer.yearlyPriceId);
console.log('Agency Monthly Price ID:', POLAR_PLANS.agency.monthlyPriceId);
console.log('Agency Yearly Price ID:', POLAR_PLANS.agency.yearlyPriceId);