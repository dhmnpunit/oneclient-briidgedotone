import DodoPayments from 'dodopayments';

// Initialize Dodo API client
// Note: Dodo uses single API key (bearerToken) instead of separate pub/secret keys
const dodo = new DodoPayments({
  bearerToken: process.env.DODO_API_KEY!,
  environment: process.env.DODO_ENVIRONMENT === 'test' ? 'test_mode' : 'live_mode',
});

export { dodo };