import { v } from "convex/values";
import { internalMutation, internalQuery, query, mutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Generate a secure random token
function generateInvitationToken(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Send client invitation
export const sendClientInvitation = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.string(),
    phone: v.optional(v.string()),
    inviterUserId: v.string(),
    inviterAgencyId: v.optional(v.string()),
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
      name: args.name,
      email: args.email,
      phone: args.phone,
      inviterUserId: args.inviterUserId,
      inviterAgencyId: args.inviterAgencyId,
      token,
      personalMessage: args.personalMessage,
      status: "pending",
      expiresAt,
      createdAt: Date.now(),
    });

    // Create client record immediately with pending status
    // If there's an agency, the client is assigned to the agency owner but managed by the inviting member
    let finalAssignedToId = args.inviterUserId;
    let finalAssignedMemberId = undefined;
    
    if (args.inviterAgencyId) {
      // Get the agency to find the owner
      const agency = await ctx.db
        .query("agencies")
        .withIndex("by_custom_id", (q) => q.eq("id", args.inviterAgencyId))
        .first();
      
      if (agency) {
        finalAssignedToId = agency.ownerId; // Assign to agency owner
        finalAssignedMemberId = args.inviterUserId; // But managed by the member who sent invite
      }
    }
    
    await ctx.db.insert("clients", {
      clerkId: "", // Will be filled when client accepts invitation
      email: args.email, // Store email for now
      name: args.name, // Store name from invitation
      phone: args.phone, // Store phone from invitation
      assignedToId: finalAssignedToId,
      assignedMemberId: finalAssignedMemberId,
      status: "pending" as const,
      invitationToken: token, // Link to invitation
      assignedAt: Date.now(),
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
        name: invitation.name,
        email: invitation.email,
        phone: invitation.phone,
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

    // Update user with invitation relationship and set client role
    // Note: We mark the invitation as accepted at the END to avoid issues if client creation fails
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
        name: invitation.name || "",
        phone: invitation.phone,
        businessRole: "client" as const,
        invitedByUserId: invitation.inviterUserId,
        invitedByAgencyId: invitation.inviterAgencyId,
        agencyId: invitation.inviterAgencyId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    // Update existing client record (created when invitation was sent) to active status
    const existingClient = await ctx.db
      .query("clients")
      .withIndex("by_invitation_token", (q) => q.eq("invitationToken", args.token))
      .first();

    if (existingClient) {
      await ctx.db.patch(existingClient._id, {
        clerkId: args.clerkUserId, // Now we have the actual Clerk user ID
        status: "active" as const, // Activate the client
        email: undefined, // Clear email since we now have clerkId
      });
    } else {
      // Fallback: create client record if somehow it doesn't exist
      // Use same logic as in sendClientInvitation
      let finalAssignedToId = invitation.inviterUserId;
      let finalAssignedMemberId = undefined;
      
      if (invitation.inviterAgencyId) {
        // Get the agency to find the owner
        const agency = await ctx.db
          .query("agencies")
          .withIndex("by_custom_id", (q) => q.eq("id", invitation.inviterAgencyId))
          .first();
        
        if (agency) {
          finalAssignedToId = agency.ownerId; // Assign to agency owner
          finalAssignedMemberId = invitation.inviterUserId; // But managed by the member who sent invite
        }
      }
      
      await ctx.db.insert("clients", {
        clerkId: args.clerkUserId,
        assignedToId: finalAssignedToId,
        assignedMemberId: finalAssignedMemberId,
        status: "active" as const,
        assignedAt: Date.now(),
      });
    }

    // Mark invitation as accepted only after everything else succeeds
    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedAt: Date.now(),
    });

    return { success: true };
  },
});

// Get pending invitations for an inviter (public version for client use)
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

// Internal version for server use
export const getPendingInvitationsInternal = internalQuery({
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
export const cancelInvitation = internalMutation({
  args: { invitationId: v.id("clientInvitations") },
  handler: async (ctx, args) => {
    // Get invitation to find the token
    const invitation = await ctx.db.get(args.invitationId);
    
    // Update invitation status
    await ctx.db.patch(args.invitationId, {
      status: "cancelled",
    });
    
    // Update corresponding client record to inactive
    if (invitation) {
      const client = await ctx.db
        .query("clients")
        .withIndex("by_invitation_token", (q) => q.eq("invitationToken", invitation.token))
        .first();
      
      if (client) {
        await ctx.db.patch(client._id, {
          status: "inactive" as const,
        });
      }
    }
    
    return { success: true };
  },
});

// Get invitations by email (for webhook processing) - internal version
export const getInvitationsByEmailInternal = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("clientInvitations")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
  },
});

// Public version for webhooks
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