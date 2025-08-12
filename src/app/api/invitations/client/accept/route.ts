import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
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
    const { token } = body;

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    // Update Clerk user metadata to set client role
    await clerkClient.users.updateUserMetadata(userId, {
      unsafeMetadata: {
        role: 'client',
      },
    });

    // Accept invitation via Convex (this will also set the role in Convex)
    await convex.mutation(api.clientInvitations.acceptInvitation, {
      token,
      clerkUserId: userId,
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Failed to accept invitation:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to accept invitation';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}