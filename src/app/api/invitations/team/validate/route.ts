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

    console.log('Invitation validation result:', invitation);

    if (!invitation || !invitation.valid) {
      return NextResponse.json({ 
        error: invitation?.error || 'Invalid or expired invitation',
        valid: false 
      }, { status: 404 });
    }

    // The Convex function already returns agency and inviter details
    return NextResponse.json({
      valid: true,
      invitation: {
        agencyName: invitation.agency?.name || 'Unknown Agency',
        inviterName: invitation.inviter?.name || 'Team Member',
        email: invitation.invitation.email,
        name: invitation.invitation.name,
        personalMessage: invitation.invitation.personalMessage,
        expiresAt: invitation.invitation.expiresAt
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