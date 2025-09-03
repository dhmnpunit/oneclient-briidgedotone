import { NextResponse } from 'next/server';
import { dodo } from '../../../../lib/dodo';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../convex/_generated/api';

// Initialize Convex client for server-side operations
const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST() {
  try {
    const { userId } = await auth();
    const user = await currentUser();
    
    if (!userId || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get subscription details from our database
    const subscriptionDetails = await convex.query(api.subscriptions.getSubscriptionDetails, {
      ownerId: userId
    });

    console.log('Subscription details for user', userId, ':', subscriptionDetails);

    if (!subscriptionDetails) {
      return NextResponse.json({ 
        error: 'No subscription found for this user' 
      }, { status: 404 });
    }

    if (!subscriptionDetails.dodoCustomerId) {
      return NextResponse.json({ 
        error: 'No customer ID found in subscription' 
      }, { status: 404 });
    }

    // Create customer portal session with Dodo
    const customerPortalSession = await dodo.customers.createCustomerPortalSession({
      customer_id: subscriptionDetails.dodoCustomerId,
      return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/agency-owner/settings`
    });

    return NextResponse.json({ 
      portalUrl: customerPortalSession.url 
    });

  } catch (error) {
    console.error('Customer portal creation error:', error);
    
    // More specific error handling
    if (error instanceof Error) {
      if (error.message.includes('customer not found')) {
        return NextResponse.json({ 
          error: 'Customer not found in billing system' 
        }, { status: 404 });
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to create customer portal session' },
      { status: 500 }
    );
  }
}