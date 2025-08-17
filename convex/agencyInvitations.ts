import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";

// Helper function to generate secure invitation token
function generateInvitationToken(): string {
  return Math.random().toString(36).substr(2, 24) + Date.now().toString(36);
}

// === AGENCY INVITATION SYSTEM ===

// Send team member invitation (for API route use - validates via user ID)
export const sendAgencyInvitationViaAPI = mutation({
  args: {
    agencyId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    personalMessage: v.optional(v.string()),
    inviterUserId: v.string(),
  },
  handler: async (ctx, args) => {
    // Verify the inviter is the agency owner
    const membership = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency_user", (q) => 
        q.eq("agencyId", args.agencyId).eq("userId", args.inviterUserId)
      )
      .first();

    if (!membership || membership.role !== "owner") {
      throw new Error("Only agency owners can send invitations");
    }

    // Check for existing invitation
    const existingInvitation = await ctx.db
      .query("agencyInvitations")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("agencyId"), args.agencyId))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .first();

    if (existingInvitation) {
      throw new Error("An invitation is already pending for this email");
    }

    // Generate token and create invitation
    const token = generateInvitationToken();
    const expiresAt = Date.now() + (7 * 24 * 60 * 60 * 1000); // 7 days

    const invitationId = await ctx.db.insert("agencyInvitations", {
      agencyId: args.agencyId,
      email: args.email,
      name: args.name,
      inviterUserId: args.inviterUserId,
      token,
      role: "member",
      status: "pending",
      personalMessage: args.personalMessage,
      expiresAt,
      createdAt: Date.now(),
    });

    return { invitationId, token };
  },
});

// Validate invitation token
export const validateInvitationToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("agencyInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) {
      return { valid: false, error: "Invalid invitation token" };
    }

    if (invitation.status !== "pending") {
      return { valid: false, error: "Invitation has already been used or cancelled" };
    }

    if (invitation.expiresAt < Date.now()) {
      return { valid: false, error: "Invitation has expired" };
    }

    // Get agency details
    const agency = await ctx.db
      .query("agencies")
      .withIndex("by_custom_id", (q) => q.eq("id", invitation.agencyId))
      .first();

    // Get inviter details
    const inviter = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", invitation.inviterUserId))
      .first();

    return {
      valid: true,
      invitation,
      agency,
      inviter,
    };
  },
});

// Accept invitation (called during signup)
export const acceptInvitation = mutation({
  args: { 
    token: v.string(),
    userId: v.string(), // New user's Clerk ID
  },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("agencyInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation || invitation.status !== "pending") {
      throw new Error("Invalid or expired invitation");
    }

    if (invitation.expiresAt < Date.now()) {
      throw new Error("Invitation has expired");
    }

    // Update user with agency member role and custom agency ID
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.userId))
      .first();

    if (user) {
      await ctx.db.patch(user._id, {
        businessRole: "agency_member",
        customAgencyId: invitation.agencyId,
      });
    }

    // Create agency membership
    await ctx.db.insert("agencyMemberships", {
      agencyId: invitation.agencyId,
      userId: args.userId,
      role: "member",
      invitedAt: invitation.createdAt,
      joinedAt: Date.now(),
      invitedBy: invitation.inviterUserId,
    });

    // Mark invitation as accepted
    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedAt: Date.now(),
    });

    return { success: true, agencyId: invitation.agencyId };
  },
});

// Accept agency invitation (alias for API compatibility)
export const acceptAgencyInvitation = mutation({
  args: { 
    token: v.string(),
    userId: v.string(),
    userEmail: v.string(),
    userName: v.string(),
  },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("agencyInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation || invitation.status !== "pending") {
      throw new Error("Invalid or expired invitation");
    }

    if (invitation.expiresAt < Date.now()) {
      throw new Error("Invitation has expired");
    }

    // Update user with agency member role and custom agency ID
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.userId))
      .first();

    if (user) {
      await ctx.db.patch(user._id, {
        businessRole: "agency_member",
        customAgencyId: invitation.agencyId,
        updatedAt: Date.now(),
      });
    }

    // Create agency membership
    await ctx.db.insert("agencyMemberships", {
      agencyId: invitation.agencyId,
      userId: args.userId,
      role: "member",
      invitedAt: invitation.createdAt,
      joinedAt: Date.now(),
      invitedBy: invitation.inviterUserId,
    });

    // Mark invitation as accepted
    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedAt: Date.now(),
    });

    return { success: true, agencyId: invitation.agencyId };
  },
});

// Get pending invitations for agency
export const getPendingInvitations = query({
  args: { agencyId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agencyInvitations")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
  },
});

// Get pending invitations by email (for webhook handling)
export const getPendingInvitationsByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agencyInvitations")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
  },
});

// Mark invitation as accepted (for webhook handling)
export const markInvitationAccepted = mutation({
  args: { invitationId: v.id("agencyInvitations") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.invitationId, {
      status: "accepted",
      acceptedAt: Date.now(),
    });
    return { success: true };
  },
});

// Cancel invitation
export const cancelInvitation = mutation({
  args: { invitationId: v.id("agencyInvitations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) throw new Error("Invitation not found");

    // Verify the user can cancel this invitation
    if (invitation.inviterUserId !== identity.subject) {
      throw new Error("You can only cancel your own invitations");
    }

    await ctx.db.patch(args.invitationId, {
      status: "cancelled",
    });

    return { success: true };
  },
});

// Cancel agency invitation (alias for API compatibility)
export const cancelAgencyInvitation = mutation({
  args: { 
    invitationId: v.string(),
    cancelledBy: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Find invitation by custom ID or token
    const invitation = await ctx.db
      .query("agencyInvitations")
      .filter((q) => q.eq(q.field("_id"), args.invitationId))
      .first();
      
    if (!invitation) throw new Error("Invitation not found");

    // Verify the user can cancel this invitation
    if (invitation.inviterUserId !== identity.subject) {
      throw new Error("You can only cancel your own invitations");
    }

    await ctx.db.patch(invitation._id, {
      status: "cancelled",
    });

    return { success: true };
  },
});