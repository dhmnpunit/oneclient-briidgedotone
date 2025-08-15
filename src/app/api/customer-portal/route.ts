import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { polar } from '../../../lib/polar';

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get customer ID from Polar - we need to find the customer by metadata or external_id
    // Since we store the OneClient user ID as external_id when creating customers
    const customers = await polar.customers.list({
      organizationId: process.env.POLAR_ORGANIZATION_ID!,
    });

    // Find the customer that matches this user
    const customer = customers.result?.items?.find(c => 
      c.externalId === userId || 
      (c.metadata && c.metadata.owner_id === userId)
    );

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Create customer portal session
    const session = await polar.customerSessions.create({
      customerId: customer.id,
    });

    return NextResponse.json({ 
      url: session.customerPortalUrl 
    });

  } catch (error) {
    console.error('Customer portal error:', error);
    return NextResponse.json(
      { error: 'Failed to create customer portal session' },
      { status: 500 }
    );
  }
}