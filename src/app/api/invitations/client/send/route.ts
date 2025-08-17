import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';
import { sendClientInvitationEmail } from '../../../../../lib/email';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  try {
    // Check authentication using currentUser
    const user = await currentUser();
    const { userId } = auth();
    
    console.log('Auth check:', { 
      userId, 
      hasUserId: !!userId, 
      currentUserId: user?.id,
      hasCurrentUser: !!user 
    });
    
    const authenticatedUserId = userId || user?.id;
    
    if (!authenticatedUserId) {
      console.log('No authenticated user found, returning 401');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body = await req.json();
    const { name, email, phone, personalMessage } = body;

    // Validate required fields
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Get user's agency membership to determine agency context
    const userMembership = await convex.query(api.customAgencies.getUserAgencyMembership, {
      userId: authenticatedUserId
    });
    
    // Send invitation via Convex
    const result = await convex.mutation(api.clientInvitations.sendClientInvitation, {
      name: name.trim(),
      email,
      phone: phone?.trim() || undefined,
      inviterUserId: authenticatedUserId,
      inviterAgencyId: userMembership?.agency?.id || undefined,
      personalMessage: personalMessage || undefined,
    });

    // Get inviter details for email using their Clerk ID
    const inviter = await convex.query(api.users.getUserByClerkId, { clerkId: authenticatedUserId });
    const agencyName = userMembership?.agency?.name || null;

    // Send invitation email
    try {
      await sendClientInvitationEmail({
        recipientEmail: email,
        inviterName: inviter?.name || 'Someone',
        agencyName,
        personalMessage,
        invitationToken: result.token,
      });
    } catch (emailError) {
      console.error('Failed to send invitation email:', emailError);
      // Still return success since the invitation was created in the database
      // The user can resend the email later
    }

    return NextResponse.json({ 
      success: true, 
      invitationId: result.invitationId,
      message: 'Invitation sent successfully'
    });

  } catch (error) {
    console.error('Failed to send client invitation:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to send invitation';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}