import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../convex/_generated/api';

const webhookSecret = process.env.CLERK_WEBHOOK_SECRET!;
const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  const headerPayload = await headers();
  const svixId = headerPayload.get('svix-id');
  const svixTimestamp = headerPayload.get('svix-timestamp');
  const svixSignature = headerPayload.get('svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response('Error occurred -- no svix headers', { status: 400 });
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(webhookSecret);
  let evt: any;

  try {
    evt = wh.verify(body, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    }) as any;
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return new Response('Error occurred', { status: 400 });
  }

  const { type, data: eventData } = evt;
  console.log(`Received Clerk webhook: ${type}`);

  try {
    switch (type) {
      case 'user.created':
      case 'user.updated':
        await handleUserEvent(eventData);
        break;
      
      default:
        console.log(`Unhandled webhook event type: ${type}`);
    }

    return NextResponse.json({ message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('Error processing webhook:', error);
    console.error('Event type:', type);
    console.error('Event data:', JSON.stringify(eventData, null, 2));
    return new Response('Error processing webhook', { status: 500 });
  }
}

async function handleUserEvent(userData: any) {
  const userEmail = userData.email_addresses?.[0]?.email_address || '';
  const userName = `${userData.first_name || ''} ${userData.last_name || ''}`.trim();
  
  console.log(`=== PROCESSING USER EVENT ===`);
  console.log(`Clerk ID: ${userData.id}`);
  console.log(`Email: ${userEmail}`);
  console.log(`Name: ${userName}`);

  // Simple check: does user exist?
  const existingUser = await convex.query(api.users.getUserByClerkId, {
    clerkId: userData.id
  });

  if (existingUser && existingUser._id) {
    console.log(`User exists - updating info only`);
    // User exists - just update their info
    await convex.mutation(api.users.syncUserFromClerk, {
      clerkId: userData.id,
      email: userEmail,
      name: userName,
      avatar: userData.image_url,
      businessRole: existingUser.businessRole, // Keep existing role
    });
    console.log(`User ${userData.id} updated successfully`);
    return;
  }

  // New user - create with no role
  console.log(`New user - creating in Convex`);
  
  // Check for client invitation first
  if (userEmail) {
    const pendingClientInvitations = await convex.query(api.clientInvitations.getInvitationsByEmail, {
      email: userEmail
    });

    if (pendingClientInvitations && pendingClientInvitations.length > 0) {
      const invitation = pendingClientInvitations[0];
      console.log(`Creating user with client role via invitation`);

      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: userData.id,
        email: userEmail,
        name: userName,
        avatar: userData.image_url,
        businessRole: 'client',
        agencyId: invitation.inviterAgencyId,
        invitedByUserId: invitation.inviterUserId,
        invitedByAgencyId: invitation.inviterAgencyId,
      });

      // Also auto-accept the client invitation to activate client status
      try {
        await convex.mutation(api.clientInvitations.acceptInvitation, {
          token: invitation.token,
          clerkUserId: userData.id,
        });
        console.log(`Client invitation auto-accepted for user ${userData.id}`);
      } catch (autoAcceptError) {
        console.log(`Auto-accept failed, will rely on manual acceptance:`, autoAcceptError);
        // This is fine - manual acceptance will handle it
      }

      console.log(`User ${userData.id} created as client via invitation`);
      return;
    }

    // Check for team invitation
    const pendingTeamInvitations = await convex.query(api.agencyInvitations.getPendingInvitationsByEmail, {
      email: userEmail
    });

    if (pendingTeamInvitations && pendingTeamInvitations.length > 0) {
      const invitation = pendingTeamInvitations[0];
      console.log(`Creating user with agency_member role via team invitation`);
      
      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: userData.id,
        email: userEmail,
        name: userName,
        avatar: userData.image_url,
        businessRole: 'agency_member',
        customAgencyId: invitation.agencyId,
      });

      // Create agency membership
      await convex.mutation(api.customAgencies.createMembership, {
        agencyId: invitation.agencyId,
        userId: userData.id,
        role: 'member',
        invitedBy: invitation.inviterUserId,
      });

      // Mark invitation as accepted
      await convex.mutation(api.agencyInvitations.markInvitationAccepted, {
        invitationId: invitation._id,
      });
      
      console.log(`User ${userData.id} created as agency_member via team invitation`);
      return;
    }
  }

  // Create new user with NO role
  const result = await convex.mutation(api.users.syncUserFromClerk, {
    clerkId: userData.id,
    email: userEmail,
    name: userName,
    avatar: userData.image_url,
    // No businessRole - user must subscribe
  });
  
  console.log(`User ${userData.id} created successfully with ID: ${result} - NO role assigned`);
}

