import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  try {
    console.log('=== TEAM INVITATION ACCEPTANCE ===');
    
    // Check authentication
    const user = await currentUser();
    const { userId } = auth();
    
    const authenticatedUserId = userId || user?.id;
    
    console.log('Accept invitation auth:', { userId, userEmail: user?.emailAddresses?.[0]?.emailAddress });
    
    if (!authenticatedUserId) {
      console.log('No authenticated user found');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const { token } = await req.json();
    
    console.log('Accept invitation token:', token);
    
    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    // Accept invitation using Convex
    const result = await convex.mutation(api.agencyInvitations.acceptAgencyInvitation, {
      token,
      userId: authenticatedUserId,
      userEmail: user?.emailAddresses?.[0]?.emailAddress || '',
      userName: user?.firstName && user?.lastName 
        ? `${user.firstName} ${user.lastName}` 
        : ''
    });

    return NextResponse.json({ 
      success: true, 
      agencyId: result.agencyId,
      redirectTo: '/agency-member/dashboard'
    });

  } catch (error) {
    console.error('Error accepting team invitation:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to accept invitation' },
      { status: 500 }
    );
  }
}