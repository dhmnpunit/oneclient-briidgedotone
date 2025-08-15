import { v } from "convex/values";
import { query } from "./_generated/server";

// Get agency member count and calculate billing
export const getAgencyBilling = query({
  args: {
    agencyId: v.string(), // Clerk organization ID
  },
  handler: async (ctx, args) => {
    // Count all active members in this agency
    const members = await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .filter((q) => q.eq(q.field("businessRole"), "agency_member"))
      .collect();

    // Count agency owner
    const owner = await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .filter((q) => q.eq(q.field("businessRole"), "agency_owner"))
      .first();

    // Calculate billing
    const memberCount = members.length;
    const totalCount = memberCount + (owner ? 1 : 0); // Owner + members
    const monthlyAmount = totalCount * 29; // $29 per person per month

    return {
      agencyId: args.agencyId,
      memberCount: memberCount,
      ownerCount: owner ? 1 : 0,
      totalCount: totalCount,
      monthlyAmount: monthlyAmount,
      members: members,
      owner: owner,
    };
  },
});

// Get billing info for current user's agency
export const getCurrentAgencyBilling = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    // Get current user
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user?.agencyId) return null;

    // Count all active members in this agency (duplicated logic to avoid circular import)
    const members = await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", user.agencyId!))
      .filter((q) => q.eq(q.field("businessRole"), "agency_member"))
      .collect();

    // Count agency owner
    const owner = await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", user.agencyId!))
      .filter((q) => q.eq(q.field("businessRole"), "agency_owner"))
      .first();

    // Calculate billing
    const memberCount = members.length;
    const totalCount = memberCount + (owner ? 1 : 0); // Owner + members
    const monthlyAmount = totalCount * 29; // $29 per person per month

    return {
      agencyId: user.agencyId,
      memberCount: memberCount,
      ownerCount: owner ? 1 : 0,
      totalCount: totalCount,
      monthlyAmount: monthlyAmount,
      members: members,
      owner: owner,
    };
  },
});