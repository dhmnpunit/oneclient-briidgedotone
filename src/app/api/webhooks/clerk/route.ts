import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';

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
    console.error('Event type:', type);
    console.error('Event data:', JSON.stringify(eventData, null, 2));
    return new Response('Error processing webhook', { status: 500 });
  }
}

async function handleUserEvent(userData: any) {
  const userEmail = userData.email_addresses?.[0]?.email_address || '';

  // Check if this user signed up via a client invitation
  if (userEmail) {
    // Look for pending client invitations for this email
    const pendingInvitations = await callConvexQuery('clientInvitations:getInvitationsByEmail', {
      email: userEmail
    });

    if (pendingInvitations && pendingInvitations.length > 0) {
      // User signed up via client invitation - assign client role
      const invitation = pendingInvitations[0]; // Take the first/latest invitation
      
      await callConvexMutation('users:syncUserFromClerk', {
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

  // Check if user already exists (might have been created by organization membership webhook)
  console.log(`=== CHECKING FOR EXISTING USER ===`);
  console.log(`Looking for user with clerkId: ${userData.id}`);
  
  let existingUser = await callConvexQuery('users:getUserByClerkId', {
    clerkId: userData.id
  });
  
  console.log(`First lookup result:`, existingUser ? { id: existingUser._id, email: existingUser.email, role: existingUser.businessRole } : 'null');
  
  // If user not found, wait a bit and try again (race condition handling)
  if (!existingUser) {
    console.log(`User ${userData.id} not found, waiting 1 second and retrying...`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    existingUser = await callConvexQuery('users:getUserByClerkId', {
      clerkId: userData.id
    });
    console.log(`After retry, user found: ${!!existingUser}`);
    if (existingUser) {
      console.log(`Retry found user:`, { id: existingUser._id, email: existingUser.email, role: existingUser.businessRole });
    }
  }

  if (existingUser) {
    console.log(`=== USER EXISTS - UPDATING EMAIL ===`);
    console.log(`Existing user email: "${existingUser.email}"`);
    console.log(`New email from webhook: "${userEmail}"`);
    
    // User already exists - use dedicated email update if we have email
    if (userEmail && userEmail.trim()) {
      console.log(`Calling updateUserEmail mutation...`);
      try {
        const emailResult = await callConvexMutation('users:updateUserEmail', {
          clerkId: userData.id,
          email: userEmail,
        });
        console.log(`Email update mutation result:`, JSON.stringify(emailResult, null, 2));
      } catch (error) {
        console.error(`Email update mutation failed:`, error);
      }
    } else {
      console.log(`No valid email to update - skipping email update`);
    }
    
    // Then update other fields while preserving role
    console.log(`Updating other user fields...`);
    try {
      await callConvexMutation('users:syncUserFromClerk', {
        clerkId: userData.id,
        businessRole: existingUser.businessRole, // Preserve existing role
        name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
        avatar: userData.image_url,
      });
      console.log(`Other fields updated successfully`);
    } catch (error) {
      console.error(`Failed to update other fields:`, error);
    }
    
    console.log(`User ${userData.id} updated in Convex, preserved existing role: ${existingUser.businessRole}, attempted email update: ${userEmail}`);
    return;
  }

  // New user without invitation - assign default freelancer role
  await callConvexMutation('users:syncUserFromClerk', {
    clerkId: userData.id,
    email: userEmail,
    name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
    avatar: userData.image_url,
    businessRole: 'freelancer', // Default role for new users
  });
  
  console.log(`User ${userData.id} synced to Convex with freelancer role`);
}

async function handleMembershipCreated(membershipData: any) {
  const { organization, public_user_data } = membershipData;
  
  console.log('=== MEMBERSHIP CREATED EVENT ===');
  console.log('Organization ID:', organization?.id);
  console.log('User ID:', public_user_data?.user_id);
  console.log('Full membership data:', JSON.stringify(membershipData, null, 2));
  
  // Try multiple possible email field names
  let email = public_user_data.email_address || 
              public_user_data.email || 
              public_user_data.primary_email_address || 
              '';
  
  // Get existing user to preserve their data
  const existingUser = await callConvexQuery('users:getUserByClerkId', {
    clerkId: public_user_data.user_id
  });
  
  // If no email in webhook, use existing user's email
  if (!email || !email.trim()) {
    email = existingUser?.email || '';
  }
  
  console.log('Extracted email:', email);
  console.log('Existing user email:', existingUser?.email);
  
  // Update user with agency information - be defensive about existing data
  const updateArgs: any = {
    clerkId: public_user_data.user_id,
    businessRole: 'agency_member', // Always update to agency_member
    agencyId: organization.id,
  };
  
  // Email: Only include email if we have valid data
  if (email && email.trim()) {
    updateArgs.email = email;
  } else if (existingUser?.email && existingUser.email.trim()) {
    updateArgs.email = existingUser.email;
  }
  // If no valid email data, don't include email field at all
  
  // Name: Use webhook name if available, otherwise preserve existing
  const fullName = `${public_user_data.first_name || ''} ${public_user_data.last_name || ''}`.trim();
  if (fullName) {
    updateArgs.name = fullName;
  } else if (existingUser?.name) {
    updateArgs.name = existingUser.name;
  }
  
  // Avatar: Use webhook avatar if available, otherwise preserve existing  
  if (public_user_data.image_url) {
    updateArgs.avatar = public_user_data.image_url;
  } else if (existingUser?.avatar) {
    updateArgs.avatar = existingUser.avatar;
  }
  
  console.log(`Calling syncUserFromClerk with args:`, JSON.stringify(updateArgs, null, 2));
  
  try {
    const result = await callConvexMutation('users:syncUserFromClerk', updateArgs);
    console.log(`syncUserFromClerk result:`, result);
  } catch (error) {
    console.error(`syncUserFromClerk failed:`, error);
    throw error;
  }
  
  console.log(`Updated user ${public_user_data.user_id} to agency_member role, email: ${updateArgs.email}`);
}

async function handleMembershipUpdated(membershipData: any) {
  const { organization, public_user_data } = membershipData;
  
  // Update user with latest organization information
  await callConvexMutation('users:syncUserFromClerk', {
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
  await callConvexMutation('users:syncUserFromClerk', {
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
  await callConvexMutation('agencies:syncAgencyFromClerk', {
    clerkOrgId: orgData.id,
    name: orgData.name,
    ownerId: orgData.created_by,
  });
}

async function handleOrganizationUpdated(orgData: any) {
  // Update organization in Convex
  await callConvexMutation('agencies:syncAgencyFromClerk', {
    clerkOrgId: orgData.id,
    name: orgData.name,
    ownerId: orgData.created_by,
  });
}

// Helper functions to call Convex via HTTP with proper authentication
async function callConvexMutation(functionName: string, args: any) {
  const url = `https://necessary-bat-506.convex.cloud/api/mutation`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      path: functionName,
      args: args,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Convex mutation failed: ${response.status} ${errorText}`);
    throw new Error(`Convex mutation failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  return result;
}

async function callConvexQuery(functionName: string, args: any) {
  const url = `https://necessary-bat-506.convex.cloud/api/query`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      path: functionName,
      args: args,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Convex query failed: ${response.status} ${errorText}`);
    throw new Error(`Convex query failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  return result;
}