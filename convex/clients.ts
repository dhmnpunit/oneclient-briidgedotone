import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get clients assigned to a specific agency member
export const getAssignedClients = query({
  args: { memberId: v.string() },
  handler: async (ctx, args) => {
    console.log("🔍 Getting assigned clients for member:", args.memberId);
    
    // First get the clients assigned to this member
    const clients = await ctx.db
      .query("clients")
      .withIndex("by_assigned_member", (q) =>
        q.eq("assignedMemberId", args.memberId)
      )
      .collect();
      
    console.log("✅ Found assigned clients:", clients.length, clients.map(c => ({ 
      email: c.email, 
      assignedMemberId: c.assignedMemberId,
      status: c.status 
    })));

    // Get the user details for each client
    const clientsWithDetails = await Promise.all(
      clients.map(async (client) => {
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
          name: user?.name || client.name || client.email?.split('@')[0] || 'Pending Client',
          email: user?.email || client.email || '',
          phone: user?.phone || client.phone || "",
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
          name: user?.name || client.name || client.email?.split('@')[0] || "Pending Client",
          email: user?.email || client.email || "",
          phone: user?.phone || client.phone || "",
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

// Get all clients for agency owners
export const getAgencyClients = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // Get all clients assigned to this agency owner (or their agency members)
    const clients = await ctx.db
      .query("clients")
      .withIndex("by_assigned_to", (q) => q.eq("assignedToId", args.ownerId))
      .collect();

    // Get the user details for each client
    const clientsWithDetails = await Promise.all(
      clients.map(async (client) => {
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
          name: user?.name || client.name || client.email?.split('@')[0] || 'Pending Client',
          email: user?.email || client.email || '',
          phone: user?.phone || client.phone || "",
          status: client.status,
          assignedAt: client.assignedAt,
          totalProjects,
          activeProjects,
          joinedDate: new Date(client.assignedAt).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          }),
          projects: totalProjects,
          id: client._id, // Add id for compatibility
          avatarColors: ['#92A1C6', '#146A7C', '#F0AB3D', '#C271B4', '#C20D90'], // Default colors
        };
      })
    );

    return clientsWithDetails.sort((a, b) => b.assignedAt - a.assignedAt); // Newest first
  },
});

// Get client by user ID (for client settings page)
export const getClientByUserId = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // First check if user exists in users table
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();
    
    if (!user) return null;
    
    // Check if user has client role
    if (user.businessRole !== "client") {
      return null;
    }
    
    // Return basic client info (name from user record)
    return {
      _id: user._id,
      clerkId: user.clerkId,
      name: user.name,
      email: user.email,
      phone: user.phone,
    };
  },
});

// Update a client
export const updateClient = mutation({
  args: { 
    clientId: v.id("clients"),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Get the client to verify ownership
    const client = await ctx.db.get(args.clientId);
    if (!client) throw new Error("Client not found");

    // Verify the user owns this client
    if (client.assignedToId !== identity.subject) {
      throw new Error("You can only update your own clients");
    }

    // Update the client record
    const updateData: any = {};
    if (args.name !== undefined) updateData.name = args.name;
    if (args.email !== undefined) updateData.email = args.email;
    if (args.phone !== undefined) updateData.phone = args.phone;
    
    await ctx.db.patch(args.clientId, updateData);

    // If there's an associated user record, update that too
    if (client.clerkId) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", client.clerkId!))
        .first();
      
      if (user) {
        const userUpdateData: any = {};
        if (args.name !== undefined) userUpdateData.name = args.name;
        if (args.phone !== undefined) userUpdateData.phone = args.phone;
        
        if (Object.keys(userUpdateData).length > 0) {
          await ctx.db.patch(user._id, userUpdateData);
        }
      }
    }

    return { success: true };
  },
});

// Delete a client
export const deleteClient = mutation({
  args: { 
    clientId: v.id("clients"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Get the client to verify ownership
    const client = await ctx.db.get(args.clientId);
    if (!client) throw new Error("Client not found");

    // Verify the user owns this client
    if (client.assignedToId !== identity.subject) {
      throw new Error("You can only delete your own clients");
    }

    // Check if client has active projects
    const projects = await ctx.db
      .query("projects")
      .filter((q) => q.eq(q.field("clientId"), client.clerkId || ""))
      .collect();

    const activeProjects = projects.filter(p => 
      p.status === "in_progress" || p.status === "planned"
    );

    if (activeProjects.length > 0) {
      throw new Error(`Cannot delete client with ${activeProjects.length} active projects`);
    }

    // Delete the client
    await ctx.db.delete(args.clientId);

    return { success: true };
  },
});