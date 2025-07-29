import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const { userId } = auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body = await req.json();
    const { invitationId } = body;

    if (!invitationId) {
      return NextResponse.json({ error: 'Invitation ID is required' }, { status: 400 });
    }

    // Cancel invitation via Convex
    await convex.mutation(api.clientInvitations.cancelInvitation, {
      invitationId,
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Failed to cancel invitation:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to cancel invitation';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}