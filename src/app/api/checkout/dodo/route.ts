import { NextResponse } from 'next/server';
import { dodo } from '../../../../lib/dodo';
import { auth } from '@clerk/nextjs/server';

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { productId, planType } = await req.json();

    if (!productId || !planType) {
      return NextResponse.json({ error: 'Missing productId or planType' }, { status: 400 });
    }

    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    // Create subscription with Dodo (includes 3-day free trial)
    const subscription = await dodo.subscriptions.create({
      billing: {
        city: 'New York',
        country: 'US',
        state: 'NY',
        street: '123 Main St',
        zipcode: '10001'
      },
      customer: {
        email: 'temp@email.com', // Will be updated by webhook
        name: 'Temp User'
      },
      product_id: productId,
      payment_link: true,
      return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success&provider=dodo`,
      quantity: 1,
      metadata: {
        owner_id: userId,
        plan_type: planType,
        source: 'oneclient_app'
      }
    });

    return NextResponse.json({ 
      checkoutUrl: subscription.payment_link,
      subscriptionId: subscription.subscription_id 
    });

  } catch (error) {
    console.error('Dodo checkout creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}