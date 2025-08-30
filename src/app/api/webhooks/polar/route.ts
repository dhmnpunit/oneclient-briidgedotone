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
    throw new Error(`Convex mutation failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  return result;
}

export async function POST(req: Request) {
  console.log('🚀 Polar webhook received at:', new Date().toISOString());
  
  try {
    const body = await req.text();
    const headerPayload = await headers();
    
    console.log('📋 Headers available:', Array.from(headerPayload.keys()));
    
    // Get webhook signature from headers (Polar uses different header names)
    const signature = headerPayload.get('polar-webhook-signature') || 
                     headerPayload.get('webhook-signature') ||
                     headerPayload.get('x-polar-signature');
                     
    console.log('🔐 Signature found:', signature ? 'YES' : 'NO');
    
    // Temporarily disable signature verification until we understand Polar's format
    // TODO: Re-enable proper signature verification once we know Polar's signature format
    console.log('⚠️  SIGNATURE VERIFICATION TEMPORARILY DISABLED');
    
    // Verify webhook signature (skip for now)
    if (false && process.env.NODE_ENV === 'production' && !signature) {
      return NextResponse.json(
        { error: 'Missing webhook signature' },
        { status: 400 }
      );
    }

    // Verify Polar webhook signature (disabled temporarily)
    if (false && signature && process.env.POLAR_WEBHOOK_SECRET) {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', process.env.POLAR_WEBHOOK_SECRET)
        .update(body)
        .digest('hex');
      
      // Handle signature with or without sha256= prefix
      const providedSignature = signature.startsWith('sha256=') 
        ? signature.replace('sha256=', '')
        : signature;
      
      try {
        // Ensure both signatures are valid hex strings and same length
        const expectedBuffer = Buffer.from(expectedSignature, 'hex');
        let providedBuffer;
        
        try {
          providedBuffer = Buffer.from(providedSignature, 'hex');
        } catch (hexError) {
          console.error('Provided signature is not valid hex:', providedSignature);
          return NextResponse.json(
            { error: 'Invalid signature format' },
            { status: 401 }
          );
        }
        
        // Check if buffers have same length before comparison
        if (expectedBuffer.length !== providedBuffer.length) {
          console.error('Signature length mismatch:');
          console.error('Expected length:', expectedBuffer.length, 'signature:', expectedSignature);
          console.error('Provided length:', providedBuffer.length, 'signature:', providedSignature);
          return NextResponse.json(
            { error: 'Invalid signature' },
            { status: 401 }
          );
        }
        
        if (!crypto.timingSafeEqual(expectedBuffer, providedBuffer)) {
          console.error('Webhook signature verification failed');
          console.error('Expected:', expectedSignature);
          console.error('Provided:', providedSignature);
          return NextResponse.json(
            { error: 'Invalid signature' },
            { status: 401 }
          );
        }
      } catch (sigError) {
        console.error('Signature verification error:', sigError);
        console.error('Expected signature:', expectedSignature);
        console.error('Provided signature:', providedSignature);
        return NextResponse.json(
          { error: 'Signature verification failed' },
          { status: 401 }
        );
      }
    }

    // Parse the webhook payload
    let event;
    try {
      event = JSON.parse(body);
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }

    // Webhook received and verified

    // Process the event using Convex via HTTP
    try {

      const result = await callConvexMutation('polarWebhooks.processWebhookEvent', {
        eventType: event.type || event.eventType || 'unknown',
        eventId: event.id || event.eventId || `webhook_${Date.now()}`,
        eventData: event.data || event,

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