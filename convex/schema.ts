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
});