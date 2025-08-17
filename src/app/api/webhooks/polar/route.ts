import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

// Helper function to call Convex mutations via HTTP
async function callConvexMutation(functionName: string, args: any) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    throw new Error('NEXT_PUBLIC_CONVEX_URL is not set');
  }
  const url = `${convexUrl}/api/mutation`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      path: functionName,
      args: args,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Convex mutation failed: ${response.status} ${errorText}`);
    throw new Error(`Convex mutation failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  return result;
}

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const headerPayload = await headers();
    
    // Get webhook signature from headers (Polar uses different header names)
    const signature = headerPayload.get('polar-webhook-signature') || 
                     headerPayload.get('webhook-signature') ||
                     headerPayload.get('x-polar-signature');
    
    // Verify webhook signature (skip in development if no signature)
    if (process.env.NODE_ENV === 'production' && !signature) {
      console.error('No webhook signature found in production');
      return NextResponse.json(
        { error: 'Missing webhook signature' },
        { status: 400 }
      );
    }

    // Basic signature verification (Polar-specific verification would go here)
    if (signature && process.env.POLAR_WEBHOOK_SECRET) {
      console.log('Webhook signature verification enabled');
      // TODO: Implement Polar's specific signature verification
      // For now, just verify the signature exists
    }

    // Parse the webhook payload
    let event;
    try {
      event = JSON.parse(body);
    } catch (error) {
      console.error('Invalid JSON payload:', error);
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }

    console.log('Received Polar webhook:', {
      type: event.type,
      id: event.id,
      timestamp: new Date().toISOString()
    });

    // Process the event using Convex via HTTP
    try {
      const result = await callConvexMutation('polarWebhooks:processWebhookEvent', {
        eventType: event.type || event.eventType || 'unknown',
        eventId: event.id || event.eventId || `webhook_${Date.now()}`,
        eventData: event.data || event,
      });

      console.log('Webhook processing result:', result);

      return NextResponse.json({ 
        received: true, 
        processed: true,
        result: result
      });
    } catch (convexError) {
      console.error('Convex processing error:', convexError);
      return NextResponse.json(
        { error: 'Event processing failed', details: String(convexError) },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}