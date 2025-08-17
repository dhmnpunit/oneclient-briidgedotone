import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST() {
  try {
    const { userId } = await auth();
    const user = await currentUser();

    if (!userId || !user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.log('Syncing user:', {
      clerkId: user.id,
      email: user.emailAddresses?.[0]?.emailAddress,
      name: `${user.firstName || ''} ${user.lastName || ''}`.trim()
    });

    // Check if user exists in Convex
    const existingUser = await convex.query(api.users.getUserByClerkId, {
      clerkId: user.id
    });

    if (existingUser) {
      return NextResponse.json({ 
        message: 'User already exists in Convex',
        user: existingUser 
      });
    }

    // Sync user to Convex
    const result = await convex.mutation(api.users.syncUserFromClerk, {
      clerkId: user.id,
      email: user.emailAddresses?.[0]?.emailAddress || '',
      name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      avatar: user.imageUrl,
      // No businessRole - user must subscribe first
    });

    return NextResponse.json({ 
      message: 'User synced successfully',
      userId: result
    });

  } catch (error) {
    console.error('Error syncing user:', error);
    return NextResponse.json(
      { error: 'Failed to sync user' },
      { status: 500 }
    );
  }
}