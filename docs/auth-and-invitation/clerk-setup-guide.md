# Clerk Setup Guide

## Step 1: Configure Custom Roles in Clerk Dashboard

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Navigate to **Configure → Roles**
3. Create the following custom roles:

### Agency Owner
- **Key**: `agency_owner`
- **Name**: Agency Owner
- **Description**: Full agency management access

### Agency Member  
- **Key**: `agency_member`
- **Name**: Agency Member
- **Description**: Access to assigned client work

### Freelancer
- **Key**: `freelancer`
- **Name**: Freelancer
- **Description**: Independent client management

### Client
- **Key**: `client`
- **Name**: Client
- **Description**: View own projects only

## Step 2: User Metadata Configuration

In Clerk Dashboard, public metadata is enabled by default. You can store custom data in:
- `publicMetadata` - Accessible on both client and server
- `privateMetadata` - Only accessible on server
- `unsafeMetadata` - Can be updated from client

We'll use `publicMetadata` to store the user's role.

## Step 3: Configure After Sign-up URL

Already configured in `.env.local`:
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding`

## Step 4: Configure Organizations (for Agencies)

1. Go to **Configure → Organizations**
2. Enable Organizations
3. This will allow agency owners to create organizations for their agencies

## Next Steps

After configuring these settings in Clerk Dashboard:
1. Users can sign up and be redirected to `/onboarding`
2. They can select their role during onboarding
3. Agency owners can create organizations
4. We can use role-based access control in our app