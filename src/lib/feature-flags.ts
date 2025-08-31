// Simple feature flag system for payment provider switching
export const useFeatureFlag = (flag: string): boolean => {
  switch (flag) {
    case 'ENABLE_DODO_PAYMENTS':
      // Use public env var for client-side, regular env var for server-side
      return (typeof window !== 'undefined' ? 
        process.env.NEXT_PUBLIC_ENABLE_DODO_PAYMENTS === 'true' : 
        process.env.ENABLE_DODO_PAYMENTS === 'true');
    default:
      return false;
  }
};

// Get the current payment provider - now always dodo
export const getPaymentProvider = (): 'dodo' => {
  return 'dodo';
};

// Get the payment config - now always dodo
export const getPaymentConfig = () => {
  const { DODO_PLANS } = require('./dodo-config');
  return DODO_PLANS;
};

// Get the checkout endpoint - now always dodo
export const getCheckoutEndpoint = (): string => {
  return '/api/checkout/dodo';
};