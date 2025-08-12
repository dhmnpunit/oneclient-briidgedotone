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
        // Skip if clerkId is not set (pending clients)
        let user = null;
        let projects: any[] = [];
        
        if (client.clerkId) {
          user = await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", client.clerkId!))
            .first();

          projects = await ctx.db
            .query("projects")
            .filter((q) => q.eq(q.field("clientId"), client.clerkId!))
            .collect();
        }

        const totalProjects = projects.length;
        const activeProjects = projects.filter(p => p.status === "in_progress").length;

        return {
          _id: client._id,
          clerkId: client.clerkId,
          name: user?.name || client.email?.split('@')[0] || 'Pending Client',
          email: user?.email || client.email || '',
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

// Removed: createFreelancerClient mutation (was creating fake users)

// Get clients for a freelancer with real project data
export const getFreelancerClients = query({
  args: { freelancerId: v.string() },
  handler: async (ctx, args) => {
    // Get clients assigned to this freelancer
    const clients = await ctx.db
      .query("clients")
      .withIndex("by_assigned_to", (q) => q.eq("assignedToId", args.freelancerId))
      .collect();

    // Get user details and project counts for each client
    const clientsWithDetails = await Promise.all(
      clients.map(async (client) => {
        // Skip if clerkId is not set (pending clients)
        let user = null;
        let projects: any[] = [];
        
        if (client.clerkId) {
          user = await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", client.clerkId!))
            .first();

          projects = await ctx.db
            .query("projects")
            .filter((q) => q.eq(q.field("clientId"), client.clerkId!))
            .collect();
        }

        return {
          _id: client._id,
          clerkId: client.clerkId,
          name: user?.name || client.email?.split('@')[0] || "Pending Client",
          email: user?.email || client.email || "",
          company: user?.company || client.companyName || "Company",
          phone: user?.phone || "",
          status: client.status, // lead, pending, active, inactive
          projects: projects.length,
          joinedDate: new Date(client.assignedAt).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          }),
          createdAt: client.assignedAt,
        };
      })
    );

    return clientsWithDetails.sort((a, b) => b.createdAt - a.createdAt); // Newest first
  },
});