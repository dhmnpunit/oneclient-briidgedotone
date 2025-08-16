import { NextResponse } from 'next/server';
import { polar } from '../../../../lib/polar';
import { auth, clerkClient } from '@clerk/nextjs/server';

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { priceId, planType } = await req.json();

    if (!priceId || !planType) {
      return NextResponse.json({ error: 'Missing priceId or planType' }, { status: 400 });
    }

    // Support all plan types
    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    // Determine user role based on plan type
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';

    // Create checkout session with Polar
    const checkoutSession = await polar.checkouts.create({
      products: [priceId],
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success&setup=complete`,
      cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?checkout=cancelled`,
      metadata: {
        owner_id: userId,
        plan_type: planType,
        user_role: userRole,
      },
    });

    return NextResponse.json({ 
      checkoutUrl: checkoutSession.url,
      checkoutId: checkoutSession.id 
    });

  } catch (error) {
    console.error('Checkout creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}