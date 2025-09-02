import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

// Helper function to generate custom agency ID
function generateCustomAgencyId(): string {
  return `agency_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// === CUSTOM AGENCY MANAGEMENT FUNCTIONS ===

// Create new agency with custom ID
export const createCustomAgency = mutation({
  args: {
    name: v.string(),
    ownerId: v.string(), // Clerk user ID
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    // Verify the user is creating agency for themselves
    if (identity.subject !== args.ownerId) {
      throw new Error("Can only create agency for yourself");
    }
    
    const customId = generateCustomAgencyId();
    
    // Create agency
    const agencyId = await ctx.db.insert("agencies", {
      id: customId,
      name: args.name,
      ownerId: args.ownerId,
      createdAt: Date.now(),
    });

    // Create owner membership
    await ctx.db.insert("agencyMemberships", {
      agencyId: customId,
      userId: args.ownerId,
      role: "owner",
      joinedAt: Date.now(),
    });

    return { agencyId, customId };
  },
});

// Get agency by custom ID
export const getAgencyByCustomId = query({
  args: { customId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agencies")
      .withIndex("by_custom_id", (q) => q.eq("id", args.customId))
      .first();
  },
});

// Get agency members using custom system
export const getCustomAgencyMembers = query({
  args: { agencyId: v.string() },
  handler: async (ctx, args) => {
    const memberships = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .collect();

    // Get user details for each member
    const members = [];
    for (const membership of memberships) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", membership.userId))
        .first();
      
      if (user) {
        members.push({
          ...user,
          membershipRole: membership.role,
          joinedAt: membership.joinedAt,
        });
      }
    }
    
    return members;
  },
});

// Get user's custom agency membership
export const getUserAgencyMembership = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!membership) return null;

    const agency = await ctx.db
      .query("agencies")
      .withIndex("by_custom_id", (q) => q.eq("id", membership.agencyId))
      .first();

    return {
      membership,
      agency,
    };
  },
});

// Create agency membership (for webhook handling)
export const createMembership = mutation({
  args: {
    agencyId: v.string(),
    userId: v.string(),
    role: v.union(v.literal("owner"), v.literal("member")),
    invitedBy: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const membershipId = await ctx.db.insert("agencyMemberships", {
      agencyId: args.agencyId,
      userId: args.userId,
      role: args.role,
      joinedAt: Date.now(),
      invitedBy: args.invitedBy,
    });

    return { membershipId };
  },
});

// Update agency name
export const updateAgencyName = mutation({
  args: {
    agencyId: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Verify user is owner of this agency
    const membership = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency_user", (q) => 
        q.eq("agencyId", args.agencyId).eq("userId", identity.subject)
      )
      .first();

    if (!membership || membership.role !== "owner") {
      throw new Error("Only agency owners can update agency name");
    }

    // Update agency name
    const agency = await ctx.db
      .query("agencies")
      .withIndex("by_custom_id", (q) => q.eq("id", args.agencyId))
      .first();

    if (!agency) throw new Error("Agency not found");

    await ctx.db.patch(agency._id, {
      name: args.name,
    });

    return { success: true };
  },
});

// Remove agency member
export const removeMember = mutation({
  args: {
    agencyId: v.string(),
    memberUserId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Verify user is owner of this agency
    const ownerMembership = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency_user", (q) => 
        q.eq("agencyId", args.agencyId).eq("userId", identity.subject)
      )
      .first();

    if (!ownerMembership || ownerMembership.role !== "owner") {
      throw new Error("Only agency owners can remove members");
    }

    // Find the member to remove
    const memberToRemove = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency_user", (q) => 
        q.eq("agencyId", args.agencyId).eq("userId", args.memberUserId)
      )
      .first();

    if (!memberToRemove) {
      throw new Error("Member not found");
    }

    // Cannot remove owner
    if (memberToRemove.role === "owner") {
      throw new Error("Cannot remove agency owner");
    }

    // Remove the membership
    await ctx.db.delete(memberToRemove._id);

    return { success: true };
  },
});

