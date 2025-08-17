import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";

// Helper function to generate custom agency ID
function generateCustomAgencyId(): string {
  return `agency_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}


// Public version for client use
export const getAgencyMembers = query({
  args: { agencyId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .collect();
  },
});

// Internal version for server use
export const getAgencyMembersInternal = internalQuery({
  args: { agencyId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .collect();
  },
});


export const getCurrentUserAgency = internalQuery({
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

    // Get the agency
    return await ctx.db
      .query("agencies")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", user.agencyId!))
      .first();
  },
});

export const updateAgencyName = internalMutation({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Get current user
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user?.agencyId) throw new Error("User is not part of an agency");
    if (user.businessRole !== "agency_owner") throw new Error("Only agency owners can update agency name");

    // Get the agency
    const agency = await ctx.db
      .query("agencies")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", user.agencyId!))
      .first();

    if (!agency) throw new Error("Agency not found");

    // Update agency name
    await ctx.db.patch(agency._id, {
      name: args.name,
    });

    return agency._id;
  },
});

// Public version for webhooks
