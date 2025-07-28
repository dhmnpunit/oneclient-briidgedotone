import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../convex/_generated/api';
import { sendClientInvitationEmail } from '../../../../../lib/email';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const { userId, orgId } = auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body = await req.json();
    const { email, companyName, personalMessage } = body;

    // Validate required fields
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Send invitation via Convex
    const result = await convex.mutation(api.clientInvitations.sendClientInvitation, {
      email,
      inviterUserId: userId,
      inviterAgencyId: orgId || undefined,
      companyName: companyName || undefined,
      personalMessage: personalMessage || undefined,
    });

    // Get inviter details for email  
    const inviter = await convex.query(api.users.getCurrentUser);
    let agencyName = null;
    if (orgId) {
      const agency = await convex.query(api.agencies.getAgencyByClerkOrgId, { clerkOrgId: orgId });
      agencyName = agency?.name;
    }

    // Send invitation email
    await sendClientInvitationEmail({
      recipientEmail: email,
      inviterName: inviter?.name,
      agencyName,
      companyName,
      personalMessage,
      invitationToken: result.token,
    });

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