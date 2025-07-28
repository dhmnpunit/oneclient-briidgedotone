import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(), // Reference to Clerk user ID
    email: v.string(),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"), 
      v.literal("freelancer"),
      v.literal("client")
    ),
    agencyId: v.optional(v.string()), // Reference to Clerk organization ID
    invitedByUserId: v.optional(v.string()), // Who invited this client
    invitedByAgencyId: v.optional(v.string()), // Which agency invited them
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_email", ["email"])
    .index("by_agency", ["agencyId"]),
    
  agencies: defineTable({
    clerkOrgId: v.string(), // Reference to Clerk organization ID
    name: v.string(),
    ownerId: v.string(), // Clerk user ID of owner
    settings: v.optional(v.object({})),
    createdAt: v.number(),
  }).index("by_clerk_org_id", ["clerkOrgId"]),
  
  clients: defineTable({
    clerkId: v.string(), // Client's Clerk user ID
    assignedToId: v.string(), // Agency or Freelancer Clerk user ID
    assignedMemberId: v.optional(v.string()), // Specific agency member
    companyName: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("inactive")),
    assignedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_assigned_to", ["assignedToId"])
    .index("by_assigned_member", ["assignedMemberId"]),

  clientInvitations: defineTable({
    email: v.string(),
    inviterUserId: v.string(), // Agency owner/freelancer Clerk ID
    inviterAgencyId: v.optional(v.string()), // Agency Clerk org ID (if agency)
    token: v.string(), // Unique invitation token
    companyName: v.optional(v.string()),
    personalMessage: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"), 
      v.literal("expired"),
      v.literal("cancelled")
    ),
    expiresAt: v.number(),
    createdAt: v.number(),
    acceptedAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"])
    .index("by_inviter", ["inviterUserId"])
    .index("by_agency", ["inviterAgencyId"])
    .index("by_status", ["status"]),
});