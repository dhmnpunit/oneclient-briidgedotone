import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: NextRequest) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    throw new Error('Please add CLERK_WEBHOOK_SECRET to your environment variables');
  }

  // Get the headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  // If there are no headers, error out
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error occurred -- no svix headers', {
      status: 400,
    });
  }

  // Get the body
  const payload = await req.json();
  const body = JSON.stringify(payload);

  // Create a new Svix instance with your secret.
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: any;

  // Verify the payload with the headers
  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as any;
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return new Response('Error occurred', {
      status: 400,
    });
  }

  const { type } = evt;
  const eventData = evt.data;

  try {
    switch (type) {
      case 'user.created':
      case 'user.updated':
        await handleUserEvent(eventData);
        break;
      
      case 'organizationMembership.created':
        await handleMembershipCreated(eventData);
        break;
      
      case 'organizationMembership.updated':
        await handleMembershipUpdated(eventData);
        break;
      
      case 'organizationMembership.deleted':
        await handleMembershipDeleted(eventData);
        break;
      
      case 'organization.created':
        await handleOrganizationCreated(eventData);
        break;
      
      case 'organization.updated':
        await handleOrganizationUpdated(eventData);
        break;
      
      default:
        console.log(`Unhandled webhook event type: ${type}`);
    }

    return NextResponse.json({ message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return new Response('Error processing webhook', { status: 500 });
  }
}

async function handleUserEvent(userData: any) {
  const role = userData.unsafe_metadata?.role || userData.public_metadata?.role;
  const agencyId = userData.unsafe_metadata?.agencyId || userData.public_metadata?.agencyId;
  const userEmail = userData.email_addresses?.[0]?.email_address || '';

  // Check if this user signed up via a client invitation
  if (!role && userEmail) {
    // Look for pending client invitations for this email
    const pendingInvitations = await convex.query(api.clientInvitations.getInvitationsByEmail, {
      email: userEmail
    });

    if (pendingInvitations && pendingInvitations.length > 0) {
      // User signed up via client invitation - assign client role
      const invitation = pendingInvitations[0]; // Take the first/latest invitation
      
      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: userData.id,
        email: userEmail,
        name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
        avatar: userData.image_url,
        businessRole: 'client',
        agencyId: invitation.inviterAgencyId,
        invitedByUserId: invitation.inviterUserId,
        invitedByAgencyId: invitation.inviterAgencyId,
      });
      
      console.log(`User ${userData.id} assigned client role via invitation`);
      return;
    }
  }

  // Handle regular user creation/update
  if (role) {
    // For client users, check if they might have invitation data we shouldn't overwrite
    if (role === 'client') {
      // For clients, only sync basic profile data to avoid overwriting invitation fields
      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: userData.id,
        email: userEmail,
        name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
        avatar: userData.image_url,
        businessRole: role,
        // Don't pass agencyId or invitation fields for clients - preserve existing data
      });
    } else {
      // For non-client users, sync normally
      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: userData.id,
        email: userEmail,
        name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
        avatar: userData.image_url,
        businessRole: role,
        agencyId: agencyId,
      });
    }
  } else {
    // New user without role - sync basic info, role will be assigned on subscription
    await convex.mutation(api.users.syncUserFromClerk, {
      clerkId: userData.id,
      email: userEmail,
      name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
      avatar: userData.image_url,
      businessRole: 'freelancer', // Default role, will be updated on subscription
    });
    
    console.log(`User ${userData.id} synced to Convex without role - will be updated on subscription`);
  }
}

async function handleMembershipCreated(membershipData: any) {
  const { organization, public_user_data } = membershipData;
  
  // Debug: Log the webhook payload to understand the structure
  console.log('Membership created webhook payload:', JSON.stringify(membershipData, null, 2));
  console.log('Public user data:', JSON.stringify(public_user_data, null, 2));
  
  // Try multiple possible email field names
  const email = public_user_data.email_address || 
                public_user_data.email || 
                public_user_data.primary_email_address || 
                '';
  
  // Update user with agency information
  await convex.mutation(api.users.syncUserFromClerk, {
    clerkId: public_user_data.user_id,
    email: email,
    name: `${public_user_data.first_name || ''} ${public_user_data.last_name || ''}`.trim(),
    avatar: public_user_data.image_url,
    businessRole: 'agency_member', // New members are agency_member by default
    agencyId: organization.id,
  });
}

async function handleMembershipUpdated(membershipData: any) {
  const { organization, public_user_data } = membershipData;
  
  // Update user with latest organization information
  await convex.mutation(api.users.syncUserFromClerk, {
    clerkId: public_user_data.user_id,
    email: public_user_data.email_address || '',
    name: `${public_user_data.first_name || ''} ${public_user_data.last_name || ''}`.trim(),
    avatar: public_user_data.image_url,
    businessRole: 'agency_member',
    agencyId: organization.id,
  });
}

async function handleMembershipDeleted(membershipData: any) {
  const { public_user_data } = membershipData;
  
  // Remove user from agency by clearing agencyId
  await convex.mutation(api.users.syncUserFromClerk, {
    clerkId: public_user_data.user_id,
    email: public_user_data.email_address || '',
    name: `${public_user_data.first_name || ''} ${public_user_data.last_name || ''}`.trim(),
    avatar: public_user_data.image_url,
    businessRole: 'freelancer', // Default to freelancer when removed from agency
    agencyId: undefined,
  });
}

async function handleOrganizationCreated(orgData: any) {
  // Sync organization to Convex
  await convex.mutation(api.agencies.syncAgencyFromClerk, {
    clerkOrgId: orgData.id,
    name: orgData.name,
    ownerId: orgData.created_by,
  });
}

async function handleOrganizationUpdated(orgData: any) {
  // Update organization in Convex
  await convex.mutation(api.agencies.syncAgencyFromClerk, {
    clerkOrgId: orgData.id,
    name: orgData.name,
    ownerId: orgData.created_by,
  });
}