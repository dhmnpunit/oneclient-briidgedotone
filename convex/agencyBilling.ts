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
    const monthlyAmount = totalCount * 29; // Legacy calculation - will be updated with new pricing tiers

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
    if (!identity) {
      console.log('No identity found for agency billing query');
      return null;
    }

    // Get current user
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    console.log('Current user for billing:', user?.clerkId, 'Role:', user?.businessRole, 'CustomAgencyId:', user?.customAgencyId);

    if (!user?.customAgencyId) {
      console.log('User has no customAgencyId, returning null for billing');
      return null;
    }

    // Get agency members using custom agency system
    const agencyMemberships = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency", (q) => q.eq("agencyId", user.customAgencyId!))
      .collect();

    // Get user details for each member
    const members = [];
    let owner = null;
    
    for (const membership of agencyMemberships) {
      const memberUser = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", membership.userId))
        .first();
      
      if (memberUser) {
        if (membership.role === "owner") {
          owner = memberUser;
        } else {
          members.push(memberUser);
        }
      }
    }

    console.log('Agency billing calculation:', {
      customAgencyId: user.customAgencyId,
      membersFound: members.length,
      ownerFound: !!owner,
      ownerRole: owner?.businessRole
    });

    // Calculate billing
    const memberCount = members.length;
    const totalCount = memberCount + (owner ? 1 : 0); // Owner + members
    const monthlyAmount = totalCount * 29; // Legacy calculation - will be updated with new pricing tiers

    console.log('Final billing amounts:', {
      memberCount,
      totalCount,
      monthlyAmount
    });

    return {
      agencyId: user.customAgencyId,
      memberCount: memberCount,
      ownerCount: owner ? 1 : 0,
      totalCount: totalCount,
      monthlyAmount: monthlyAmount,
      members: members,
      owner: owner,
    };
  },
});