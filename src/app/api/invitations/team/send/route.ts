import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';
import { sendTeamInvitationEmail } from '../../../../../lib/email';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const user = await currentUser();
    const { userId } = auth();
    
    const authenticatedUserId = userId || user?.id;
    
    if (!authenticatedUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const { name, email, personalMessage } = await req.json();
    
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Get user's agency
    const userMembership = await convex.query(api.customAgencies.getUserAgencyMembership, {
      userId: authenticatedUserId
    });

    if (!userMembership || !userMembership.agency) {
      return NextResponse.json({ error: 'Agency not found' }, { status: 404 });
    }

    if (userMembership.membership.role !== 'owner') {
      return NextResponse.json({ error: 'Only agency owners can send invitations' }, { status: 403 });
    }

    // Send invitation using Convex internal mutation
    console.log('Calling internal mutation with:', {
      agencyId: userMembership.agency.id,
      email,
      name,
      inviterUserId: authenticatedUserId
    });
    
    const result = await convex.mutation(api.agencyInvitations.sendAgencyInvitationViaAPI, {
      agencyId: userMembership.agency.id!,
      email,
      name,
      personalMessage,
      inviterUserId: authenticatedUserId
    });

    // Send email
    console.log('Sending team invitation email to:', email);
    console.log('Invitation token:', result.token);
    
    try {
      await sendTeamInvitationEmail({
        recipientEmail: email,
        recipientName: name || email,
        inviterName: user?.firstName && user?.lastName 
          ? `${user.firstName} ${user.lastName}` 
          : user?.emailAddresses?.[0]?.emailAddress || 'Team Member',
        agencyName: userMembership.agency.name,
        personalMessage,
        invitationToken: result.token
      });
      console.log('Team invitation email sent successfully');
    } catch (emailError) {
      console.error('Failed to send team invitation email:', emailError);
      // Don't fail the API call if email fails
    }

    return NextResponse.json({ 
      success: true, 
      invitationId: result.invitationId 
    });

  } catch (error) {
    console.error('Error sending team invitation:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to send invitation' },
      { status: 500 }
    );
  }
}