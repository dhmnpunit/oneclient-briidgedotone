import { NextRequest, NextResponse } from 'next/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    // Validate invitation token
    const invitation = await convex.query(api.agencyInvitations.validateInvitationToken, {
      token
    });

    if (!invitation) {
      return NextResponse.json({ 
        error: 'Invalid or expired invitation',
        valid: false 
      }, { status: 404 });
    }

    // Get agency details
    const agency = await convex.query(api.customAgencies.getAgencyByCustomId, {
      customId: invitation.agencyId
    });

    // Get inviter details
    const inviter = await convex.query(api.users.getUserByClerkId, {
      clerkId: invitation.inviterUserId
    });

    return NextResponse.json({
      valid: true,
      invitation: {
        agencyName: agency?.name || 'Unknown Agency',
        inviterName: inviter?.name || 'Team Member',
        email: invitation.email,
        name: invitation.name,
        personalMessage: invitation.personalMessage,
        expiresAt: invitation.expiresAt
      }
    });

  } catch (error) {
    console.error('Error validating team invitation:', error);
    return NextResponse.json(
      { error: 'Failed to validate invitation' },
      { status: 500 }
    );
  }
}