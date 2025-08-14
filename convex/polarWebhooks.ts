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
  
  try {
    // Create subscription record in our database
    const subscriptionId = await ctx.db.insert("polarSubscriptions", {
      polarSubscriptionId: data.id,
      polarCustomerId: data.customer_id,
      ownerId: data.metadata?.owner_id || 'unknown',
      organizationId: data.metadata?.organization_id,
      planType: data.metadata?.plan_type || 'freelancer',
      status: data.status,
      currentPeriodStart: new Date(data.current_period_start).getTime(),
      currentPeriodEnd: new Date(data.current_period_end).getTime(),
      trialEnd: data.trial_end ? new Date(data.trial_end).getTime() : undefined,
      cancelAtPeriodEnd: data.cancel_at_period_end || false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { status: 'processed', subscriptionId, action: 'created' };
  } catch (error) {
    console.error('Error handling subscription created:', error);
    return { status: 'error', error: String(error) };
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