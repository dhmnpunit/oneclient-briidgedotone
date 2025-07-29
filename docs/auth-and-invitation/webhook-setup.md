# Webhook Setup Guide

## Overview
This guide explains how to set up Clerk webhooks to automatically sync user and organization data with Convex.

## Webhook Endpoint
- **URL**: `https://your-domain.com/api/webhooks/clerk`
- **Method**: POST
- **Events**: See supported events below

## Supported Events

### User Events
- `user.created` - New user registration
- `user.updated` - User profile updates

### Organization Events  
- `organization.created` - New agency creation
- `organization.updated` - Agency details updated

### Membership Events
- `organizationMembership.created` - User joins agency
- `organizationMembership.updated` - Membership role changes
- `organizationMembership.deleted` - User leaves agency

## Setup Instructions

### 1. Configure Environment Variables
Add to your `.env.local`:
```bash
CLERK_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### 2. Create Webhook in Clerk Dashboard
1. Go to your Clerk Dashboard
2. Navigate to "Webhooks" section
3. Click "Add Endpoint"
4. Enter your webhook URL: `https://your-domain.com/api/webhooks/clerk`
5. Select the events you want to listen to (see supported events above)
6. Copy the webhook secret and add it to your environment variables

### 3. Deploy Your Application
Make sure your application is deployed and accessible at the webhook URL.

## How It Works

### Automatic User Sync
- When users sign up or update their profiles, the webhook automatically syncs their data to Convex
- User roles and agency associations are maintained across both platforms

### Agency Management
- Organization creation and updates are automatically synced
- Team member additions/removals are handled seamlessly

### Data Consistency
- All user and organization data stays synchronized between Clerk and Convex
- No manual intervention required for basic operations

## Troubleshooting

### Common Issues
1. **Webhook not triggering**: Check that your application is deployed and accessible
2. **Authentication errors**: Verify your webhook secret is correct
3. **Data sync issues**: Check Convex logs for any mutation errors

### Testing
- Use Clerk's webhook testing feature in the dashboard
- Monitor your application logs during webhook events
- Verify data appears correctly in your Convex database

## Security
- The webhook endpoint verifies signatures using the Clerk webhook secret
- All requests are validated before processing
- Failed verification attempts are logged and rejected