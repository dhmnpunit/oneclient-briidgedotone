// Payment provider utilities - Dodo only
export const getPaymentProvider = (): 'dodo' => {
  return 'dodo';
};

// Get the payment config - always returns Dodo plans
export const getPaymentConfig = () => {
  const { DODO_PLANS } = require('./dodo-config');
  return DODO_PLANS;
};

// Get the checkout endpoint - always returns Dodo endpoint
export const getCheckoutEndpoint = (): string => {
  return '/api/checkout/dodo';
};