import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { validateEvent, WebhookVerificationError } from '@polar-sh/sdk/webhooks';

// Helper function to call Convex mutations via HTTP
async function callConvexMutation(functionName: string, args: any) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    throw new Error('NEXT_PUBLIC_CONVEX_URL is not set');
  }
  
  // Use the correct Convex HTTP API format
  const url = `${convexUrl}/api/mutation`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Convex-Client': 'webhook-client-0.1.0',
    },
    body: JSON.stringify({
      path: functionName,
      args: args,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Convex API response:', response.status, errorText);
    throw new Error(`Convex mutation failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  return result;
}

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const headerPayload = await headers();
    
    // Convert headers to plain object for Polar SDK
    const headersObj: Record<string, string> = {};
    headerPayload.forEach((value, key) => {
      headersObj[key] = value;
    });

    // Use Polar's official webhook validation
    let event;
    try {
      event = validateEvent(
        body,
        headersObj,
        process.env.POLAR_WEBHOOK_SECRET!
      );
    } catch (error) {
      if (error instanceof WebhookVerificationError) {
        console.error('Polar webhook signature verification failed:', error.message);
        return NextResponse.json(
          { error: 'Invalid webhook signature' },
          { status: 401 }
        );
      }
      console.error('Webhook validation error:', error);
      return NextResponse.json(
        { error: 'Webhook validation failed' },
        { status: 400 }
      );
    }

    // Webhook received and verified

    // Process the event using Convex via HTTP
    try {

      const result = await callConvexMutation('polarWebhooks.processWebhookEvent', {
        eventType: event.type || 'unknown',
        eventId: `webhook_${Date.now()}`,
        eventData: event,
      });

      // Webhook processed successfully

      return NextResponse.json({ 
        received: true, 
        processed: true,
        result: result
      });
    } catch (convexError) {
      console.error('Convex mutation failed:', convexError);
      console.error('Event data:', JSON.stringify(event, null, 2));
      return NextResponse.json(
        { error: 'Event processing failed', details: String(convexError) },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('General webhook processing failed:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed', details: String(error) },
      { status: 500 }
    );
  }
}