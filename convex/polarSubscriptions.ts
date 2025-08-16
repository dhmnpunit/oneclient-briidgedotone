import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new Polar subscription record
export const createSubscription = mutation({
  args: {
    polarSubscriptionId: v.string(),
    polarCustomerId: v.string(),
    ownerId: v.string(),
    organizationId: v.optional(v.string()),
    planType: v.union(v.literal("freelancer"), v.literal("team_small"), v.literal("team_large")),
    status: v.string(),
    currentPeriodStart: v.number(),
    currentPeriodEnd: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("polarSubscriptions", {
      polarSubscriptionId: args.polarSubscriptionId,
      polarCustomerId: args.polarCustomerId,
      ownerId: args.ownerId,
      organizationId: args.organizationId,
      planType: args.planType,
      status: args.status as any,
      currentPeriodStart: args.currentPeriodStart,
      currentPeriodEnd: args.currentPeriodEnd,
      cancelAtPeriodEnd: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Get subscription by owner ID
export const getSubscriptionByOwner = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .first();
  },
});

// Get subscription by Polar subscription ID
export const getSubscriptionByPolarId = query({
  args: { polarSubscriptionId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("polarSubscriptions")
      .withIndex("by_polar_subscription", (q) => q.eq("polarSubscriptionId", args.polarSubscriptionId))
      .first();
  },
});

// Debug function to get all subscriptions
export const getAllSubscriptions = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("polarSubscriptions").collect();
  },
});