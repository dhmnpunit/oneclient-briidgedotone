// Simple feature flag system for payment provider switching
export const useFeatureFlag = (flag: string): boolean => {
  switch (flag) {
    case 'ENABLE_DODO_PAYMENTS':
      return process.env.ENABLE_DODO_PAYMENTS === 'true';
    default:
      return false;
  }
};

// Get the current payment provider based on feature flag
export const getPaymentProvider = (): 'polar' | 'dodo' => {
  return useFeatureFlag('ENABLE_DODO_PAYMENTS') ? 'dodo' : 'polar';
};

// Get the appropriate config based on current provider
export const getPaymentConfig = () => {
  const provider = getPaymentProvider();
  
  if (provider === 'dodo') {
    const { DODO_PLANS } = require('./dodo-config');
    return DODO_PLANS;
  } else {
    const { POLAR_PLANS } = require('./polar-config');
    return POLAR_PLANS;
  }
};

// Get the appropriate checkout endpoint
export const getCheckoutEndpoint = (): string => {
  const provider = getPaymentProvider();
  return `/api/checkout/${provider}`;
};