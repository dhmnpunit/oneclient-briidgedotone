import { CustomerPortal } from "@polar-sh/nextjs";
import { auth } from '@clerk/nextjs/server';
import { polar } from '../../../lib/polar';

export const GET = CustomerPortal({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  getCustomerId: async (req) => {
    // Get the authenticated user from Clerk
    const { userId } = await auth();
    
    if (!userId) {
      throw new Error('User not authenticated');
    }

    // Find the Polar customer that matches this user
    const customers = await polar.customers.list({
      organizationId: process.env.POLAR_ORGANIZATION_ID!,
    });

    const customer = customers.result?.items?.find(c => 
      c.externalId === userId || 
      (c.metadata && c.metadata.owner_id === userId)
    );

    if (!customer) {
      throw new Error('Customer not found in Polar');
    }

    return customer.id;
  },
  server: 'sandbox' // Use sandbox since we're in development
});