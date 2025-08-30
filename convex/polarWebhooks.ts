import { v } from "convex/values";
import { mutation, QueryCtx, MutationCtx } from "./_generated/server";

// Price ID to Plan Type mapping
const PRICE_TO_PLAN_MAP = {
  // Freelancer plans
  '9f810ea5-30e6-4f96-9737-f1b2bcea59cd': 'freelancer', // monthly (product ID)
  '15a23a55-8249-4f48-8b24-821b56328a90': 'freelancer', // yearly (product ID)
  'ae0415b6-6226-4b00-9de7-7707d2508545': 'freelancer', // monthly (actual price ID)
  
  // Team Small plans
  '014f1b14-954a-4578-9c7d-7866f6e1d0f4': 'team_small', // monthly (product ID)
  'ee03e2ff-53a0-4d5c-954b-942f667cef56': 'team_small', // monthly (actual price ID)
  '79bf3df6-4f90-48a7-9a1d-66851934b661': 'team_small', // yearly
  
  // Team Large plans
  '55e39ced-9899-4bbb-ae4b-133378b77935': 'team_large', // monthly
  '8986b4bc-1b8a-4df7-9dbd-491603919b0b': 'team_large', // yearly
} as const;

// Helper function to determine plan type from price ID
function getPlanTypeFromPriceId(priceId: string): string {
  return PRICE_TO_PLAN_MAP[priceId as keyof typeof PRICE_TO_PLAN_MAP] || 'freelancer';
}


// Process Polar webhook events (public mutation - for backward compatibility)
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
      
      case 'subscription.active':
        return await handleSubscriptionActive(ctx, args.eventData);
      
      case 'subscription.cancelled':
      case 'subscription.canceled':
        return await handleSubscriptionCancelled(ctx, args.eventData);
      
      case 'subscription.revoked':
        return await handleSubscriptionRevoked(ctx, args.eventData);
      
      case 'customer.created':
        return await handleCustomerCreated(ctx, args.eventData);
      
      case 'customer.updated':
      case 'customer.state_changed':
        return await handleCustomerUpdated(ctx, args.eventData);
      
      case 'customer.deleted':
        return await handleCustomerDeleted(ctx, args.eventData);
      
      case 'order.created':
      case 'order.updated':
      case 'order.paid':
        return await handleOrderEvent(ctx, args.eventData);
      
      case 'checkout.created':
      case 'checkout.updated':
        return await handleCheckoutEvent(ctx, args.eventData);
      
      default:
        console.log(`Unhandled webhook event type: ${args.eventType}`);
        return { status: 'ignored', eventType: args.eventType };
    }
  },
});

// Handle subscription created
async function handleSubscriptionCreated(ctx: MutationCtx, data: any) {
  console.log('Handling subscription created:', JSON.stringify(data, null, 2));
  console.log('Metadata:', data.metadata);
  console.log('Customer object:', data.customer);
  console.log('Prices array:', data.prices);
  console.log('Product object:', data.product);
  
  try {
    // Get customer information from Polar webhook structure
    const customerId = data.customerId;
    const customerEmail = data.customer?.email;
    
    // Determine plan type from price ID - try multiple sources
    const priceId = data.prices?.[0]?.id || data.price_id || data.price?.id;
    
    console.log('Customer ID:', customerId);
    console.log('Customer Email:', customerEmail);
    console.log('Price ID:', priceId);
    
    // Validate required data
    if (!customerEmail) {
      console.error('No customer email found in webhook data');
      return { status: 'error', error: 'Missing customer email' };
    }
    

    // Try to get user ID from metadata first, then fall back to email lookup
    let ownerId = data.metadata?.owner_id || 'unknown';
    
    if (ownerId === 'unknown' && customerEmail) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", customerEmail))
        .first();
      
      if (user) {
        ownerId = user.clerkId;
        console.log('Found user by email:', ownerId);
      }
    }
    
    console.log('Final ownerId:', ownerId);
    console.log('RAW WEBHOOK DATA - price_id:', data.price_id, 'price.id:', data.price?.id, 'product_id:', data.product_id);
    console.log('FINAL PRICE ID USED:', priceId);
    console.log('AVAILABLE MAPPING KEYS:', Object.keys(PRICE_TO_PLAN_MAP));
    
    const planType = priceId ? getPlanTypeFromPriceId(priceId) : 'freelancer';
    
    console.log('MAPPED PLAN TYPE:', planType, 'from price ID:', priceId);
    console.log('MAPPING LOOKUP RESULT:', PRICE_TO_PLAN_MAP[priceId as keyof typeof PRICE_TO_PLAN_MAP]);
    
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
      polarCustomerId: data.customerId,
      ownerId: ownerId,
      organizationId: planType !== 'freelancer' ? data.metadata?.organization_id : undefined,
      planType: planType as "freelancer" | "team_small" | "team_large",
      status: data.status,
      currentPeriodStart: data.currentPeriodStart instanceof Date ? data.currentPeriodStart.getTime() : new Date(data.currentPeriodStart).getTime(),
      currentPeriodEnd: data.currentPeriodEnd instanceof Date ? data.currentPeriodEnd.getTime() : new Date(data.currentPeriodEnd).getTime(),
      trialEnd: data.endsAt ? (data.endsAt instanceof Date ? data.endsAt.getTime() : new Date(data.endsAt).getTime()) : undefined,
      cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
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
      // NOTE: For agency owners, they will create their agency manually via /create-agency
      const updateData: any = {
        businessRole: role as any,
        planType: planType as "freelancer" | "team_small" | "team_large",
        subscriptionId: subscriptionId,
        updatedAt: Date.now(),
      };

      await ctx.db.patch(existingUser._id, updateData);
      console.log(`Updated existing user ${userId} with role ${role} and plan type ${planType}`);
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
      currentPeriodStart: data.currentPeriodStart instanceof Date ? data.currentPeriodStart.getTime() : new Date(data.currentPeriodStart).getTime(),
      currentPeriodEnd: data.currentPeriodEnd instanceof Date ? data.currentPeriodEnd.getTime() : new Date(data.currentPeriodEnd).getTime(),
      trialEnd: data.endsAt ? (data.endsAt instanceof Date ? data.endsAt.getTime() : new Date(data.endsAt).getTime()) : undefined,
      cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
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

// Handle subscription active - this is when subscription becomes active and user should get access
async function handleSubscriptionActive(ctx: MutationCtx, data: any) {
  console.log('Handling subscription active:', data);
  
  try {
    // Find existing subscription and make sure it's marked as active
    const existing = await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_polar_subscription", (q) => q.eq("polarSubscriptionId", data.id))
      .first();

    if (!existing) {
      console.log('Subscription not found for activation, creating new one');
      // If subscription doesn't exist, create it (sometimes active comes before created)
      return await handleSubscriptionCreated(ctx, data);
    }

    // Update subscription to active
    await ctx.db.patch(existing._id, {
      status: 'active',
      updatedAt: Date.now(),
    });

    // Make sure user has proper role assigned (critical for access)
    const ownerId = data.metadata?.owner_id;
    if (ownerId) {
      const planType = existing.planType;
      const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';
      await assignUserRole(ctx, ownerId, userRole, planType, existing._id);
    }

    return { status: 'processed', subscriptionId: existing._id, action: 'activated' };
  } catch (error) {
    console.error('Error handling subscription active:', error);
    return { status: 'error', error: String(error) };
  }
}

// Handle subscription revoked
async function handleSubscriptionRevoked(ctx: MutationCtx, data: any) {
  console.log('Handling subscription revoked:', data);
  return await handleSubscriptionCancelled(ctx, data);
}

// Handle customer created (optional)
async function handleCustomerCreated(ctx: MutationCtx, data: any) {
  console.log('Handling customer created:', data);
  // For now, just acknowledge - we might sync customer data later
  return { status: 'processed', action: 'customer_created' };
}

// Handle customer updated/state changed
async function handleCustomerUpdated(ctx: MutationCtx, data: any) {
  console.log('Handling customer updated/state changed:', data);
  // Just acknowledge for now - customer data is managed separately
  return { status: 'processed', action: 'customer_updated' };
}

// Handle customer deleted
async function handleCustomerDeleted(ctx: MutationCtx, data: any) {
  console.log('Handling customer deleted:', data);
  // Just acknowledge for now - we don't need to do anything special
  return { status: 'processed', action: 'customer_deleted' };
}

// Handle order events
async function handleOrderEvent(ctx: MutationCtx, data: any) {
  console.log('Handling order event:', data);
  // Orders are handled by subscription events, so just acknowledge
  return { status: 'processed', action: 'order_event' };
}

// Handle checkout events
async function handleCheckoutEvent(ctx: MutationCtx, data: any) {
  console.log('Handling checkout event:', data);
  // Checkout events are informational, just acknowledge
  return { status: 'processed', action: 'checkout_event' };
}



