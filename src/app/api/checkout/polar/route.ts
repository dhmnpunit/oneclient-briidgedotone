import { NextResponse } from 'next/server';
import { polar } from '../../../../lib/polar';
import { auth } from '@clerk/nextjs/server';

export async function POST(req: Request) {
  try {
    console.log('=== Checkout API Called ===');
    
    const { userId } = await auth();
    console.log('User ID:', userId);
    
    if (!userId) {
      console.log('❌ No user ID found');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requestBody = await req.json();
    console.log('Request body:', requestBody);
    
    const { priceId, planType } = requestBody;
    console.log('Extracted:', { priceId, planType });

    if (!priceId || !planType) {
      console.log('❌ Missing required fields:', { priceId: !!priceId, planType: !!planType });
      return NextResponse.json({ error: 'Missing priceId or planType' }, { status: 400 });
    }

    // Create checkout session with Polar
    console.log('Creating checkout with:', {
      products: [priceId],
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success`,
      metadata: {
        owner_id: userId,
        plan_type: planType,
      },
    });

    const checkoutSession = await polar.checkouts.create({
      products: [priceId],
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success`,
      metadata: {
        owner_id: userId,
        plan_type: planType,
      },
    });

    console.log('Checkout session created:', checkoutSession);

    return NextResponse.json({ 
      checkoutUrl: checkoutSession.url,
      checkoutId: checkoutSession.id 
    });

  } catch (error) {
    console.error('Checkout creation error:', error);
    console.error('Error details:', {
      message: error.message,
      status: error.status,
      response: error.response?.data || error.response,
      stack: error.stack
    });
    return NextResponse.json(
      { 
        error: 'Failed to create checkout session',
        details: error.message,
        status: error.status 
      },
      { status: 500 }
    );
  }
}