import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Get current user's subscription by owner ID
export const getCurrentSubscription = query({
  args: { 
    ownerId: v.string() 
  },
  handler: async (ctx, args) => {
    if (!args.ownerId) return null;
    
    return await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .filter((q) => q.neq(q.field("status"), "canceled"))
      .first();
  },
});

// Get subscription details with plan info
export const getSubscriptionDetails = query({
  args: { 
    ownerId: v.string() 
  },
  handler: async (ctx, args) => {
    if (!args.ownerId) return null;
    
    const subscription = await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .filter((q) => q.neq(q.field("status"), "canceled"))
      .first();
    
    if (!subscription) return null;
    
    return {
      ...subscription,
      isActive: subscription.status === "active",
      daysUntilRenewal: subscription.currentPeriodEnd 
        ? Math.ceil((subscription.currentPeriodEnd - Date.now()) / (1000 * 60 * 60 * 24))
        : null,
    };
  },
});

// Cancel subscription (mark for cancellation at period end)
export const cancelSubscription = mutation({
  args: { 
    subscriptionId: v.id("polarSubscriptions"),
    ownerId: v.string()
  },
  handler: async (ctx, args) => {
    if (!args.ownerId) throw new Error("Unauthorized");
    
    const subscription = await ctx.db.get(args.subscriptionId);
    if (!subscription || subscription.ownerId !== args.ownerId) {
      throw new Error("Subscription not found");
    }
    
    // Mark subscription for cancellation at period end
    await ctx.db.patch(args.subscriptionId, {
      cancelAtPeriodEnd: true,
      updatedAt: Date.now(),
    });
    
    return { success: true };
  },
});