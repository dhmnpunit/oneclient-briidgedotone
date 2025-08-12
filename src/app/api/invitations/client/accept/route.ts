import { NextRequest, NextResponse } from 'next/server';
import { createClerkClient } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY
});

export async function POST(req: NextRequest) {
  try {
    // Parse request body
    const body = await req.json();
    const { token, clerkUserId } = body;

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    if (!clerkUserId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Update Clerk user metadata to set client role
    await clerk.users.updateUserMetadata(clerkUserId, {
      unsafeMetadata: {
        role: 'client',
      },
    });

    // Accept invitation via Convex (this will also set the role in Convex)
    await convex.mutation(api.clientInvitations.acceptInvitation, {
      token,
      clerkUserId,
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Failed to accept invitation:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to accept invitation';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}