import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Generate a secure random token
function generateInvitationToken(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Send client invitation
export const sendClientInvitation = mutation({
  args: {
    email: v.string(),
    inviterUserId: v.string(),
    inviterAgencyId: v.optional(v.string()),
    companyName: v.optional(v.string()),
    personalMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if there's already a pending invitation for this email
    const existingInvitation = await ctx.db
      .query("clientInvitations")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .first();

    if (existingInvitation) {
      throw new Error("An invitation is already pending for this email");
    }

    // Generate unique token
    const token = generateInvitationToken();
    
    // Set expiration to 7 days from now
    const expiresAt = Date.now() + (7 * 24 * 60 * 60 * 1000);

    // Create invitation
    const invitationId = await ctx.db.insert("clientInvitations", {
      email: args.email,
      inviterUserId: args.inviterUserId,
      inviterAgencyId: args.inviterAgencyId,
      token,
      companyName: args.companyName,
      personalMessage: args.personalMessage,
      status: "pending",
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
      .query("clientInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) {
      return { valid: false, error: "Invalid invitation token" };
    }

    if (invitation.status !== "pending") {
      return { valid: false, error: "Invitation is no longer valid" };
    }

    if (invitation.expiresAt < Date.now()) {
      return { valid: false, error: "Invitation has expired" };
    }

    // Get inviter details
    const inviter = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", invitation.inviterUserId))
      .first();

    let agencyName = null;
    if (invitation.inviterAgencyId) {
      const agency = await ctx.db
        .query("agencies")
        .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", invitation.inviterAgencyId!))
        .first();
      agencyName = agency?.name;
    }

    return {
      valid: true,
      invitation: {
        email: invitation.email,
        companyName: invitation.companyName,
        personalMessage: invitation.personalMessage,
        inviterName: inviter?.name,
        agencyName,
        createdAt: invitation.createdAt,
      },
    };
  },
});

// Accept invitation
export const acceptInvitation = mutation({
  args: {
    token: v.string(),
    clerkUserId: v.string(),
  },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("clientInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) {
      throw new Error("Invalid invitation token");
    }

    if (invitation.status !== "pending") {
      throw new Error("Invitation is no longer valid");
    }

    if (invitation.expiresAt < Date.now()) {
      throw new Error("Invitation has expired");
    }

    // Mark invitation as accepted
    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedAt: Date.now(),
    });

    // Update user with invitation relationship and set client role
    // Only update specific fields to avoid overwriting data set by webhook
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkUserId))
      .first();

    if (existingUser) {
      // Only patch fields that might not have been set by webhook or need updating
      const updateData: any = {
        businessRole: "client" as const,
        updatedAt: Date.now(),
      };
      
      // Only set invitation fields if they're not already set (to prevent overwriting webhook data)
      if (!existingUser.invitedByUserId) {
        updateData.invitedByUserId = invitation.inviterUserId;
      }
      if (!existingUser.invitedByAgencyId) {
        updateData.invitedByAgencyId = invitation.inviterAgencyId;
      }
      if (!existingUser.agencyId) {
        updateData.agencyId = invitation.inviterAgencyId;
      }
      
      await ctx.db.patch(existingUser._id, updateData);
    } else {
      // Create user if doesn't exist (edge case - webhook should have created it)
      await ctx.db.insert("users", {
        clerkId: args.clerkUserId,
        email: invitation.email,
        name: "",
        businessRole: "client" as const,
        invitedByUserId: invitation.inviterUserId,
        invitedByAgencyId: invitation.inviterAgencyId,
        agencyId: invitation.inviterAgencyId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    // Create entry in clients table for the client-agency/freelancer relationship
    // Check if client relationship already exists to prevent duplicates
    const existingClient = await ctx.db
      .query("clients")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkUserId))
      .filter((q) => q.eq(q.field("assignedToId"), invitation.inviterUserId))
      .first();

    if (!existingClient) {
      await ctx.db.insert("clients", {
        clerkId: args.clerkUserId,
        assignedToId: invitation.inviterUserId, // The freelancer or agency owner who invited them
        assignedMemberId: invitation.inviterAgencyId ? invitation.inviterUserId : undefined, // If agency, the specific member
        companyName: invitation.companyName,
        status: "active" as const, // Client becomes active when they accept invitation
        assignedAt: Date.now(),
      });
    }

    return { success: true };
  },
});

// Get pending invitations for an inviter
export const getPendingInvitations = query({
  args: { inviterUserId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("clientInvitations")
      .withIndex("by_inviter", (q) => q.eq("inviterUserId", args.inviterUserId))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
  },
});

// Cancel invitation
export const cancelInvitation = mutation({
  args: { invitationId: v.id("clientInvitations") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.invitationId, {
      status: "cancelled",
    });
    return { success: true };
  },
});

// Get invitations by email (for webhook processing)
export const getInvitationsByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("clientInvitations")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
  },
});