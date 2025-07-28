import { NextRequest, NextResponse } from 'next/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function GET(req: NextRequest) {
  try {
    // Get token from URL params
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    // Validate token via Convex
    const result = await convex.query(api.clientInvitations.validateInvitationToken, {
      token,
    });

    if (!result.valid) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      invitation: result.invitation,
    });

  } catch (error) {
    console.error('Failed to validate invitation token:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to validate token';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}