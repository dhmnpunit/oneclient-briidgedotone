import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get clients assigned to a specific agency member
export const getAssignedClients = query({
  args: { memberId: v.string() },
  handler: async (ctx, args) => {
    // First get the clients assigned to this member
    const clients = await ctx.db
      .query("clients")
      .withIndex("by_assigned_member", (q) =>
        q.eq("assignedMemberId", args.memberId)
      )
      .collect();

    // Get the user details for each client
    const clientsWithDetails = await Promise.all(
      clients.map(async (client) => {
        const user = await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", client.clerkId))
          .first();

        // Get project counts for this client
        const projects = await ctx.db
          .query("projects")
          .filter((q) => q.eq(q.field("clientId"), client.clerkId))
          .collect();

        const totalProjects = projects.length;
        const activeProjects = projects.filter(p => p.status === "in_progress").length;

        return {
          _id: client._id,
          clerkId: client.clerkId,
          name: user?.name,
          email: user?.email || "",
          company: user?.company || client.companyName,
          status: client.status,
          assignedAt: client.assignedAt,
          totalProjects,
          activeProjects,
        };
      })
    );

    return clientsWithDetails;
  },
});

// Create a new client for a freelancer (simplified approach)
export const createFreelancerClient = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    company: v.optional(v.string()),
    phone: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("inactive"))
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    // Create a basic user record for the client
    const clientUserId = await ctx.db.insert("users", {
      clerkId: `temp-${Date.now()}-${Math.random().toString(36)}`, // Temporary ID for now
      email: args.email,
      name: args.name,
      businessRole: "client",
      company: args.company,
      phone: args.phone,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Create the client relationship
    const clientId = await ctx.db.insert("clients", {
      clerkId: `temp-${Date.now()}-${Math.random().toString(36)}`, // Will match the user record
      assignedToId: identity.subject, // The freelancer who created this client
      companyName: args.company,
      status: args.status,
      assignedAt: Date.now(),
    });

    return { clientUserId, clientId };
  },
});