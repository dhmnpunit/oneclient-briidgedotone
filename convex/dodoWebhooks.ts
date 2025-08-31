import { v } from "convex/values";
import { mutation, MutationCtx } from "./_generated/server";

// Product ID to Plan Type mapping for Dodo
const DODO_PRODUCT_TO_PLAN_MAP = {
  // Freelancer plans (using your actual product IDs)
  'pdt_x0kkLR13uVOeo0zov9wbW': 'freelancer', // monthly
  'pdt_tO6qAs8FQPYtl1vY3Sxam': 'freelancer', // yearly
  
  // Team Small plans
  'pdt_i34Py0JP4OMUp2drAQ7mr': 'team_small', // monthly
  'pdt_Lb2hItnfnciacdyAKCGsw': 'team_small', // yearly
  
  // Team Large plans
  'pdt_3LhyuQMvCagYJlAILDoLZ': 'team_large', // monthly
  'pdt_9OTsSztSdIyDE0kQhWpQv': 'team_large', // yearly
} as const;

function getDodoPlanTypeFromProductId(productId: string): string {
  return DODO_PRODUCT_TO_PLAN_MAP[productId as keyof typeof DODO_PRODUCT_TO_PLAN_MAP] || 'freelancer';
}

// Process Dodo webhook events
export const processWebhookEvent = mutation({
  args: {
    eventType: v.string(),
    eventId: v.string(),
    eventData: v.any(),
  },
  handler: async (ctx, args) => {
    console.log(`Processing Dodo webhook: ${args.eventType}`);
    
    switch (args.eventType) {
      case 'subscription.active':
        return await handleSubscriptionActive(ctx, args.eventData);
      
      case 'subscription.on_hold':
        return await handleSubscriptionOnHold(ctx, args.eventData);
      
      case 'subscription.failed':
        return await handleSubscriptionFailed(ctx, args.eventData);
      
      case 'subscription.renewed':
        return await handleSubscriptionRenewed(ctx, args.eventData);
      
      default:
        console.log(`Unhandled Dodo webhook event type: ${args.eventType}`);
        return { status: 'ignored', eventType: args.eventType };
    }
  },
});

// Handle subscription active - user gets access
async function handleSubscriptionActive(ctx: MutationCtx, data: any) {
  console.log('Handling Dodo subscription active:', JSON.stringify(data, null, 2));
  
  try {
    // Extract from the nested data structure
    const subscriptionData = data.data;
    const subscriptionId = subscriptionData.subscription_id;
    const customerId = subscriptionData.customer?.customer_id;
    const customerEmail = subscriptionData.customer?.email;
    const productId = subscriptionData.product_id;
    
    console.log('Dodo Subscription ID:', subscriptionId);
    console.log('Dodo Customer ID:', customerId);
    console.log('Customer Email:', customerEmail);
    console.log('Product ID:', productId);
    
    // Get user ID from metadata
    const ownerId = subscriptionData.metadata?.owner_id;
    const planType = getDodoPlanTypeFromProductId(productId);
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';
    
    if (!ownerId) {
      console.error('No owner_id found in Dodo webhook metadata');
      return { status: 'error', error: 'Missing owner_id in metadata' };
    }
    
    console.log('Owner ID:', ownerId);
    console.log('Plan Type:', planType);
    console.log('User Role:', userRole);
    
    // Create Dodo subscription record
    const dodoSubscriptionId = await ctx.db.insert("dodoSubscriptions", {
      dodoSubscriptionId: subscriptionId,
      dodoCustomerId: customerId,
      ownerId: ownerId,
      organizationId: planType !== 'freelancer' ? subscriptionData.metadata?.organization_id : undefined,
      planType: planType as "freelancer" | "team_small" | "team_large",
      status: 'active',
      currentPeriodStart: subscriptionData.previous_billing_date ? new Date(subscriptionData.previous_billing_date).getTime() : Date.now(),
      currentPeriodEnd: subscriptionData.next_billing_date ? new Date(subscriptionData.next_billing_date).getTime() : Date.now() + (30 * 24 * 60 * 60 * 1000), // 30 days default
      trialEnd: subscriptionData.expires_at ? new Date(subscriptionData.expires_at).getTime() : undefined,
      cancelAtPeriodEnd: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Update user with Dodo subscription info and assign role
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", ownerId))
      .first();
      
    if (user) {
      await ctx.db.patch(user._id, {
        businessRole: userRole as any,
        planType: planType as "freelancer" | "team_small" | "team_large",
        dodoCustomerId: customerId,
        dodoSubscriptionId: dodoSubscriptionId,
        subscriptionStatus: 'active',
        updatedAt: Date.now(),
      });
      
      console.log(`Updated user ${ownerId} with Dodo subscription and role ${userRole}`);
    } else {
      console.log(`User ${ownerId} not found in database - will be synced on next login`);
    }

    return { status: 'processed', subscriptionId: dodoSubscriptionId, action: 'activated', userRole };
  } catch (error) {
    console.error('Error handling Dodo subscription active:', error);
    return { status: 'error', error: String(error) };
  }
}

// Handle subscription on hold - revoke access
async function handleSubscriptionOnHold(ctx: MutationCtx, data: any) {
  console.log('Handling Dodo subscription on hold:', data);
  
  try {
    const subscriptionData = data.data;
    const subscriptionId = subscriptionData.subscription_id;
    
    // Find existing subscription
    const existing = await ctx.db
      .query("dodoSubscriptions")
      .withIndex("by_dodo_subscription", (q) => q.eq("dodoSubscriptionId", subscriptionId))
      .first();

    if (!existing) {
      console.error('Dodo subscription not found for on_hold:', subscriptionId);
      return { status: 'error', error: 'Subscription not found' };
    }

    // Update subscription status
    await ctx.db.patch(existing._id, {
      status: 'on_hold',
      updatedAt: Date.now(),
    });

    // Remove user role (revoke access)
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", existing.ownerId))
      .first();
      
    if (user) {
      await ctx.db.patch(user._id, {
        businessRole: undefined, // Remove role to revoke access
        subscriptionStatus: 'on_hold',
        updatedAt: Date.now(),
      });
    }

    return { status: 'processed', subscriptionId: existing._id, action: 'on_hold' };
  } catch (error) {
    console.error('Error handling Dodo subscription on_hold:', error);
    return { status: 'error', error: String(error) };
  }
}

// Handle subscription failed
async function handleSubscriptionFailed(ctx: MutationCtx, data: any) {
  console.log('Handling Dodo subscription failed:', data);
  
  try {
    const subscriptionData = data.data;
    const subscriptionId = subscriptionData.subscription_id;
    
    // Find and update existing subscription
    const existing = await ctx.db
      .query("dodoSubscriptions")
      .withIndex("by_dodo_subscription", (q) => q.eq("dodoSubscriptionId", subscriptionId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: 'failed',
        updatedAt: Date.now(),
      });

      // Remove user role
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", existing.ownerId))
        .first();
        
      if (user) {
        await ctx.db.patch(user._id, {
          businessRole: undefined,
          subscriptionStatus: 'failed',
          updatedAt: Date.now(),
        });
      }
    }

    return { status: 'processed', action: 'failed' };
  } catch (error) {
    console.error('Error handling Dodo subscription failed:', error);
    return { status: 'error', error: String(error) };
  }
}

// Handle subscription renewed
async function handleSubscriptionRenewed(ctx: MutationCtx, data: any) {
  console.log('Handling Dodo subscription renewed:', data);
  
  try {
    const subscriptionData = data.data;
    const subscriptionId = subscriptionData.subscription_id;
    
    // Find and update existing subscription
    const existing = await ctx.db
      .query("dodoSubscriptions")
      .withIndex("by_dodo_subscription", (q) => q.eq("dodoSubscriptionId", subscriptionId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: 'active',
        currentPeriodStart: subscriptionData.previous_billing_date ? new Date(subscriptionData.previous_billing_date).getTime() : existing.currentPeriodStart,
        currentPeriodEnd: subscriptionData.next_billing_date ? new Date(subscriptionData.next_billing_date).getTime() : existing.currentPeriodEnd,
        updatedAt: Date.now(),
      });
    }

    return { status: 'processed', action: 'renewed' };
  } catch (error) {
    console.error('Error handling Dodo subscription renewed:', error);
    return { status: 'error', error: String(error) };
  }
}