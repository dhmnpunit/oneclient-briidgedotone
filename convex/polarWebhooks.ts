import { v } from "convex/values";
import { mutation, QueryCtx, MutationCtx } from "./_generated/server";

// Helper function to determine plan type from Polar webhook data
function determinePlanTypeFromPriceData(data: any): 'freelancer' | 'agency' | 'team_small' | 'team_large' {
  // Price IDs for different plans (these should match your environment variables)
  const priceIdMappings: Record<string, 'freelancer' | 'agency' | 'team_small' | 'team_large'> = {
    // Freelancer plans
    '9f810ea5-30e6-4f96-9737-f1b2bcea59cd': 'freelancer', // monthly
    '15a23a55-8249-4f48-8b24-821b56328a90': 'freelancer', // yearly
    
    // Team Small plans
    '014f1b14-954a-4578-9c7d-7866f6e1d0f4': 'team_small', // monthly
    '79bf3df6-4f90-48a7-9a1d-66851934b661': 'team_small', // yearly
    
    // Team Large plans
    '55e39ced-9899-4bbb-ae4b-133378b77935': 'team_large', // monthly
    '8986b4bc-1b8a-4df7-9dbd-491603919b0b': 'team_large', // yearly
  };

  // Try to find price ID in various possible locations in the webhook data
  let priceId = null;
  
  // Check if price data exists
  if (data.price?.id) {
    priceId = data.price.id;
  } else if (data.items && data.items.length > 0 && data.items[0].price?.id) {
    priceId = data.items[0].price.id;
  } else if (data.product?.prices && data.product.prices.length > 0) {
    priceId = data.product.prices[0].id;
  }

  console.log('Detected price ID:', priceId);
  
  if (priceId && typeof priceId === 'string' && priceIdMappings[priceId]) {
    const planType = priceIdMappings[priceId];
    console.log('Mapped plan type:', planType);
    return planType;
  }

  console.log('No price ID mapping found, defaulting to freelancer');
  return 'freelancer'; // fallback
}

// Process Polar webhook events
export const processWebhookEvent = mutation({
  args: {
    eventType: v.string(),
    eventId: v.string(),
    eventData: v.any(),
  },
  handler: async (ctx, args) => {
    console.log(`Processing Polar webhook: ${args.eventType}`);
    
    switch (args.eventType) {
      case 'subscription.created':
        return await handleSubscriptionCreated(ctx, args.eventData);
      
      case 'subscription.updated':
        return await handleSubscriptionUpdated(ctx, args.eventData);
      
      case 'subscription.cancelled':
        return await handleSubscriptionCancelled(ctx, args.eventData);
      
      case 'customer.created':
        return await handleCustomerCreated(ctx, args.eventData);
      
      default:
        console.log(`Unhandled webhook event type: ${args.eventType}`);
        return { status: 'ignored', eventType: args.eventType };
    }
  },
});

// Handle subscription created
async function handleSubscriptionCreated(ctx: MutationCtx, data: any) {
  console.log('Handling subscription created:', data);
  console.log('Metadata:', data.metadata);
  console.log('Owner ID:', data.metadata?.owner_id);
  console.log('Product data:', data.product);
  console.log('Price data:', data.price);
  console.log('Items:', data.items);
  
  try {
    // Since metadata was removed, we need to get the user ID from the customer data
    // Look for customer information in the webhook data
    const customerId = data.customer_id || data.customer?.id;
    const customerEmail = data.customer?.email || data.customer_email;
    
    console.log('Customer ID:', customerId);
    console.log('Customer Email:', customerEmail);
    
    // Try to find user by email if we have it
    let ownerId = 'unknown';
    if (customerEmail) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", customerEmail))
        .first();
      
      if (user) {
        ownerId = user.clerkId;
        console.log('Found user by email:', ownerId);
      }
    }
    
    // Since metadata was removed, determine plan type from price ID
    const planType = determinePlanTypeFromPriceData(data);
    
    // Support all plan types
    const validPlanTypes = ['freelancer', 'agency', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      console.log(`Ignoring unsupported subscription: ${planType}`);
      return { status: 'ignored', reason: 'Unsupported plan type' };
    }
    
    // Determine user role based on plan type
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';

    // Create subscription record in our database
    console.log('Polar status:', data.status);
    
    const subscriptionId = await ctx.db.insert("polarSubscriptions", {
      polarSubscriptionId: data.id,
      polarCustomerId: data.customer_id,
      ownerId: ownerId,
      organizationId: planType !== 'freelancer' ? data.metadata?.organization_id : undefined,
      planType: planType,
      status: data.status,
      currentPeriodStart: new Date(data.current_period_start).getTime(),
      currentPeriodEnd: new Date(data.current_period_end).getTime(),
      trialEnd: data.trial_end ? new Date(data.trial_end).getTime() : undefined,
      cancelAtPeriodEnd: data.cancel_at_period_end || false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Assign role to user in Convex
    if (ownerId !== 'unknown') {
      await assignUserRole(ctx, ownerId, userRole, planType);
    }

    return { status: 'processed', subscriptionId, action: 'created', userRole };
  } catch (error) {
    console.error('Error handling subscription created:', error);
    return { status: 'error', error: String(error) };
  }
}

// Helper function to assign role to user
async function assignUserRole(ctx: MutationCtx, userId: string, role: string, planType: string) {
  console.log(`Assigning role ${role} to user ${userId}`);
  
  try {
    // Find user in Convex
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (existingUser) {
      // Update existing user with role
      await ctx.db.patch(existingUser._id, {
        businessRole: role as any,
        updatedAt: Date.now(),
      });
      console.log(`Updated existing user ${userId} with role ${role}`);
      return { success: true, userId: existingUser._id };
    } else {
      console.log(`User ${userId} not found in Convex database - will be synced on next login`);
      // User will be synced with role when they next sign in
      return { success: false, reason: 'User not found in database' };
    }
  } catch (error) {
    console.error('Error assigning user role:', error);
    throw error;
  }
}

// Handle subscription updated
async function handleSubscriptionUpdated(ctx: MutationCtx, data: any) {
  console.log('Handling subscription updated:', data);
  
  try {
    // Find existing subscription
    const existing = await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_polar_subscription", (q) => q.eq("polarSubscriptionId", data.id))
      .first();

    if (!existing) {
      console.error('Subscription not found for update:', data.id);
      return { status: 'error', error: 'Subscription not found' };
    }

    // Update subscription
    await ctx.db.patch(existing._id, {
      status: data.status,
      currentPeriodStart: new Date(data.current_period_start).getTime(),
      currentPeriodEnd: new Date(data.current_period_end).getTime(),
      trialEnd: data.trial_end ? new Date(data.trial_end).getTime() : undefined,
      cancelAtPeriodEnd: data.cancel_at_period_end || false,
      updatedAt: Date.now(),
    });

    return { status: 'processed', subscriptionId: existing._id, action: 'updated' };
  } catch (error) {
    console.error('Error handling subscription updated:', error);
    return { status: 'error', error: String(error) };
  }
}

// Handle subscription cancelled
async function handleSubscriptionCancelled(ctx: MutationCtx, data: any) {
  console.log('Handling subscription cancelled:', data);
  
  try {
    // Find existing subscription
    const existing = await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_polar_subscription", (q) => q.eq("polarSubscriptionId", data.id))
      .first();

    if (!existing) {
      console.error('Subscription not found for cancellation:', data.id);
      return { status: 'error', error: 'Subscription not found' };
    }

    // Update subscription status
    await ctx.db.patch(existing._id, {
      status: 'canceled',
      updatedAt: Date.now(),
    });

    return { status: 'processed', subscriptionId: existing._id, action: 'cancelled' };
  } catch (error) {
    console.error('Error handling subscription cancelled:', error);
    return { status: 'error', error: String(error) };
  }
}

// Handle customer created (optional)
async function handleCustomerCreated(ctx: MutationCtx, data: any) {
  console.log('Handling customer created:', data);
  // For now, just acknowledge - we might sync customer data later
  return { status: 'processed', action: 'customer_created' };
}



