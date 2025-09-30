import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { logActivity } from "./lib/activityLogger";

// Create a new project
export const createProject = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    clientId: v.string(),
    ownerId: v.string(),
    agencyId: v.optional(v.string()),
    status: v.optional(v.union(
      v.literal("planned"),
      v.literal("in_progress"), 
      v.literal("on_hold"),
      v.literal("completed"),
      v.literal("cancelled")
    )),
    priority: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("urgent")
    )),
    dueDate: v.optional(v.number()),
    budget: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projects", {
      title: args.title,
      description: args.description,
      clientId: args.clientId,
      ownerId: args.ownerId,
      agencyId: args.agencyId,
      status: args.status || "planned",
      priority: args.priority || "medium",
      startDate: Date.now(),
      dueDate: args.dueDate,
      budget: args.budget,
      progress: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Update an existing project
export const updateProject = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(v.union(
      v.literal("planned"),
      v.literal("in_progress"), 
      v.literal("on_hold"),
      v.literal("completed"),
      v.literal("cancelled")
    )),
    priority: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("urgent")
    )),
    dueDate: v.optional(v.number()),
    budget: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { projectId, ...updates } = args;
    
    // Get old project for comparison
    const oldProject = await ctx.db.get(projectId);
    if (!oldProject) throw new Error("Project not found");
    
    // Only update fields that are provided
    const updateData: any = { updatedAt: Date.now() };
    
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.dueDate !== undefined) updateData.dueDate = updates.dueDate;
    if (updates.budget !== undefined) updateData.budget = updates.budget;
    
    const result = await ctx.db.patch(projectId, updateData);
    
    // Log activity if status changed (most important for clients)
    if (updates.status && updates.status !== oldProject.status) {
      await logActivity(ctx.db, {
        type: "project_status_changed",
        description: `Project "${oldProject.title}" moved to ${updates.status.replace('_', ' ')}`,
        actorId: "system", // Could get from auth context
        projectId: projectId,
        entityId: projectId,
        metadata: { oldStatus: oldProject.status, newStatus: updates.status },
        visibleToClient: true,
      });
    }
    
    return result;
  },
});

// Delete a project
export const deleteProject = mutation({
  args: {
    projectId: v.id("projects"),
  },
  handler: async (ctx, args) => {
    // Delete related data first to avoid foreign key issues
    
    // Delete all tasks for this project
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    
    for (const task of tasks) {
      await ctx.db.delete(task._id);
    }
    
    // Delete all project assignments
    const assignments = await ctx.db
      .query("projectAssignments")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    
    for (const assignment of assignments) {
      await ctx.db.delete(assignment._id);
    }
    
    // Finally delete the project itself
    await ctx.db.delete(args.projectId);
  },
});

// Get projects by owner (agency owner or freelancer) with client information
export const getProjectsByOwner = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // First get the user to check their role
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.ownerId))
      .first();
    
    if (!user) {
      return [];
    }
    
    let projects = [];
    
    // If agency owner, return all agency projects
    if (user.businessRole === "agency_owner") {
      projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
        .collect();
    }
    // If agency member, return only assigned projects
    else if (user.businessRole === "agency_member") {
      // Get assignments for this user
      const assignments = await ctx.db
        .query("projectAssignments")
        .withIndex("by_user", (q) => q.eq("userId", args.ownerId))
        .collect();
      
      // Get the projects for these assignments
      const projectIds = assignments.map(a => a.projectId);
      
      for (const projectId of projectIds) {
        const project = await ctx.db.get(projectId);
        if (project) {
          projects.push(project);
        }
      }
    }
    // For freelancers and others, return their owned projects
    else {
      projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
        .collect();
    }
    
    // Enrich projects with client information
    const enrichedProjects = [];
    for (const project of projects) {
      // Get client information
      const client = await ctx.db
        .query("users")
        .filter((q) => q.eq(q.field("clerkId"), project.clientId))
        .first();
      
      enrichedProjects.push({
        ...project,
        clientName: client?.name || client?.email || project.clientId,
        clientCompany: client?.company,
      });
    }
    
    return enrichedProjects;
  },
});

// Get projects by client with enriched data
export const getProjectsByClient = query({
  args: { clientId: v.string() },
  handler: async (ctx, args) => {
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .collect();
    
    if (projects.length === 0) {
      return [];
    }

    // Filter projects based on assignment status
    const filteredProjects = await Promise.all(
      projects.map(async (project) => {
        // Get project owner to check their role
        const owner = await ctx.db
          .query("users")
          .filter((q) => q.eq(q.field("clerkId"), project.ownerId))
          .first();
        
        // If no owner found, skip this project
        if (!owner) return null;
        
        // For freelancers, show all projects
        if (owner.businessRole === "freelancer") {
          return project;
        }
        
        // For agencies, only show projects with team assignments
        if (owner.businessRole === "agency_owner" || owner.businessRole === "agency_member") {
          const assignments = await ctx.db
            .query("projectAssignments")
            .withIndex("by_project", (q) => q.eq("projectId", project._id))
            .collect();
          
          return assignments.length > 0 ? project : null;
        }
        
        // Default: show project (fallback)
        return project;
      })
    );

    const visibleProjects = filteredProjects.filter(p => p !== null);
    
    // Enrich each visible project with additional data
    const enrichedProjects = await Promise.all(
      visibleProjects.map(async (project) => {
        // Get tasks for this project
        const tasks = await ctx.db
          .query("tasks")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();
        
        // Simple logic: Get team based on who the client is working with
        let teamMembers: Array<{ id: string; name: string; role: string }> = [];
        
        // Get the client to see who they're working with
        const client = await ctx.db
          .query("users")
          .filter((q) => q.eq(q.field("clerkId"), project.clientId))
          .first();
        
        console.log('Client data:', client ? { clerkId: client.clerkId, invitedByUserId: client.invitedByUserId, invitedByAgencyId: client.invitedByAgencyId } : 'not found');
        
        if (client && client.invitedByAgencyId) {
          // Client was invited by agency - show assigned team members for this project
          const assignments = await ctx.db
            .query("projectAssignments")
            .withIndex("by_project", (q) => q.eq("projectId", project._id))
            .collect();
          
          if (assignments.length > 0) {
            const assignedMembers = await Promise.all(
              assignments.map(async (assignment) => {
                const user = await ctx.db
                  .query("users")
                  .filter((q) => q.eq(q.field("clerkId"), assignment.userId))
                  .first();
                return user ? { 
                  id: user.clerkId, 
                  name: user.name || user.email || 'Team Member',
                  role: assignment.role || 'Team Member'
                } : null;
              })
            );
            teamMembers = assignedMembers.filter(m => m !== null);
          }
        } else if (client && client.invitedByUserId) {
          // Client was invited by freelancer - show the freelancer
          const freelancer = await ctx.db
            .query("users")
            .filter((q) => q.eq(q.field("clerkId"), client.invitedByUserId))
            .first();
          
          if (freelancer) {
            teamMembers = [{
              id: freelancer.clerkId,
              name: freelancer.name || freelancer.email || 'Freelancer',
              role: 'Freelancer'
            }];
          }
        }
        
        // Get document count for this project
        const documents = await ctx.db
          .query("projectDocuments")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .filter((q) => q.eq(q.field("visibleToClient"), true))
          .collect();
        
        
        return {
          ...project,
          tasks: tasks.map(t => ({
            id: t._id,
            title: t.title,
            completed: t.status === "completed"
          })),
          teamMembers: teamMembers,
          documentCount: documents.length,
        };
      })
    );
    
    return enrichedProjects;
  },
});

// Get single project by ID
export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});

// Get clients for project assignment (both accepted and pending)
// Get clients for a user based on their project assignments
export const getClientsForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get project assignments for the user
    const userAssignments = await ctx.db
      .query("projectAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    
    if (userAssignments.length === 0) {
      return [];
    }
    
    // Get project IDs from assignments
    const projectIds = userAssignments.map(assignment => assignment.projectId);
    
    // Get projects for these assignments
    const assignedProjects = await ctx.db
      .query("projects")
      .collect()
      .then(projects => projects.filter(project => projectIds.includes(project._id)));
    
    if (assignedProjects.length === 0) {
      return [];
    }
    
    // Get unique client IDs from assigned projects
    const clientIds = [...new Set(assignedProjects.map(project => project.clientId))];
    
    // Get client details
    const clients = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("businessRole"), "client"))
      .collect();
    
    // Return clients that are in the assigned projects
    return clients
      .filter(client => clientIds.includes(client.clerkId))
      .map(client => ({
        id: client.clerkId,
        name: client.name,
        email: client.email,
        avatar: client.avatar,
        avatarColors: ['#92A1C6', '#146A7C', '#F0AB3D', '#C271B4', '#C20D90'], // Same as clients page
        projectCount: assignedProjects.filter(p => p.clientId === client.clerkId).length
      }));
  },
});

export const getClientsForOwner = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // Get accepted clients from users table
    const acceptedClients = await ctx.db
      .query("users")
      .filter((q) => 
        q.and(
          q.eq(q.field("businessRole"), "client"),
          q.or(
            q.eq(q.field("invitedByUserId"), args.ownerId),
            q.eq(q.field("invitedByAgencyId"), args.ownerId)
          )
        )
      )
      .collect();

    // Get pending invitations
    const pendingInvitations = await ctx.db
      .query("clientInvitations")
      .filter((q) => 
        q.and(
          q.eq(q.field("inviterUserId"), args.ownerId),
          q.eq(q.field("status"), "pending")
        )
      )
      .collect();

    // Combine both sources into a unified format
    const allClients = [
      // Accepted clients
      ...acceptedClients.map(client => ({
        id: client.clerkId,
        name: client.name,
        email: client.email,
        type: "accepted" as const,
      })),
      // Pending invitations
      ...pendingInvitations.map(invitation => ({
        id: `invitation-${invitation._id}`,
        name: invitation.email.split('@')[0] || 'Unknown',
        email: invitation.email,
        type: "pending" as const,
      }))
    ];

    return allClients;
  },
});

// Note: Agency members are now fetched via customAgencies.getCustomAgencyMembers
// This ensures we use the proper custom agency system with agencyMemberships table

// Get all projects accessible to a user (owned, assigned as team member, or client)
export const getProjectsForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get user to check role
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();

    if (!user) return [];

    // For clients, get projects where they are the client
    if (user.businessRole === "client") {
      const clientProjects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q) => q.eq("clientId", args.userId))
        .collect();
      return clientProjects;
    }

    // For non-clients, get owned and assigned projects
    // Get owned projects
    const ownedProjects = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
      .collect();

    // Get assigned projects (where user is a team member)
    const assignments = await ctx.db
      .query("projectAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const assignedProjects = [];
    for (const assignment of assignments) {
      const project = await ctx.db.get(assignment.projectId);
      if (project) {
        assignedProjects.push(project);
      }
    }

    // Combine and deduplicate projects
    const allProjects = [...ownedProjects];
    assignedProjects.forEach(assignedProject => {
      if (!allProjects.find(p => p._id === assignedProject._id)) {
        allProjects.push(assignedProject);
      }
    });

    return allProjects;
  },
});

// Get agency members for current user's agency
export const getAgencyMembersForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get user to check their role and agency
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();
    
    if (!user) return [];
    
    // For agency owners, use their clerkId as the agencyId
    // For agency members, use their agencyId field
    const agencyId = user.businessRole === "agency_owner" ? user.clerkId : user.agencyId;
    
    if (!agencyId) return [];
    
    // Get all members from agencyMemberships table (custom agency system)
    const memberships = await ctx.db
      .query("agencyMemberships")
      .withIndex("by_agency", (q) => q.eq("agencyId", agencyId))
      .collect();
    
    // Get user details for each member
    const members = [];
    for (const membership of memberships) {
      const memberUser = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", membership.userId))
        .first();
      
      if (memberUser) {
        members.push(memberUser);
      }
    }
    
    // Also include the agency owner if they're not already in the list
    if (user.businessRole === "agency_owner" && !members.find(m => m.clerkId === user.clerkId)) {
      members.push(user);
    }
    
    return members;
  },
});

// Get total revenue from completed projects for an owner
export const getTotalRevenue = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // Get all completed projects for this owner
    const completedProjects = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    // Sum up the budget from all completed projects
    const totalRevenue = completedProjects.reduce((total, project) => {
      return total + (project.budget || 0);
    }, 0);

    return totalRevenue;
  },
});

// Get revenue metrics for dashboard
export const getRevenueMetrics = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // Get all projects for this owner
    const allProjects = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .collect();

    // Calculate total revenue from completed projects
    const completedProjects = allProjects.filter(p => p.status === "completed");
    const totalRevenue = completedProjects.reduce((total, project) => {
      return total + (project.budget || 0);
    }, 0);

    // Calculate revenue from last month (mock for now - would need completion dates)
    const lastMonthRevenue = totalRevenue * 0.89; // Simulating 11% growth
    const revenueChangePercent = lastMonthRevenue > 0 
      ? ((totalRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
      : 0;

    // Calculate active projects count
    const activeProjects = allProjects.filter(p => 
      p.status === "in_progress" || p.status === "planned"
    ).length;

    // Calculate team utilization based on active projects and team size
    // This is simplified - real calculation would consider task assignments
    const teamMembers = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("agencyId"), args.ownerId))
      .collect();
    
    const teamSize = teamMembers.length || 1;
    const projectsPerMember = activeProjects / teamSize;
    const teamUtilization = Math.min(100, Math.round(projectsPerMember * 25)); // Assuming 4 projects = 100% utilization

    // Calculate monthly revenue data for chart
    const monthlyRevenue = Array.from({ length: 12 }, (_, index) => {
      const month = new Date();
      month.setMonth(month.getMonth() - (11 - index));
      month.setDate(1);
      month.setHours(0, 0, 0, 0);
      
      const nextMonth = new Date(month);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      
      const monthStart = month.getTime();
      const monthEnd = nextMonth.getTime();
      
      const monthName = month.toLocaleDateString('en-US', { month: 'short' });
      
      // Calculate revenue for this month from completed projects
      const monthRevenue = completedProjects
        .filter(project => {
          const completedAt = project.completedAt;
          return completedAt && completedAt >= monthStart && completedAt < monthEnd;
        })
        .reduce((total, project) => total + (project.budget || 0), 0);
      
      return {
        month: monthName,
        value: monthRevenue,
      };
    });

    // Calculate project revenue breakdown for pie chart
    const projectRevenue = completedProjects
      .filter(project => project.budget && project.budget > 0)
      .sort((a, b) => (b.budget || 0) - (a.budget || 0))
      .slice(0, 6) // Top 6 projects by revenue
      .map((project, index) => {
        const colors = ["#E67E63", "#F4CE6A", "#F97B7B", "#A9B0BC", "#32A893", "#1E293B"];
        const percentage = totalRevenue > 0 ? Math.round((project.budget! / totalRevenue) * 100) : 0;
        
        return {
          name: project.title,
          value: percentage,
          revenue: project.budget || 0,
          color: colors[index % colors.length],
        };
      });

    return {
      totalRevenue,
      revenueChangePercent: Math.round(revenueChangePercent * 10) / 10,
      activeProjects,
      teamUtilization,
      completedProjectsCount: completedProjects.length,
      totalProjects: allProjects.length,
      monthlyRevenue,
      projectRevenue,
    };
  },
});