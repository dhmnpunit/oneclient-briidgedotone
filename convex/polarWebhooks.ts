import { v } from "convex/values";
import { mutation, QueryCtx, MutationCtx } from "./_generated/server";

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
    
    // Since metadata was removed, determine plan type from the product/price
    // We'll need to map the product/price ID to plan type
    let planType = 'freelancer'; // default
    
    // Get the product price ID from the subscription data
    const priceId = data.price_id || data.product?.id;
    console.log('Price ID:', priceId);
    
    // Map price IDs to plan types based on your environment variables
    if (priceId) {
      // These should match your environment variable price IDs
      if (priceId.includes('team_small') || priceId === process.env.NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID || priceId === process.env.NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID) {
        planType = 'team_small';
      } else if (priceId.includes('team_large') || priceId === process.env.NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID || priceId === process.env.NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID) {
        planType = 'team_large';
      } else {
        planType = 'freelancer'; // default for freelancer plans
      }
    }
    
    console.log('Determined plan type:', planType);
    
    // Support all plan types
    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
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
      planType: planType as "freelancer" | "team_small" | "team_large",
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
      await assignUserRole(ctx, ownerId, userRole, planType, subscriptionId);
    }

    return { status: 'processed', subscriptionId, action: 'created', userRole };
  } catch (error) {
    console.error('Error handling subscription created:', error);
    return { status: 'error', error: String(error) };
  }
}

// Helper function to assign role to user
async function assignUserRole(ctx: MutationCtx, userId: string, role: string, planType: string, subscriptionId: any) {
  console.log(`Assigning role ${role} and plan ${planType} to user ${userId}`);
  
  try {
    // Find user in Convex
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (existingUser) {
      // Update existing user with role and plan info
      await ctx.db.patch(existingUser._id, {
        businessRole: role as any,
        planType: planType as any,
        subscriptionId: subscriptionId,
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



