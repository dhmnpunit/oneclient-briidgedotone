import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const syncUserFromClerk = mutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"),
      v.literal("freelancer"), 
      v.literal("client")
    ),
    agencyId: v.optional(v.string()),
    invitedByUserId: v.optional(v.string()),
    invitedByAgencyId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existingUser) {
      // Update existing user
      await ctx.db.patch(existingUser._id, {
        email: args.email,
        name: args.name,
        avatar: args.avatar,
        businessRole: args.businessRole,
        agencyId: args.agencyId,
        invitedByUserId: args.invitedByUserId,
        invitedByAgencyId: args.invitedByAgencyId,
        updatedAt: Date.now(),
      });
      return existingUser._id;
    } else {
      // Create new user
      return await ctx.db.insert("users", {
        clerkId: args.clerkId,
        email: args.email,
        name: args.name,
        avatar: args.avatar,
        businessRole: args.businessRole,
        agencyId: args.agencyId,
        invitedByUserId: args.invitedByUserId,
        invitedByAgencyId: args.invitedByAgencyId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});

export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});