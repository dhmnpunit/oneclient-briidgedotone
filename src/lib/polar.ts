import { Polar } from "@polar-sh/sdk";

// Initialize Polar API client
// Use sandbox environment if specified
const polar = new Polar({
  server: process.env.POLAR_ENVIRONMENT === 'sandbox' ? 'sandbox' : 'production',
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
});

export { polar };