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
  console.log('Handling subscription created:', JSON.stringify(data, null, 2));
  console.log('Metadata:', data.metadata);
  console.log('Owner ID:', data.metadata?.owner_id);
  console.log('Price ID:', data.price_id || data.price?.id);
  console.log('Product ID:', data.product_id || data.product?.id);
  
  try {
    // Since metadata was removed, we need to get the user ID from the customer data
    // Look for customer information in the webhook data
    const customerId = data.customer_id || data.customer?.id;
    const customerEmail = data.customer?.email || data.customer_email;
    
    console.log('Customer ID:', customerId);
    console.log('Customer Email:', customerEmail);
    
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
    
    // Determine plan type from price ID instead of metadata
    const priceId = data.price_id || data.price?.id;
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
      // If it's a team plan, create custom agency
      let customAgencyId = undefined;
      if (role === 'agency_owner' && (planType === 'team_small' || planType === 'team_large')) {
        console.log(`Creating custom agency for team plan user ${userId}`);
        
        // Create custom agency using internal function
        const agencyName = existingUser.name ? `${existingUser.name}'s Agency` : 'My Agency';
        customAgencyId = `agency_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        await ctx.db.insert("agencies", {
          id: customAgencyId,
          name: agencyName,
          ownerId: userId,
          createdAt: Date.now(),
        });

        // Create agency membership for owner
        await ctx.db.insert("agencyMemberships", {
          agencyId: customAgencyId,
          userId: userId,
          role: "owner",
          joinedAt: Date.now(),
        });
        console.log(`Created custom agency ${customAgencyId} for user ${userId}`);
      }

      // Update existing user with role and plan info
      const updateData: any = {
        businessRole: role as any,
        planType: planType as "freelancer" | "team_small" | "team_large",
        subscriptionId: subscriptionId,
        updatedAt: Date.now(),
      };

      if (customAgencyId) {
        updateData.customAgencyId = customAgencyId;
      }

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



