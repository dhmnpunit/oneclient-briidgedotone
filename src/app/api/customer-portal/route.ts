import { CustomerPortal } from "@polar-sh/nextjs";
import { auth } from '@clerk/nextjs/server';
import { createClerkClient } from '@clerk/nextjs/server';
import { polar } from '../../../lib/polar';

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY!,
});

export const GET = CustomerPortal({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  getCustomerId: async (req) => {
    // Get the authenticated user from Clerk
    const { userId } = await auth();
    
    if (!userId) {
      throw new Error('User not authenticated');
    }

    // Get user's email from Clerk
    const user = await clerkClient.users.getUser(userId);
    const userEmail = user.primaryEmailAddress?.emailAddress;

    if (!userEmail) {
      throw new Error('User email not found');
    }

    console.log('Looking for user email:', userEmail);

    // Find the Polar customer that matches this user's email
    const customers = await polar.customers.list({
      organizationId: process.env.POLAR_ORGANIZATION_ID!,
    });

    const customer = customers.result?.items?.find(c => 
      c.email.toLowerCase() === userEmail.toLowerCase()
    );

    console.log('Matched customer:', customer ? customer.id : 'NOT FOUND');

    if (!customer) {
      throw new Error(`Customer not found in Polar for email: ${userEmail}`);
    }

    return customer.id;
  },
  server: 'sandbox' // Use sandbox since we're in development
});