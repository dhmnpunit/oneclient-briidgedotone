import { v } from "convex/values";
import { query } from "./_generated/server";

// Get comprehensive metrics for a specific user
export const getUserMetrics = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get user
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.userId))
      .first();
    
    if (!user) {
      return {
        activeProjects: 0,
        pendingTasks: 0,
        overdueTasks: 0,
        completedProjects: 0,
        completedTasks: 0,
        taskCompletionRate: 0,
        avgTaskCompletionTime: null,
        sharedClients: 0,
        teamProjects: 0,
        availability: "Available"
      };
    }

    // Get active projects
    let activeProjects = 0;
    let completedProjects = 0;
    let teamProjects = 0;
    
    if (user.businessRole === "agency_owner" || user.businessRole === "freelancer") {
      // Get owned projects
      const ownedProjectsQuery = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
        .collect();
      
      activeProjects = ownedProjectsQuery.filter(p => 
        p.status === "in_progress" || p.status === "planned"
      ).length;
      
      completedProjects = ownedProjectsQuery.filter(p => 
        p.status === "completed"
      ).length;
    }
    
    // For agency members, get assigned projects
    if (user.businessRole === "agency_member") {
      const assignments = await ctx.db
        .query("projectAssignments")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .collect();
      
      for (const assignment of assignments) {
        const project = await ctx.db.get(assignment.projectId);
        if (project) {
          if (project.status === "in_progress" || project.status === "planned") {
            activeProjects++;
            teamProjects++;
          }
          if (project.status === "completed") {
            completedProjects++;
          }
        }
      }
    }

    // Get task metrics
    let pendingTasks = 0;
    let overdueTasks = 0;
    let completedTasks = 0;
    let totalCompletionTime = 0;
    let completedTasksWithTime = 0;

    if (user.businessRole === "agency_owner" || user.businessRole === "freelancer") {
      // Get tasks from owned projects
      const ownedProjects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
        .collect();
      
      for (const project of ownedProjects) {
        const tasks = await ctx.db
          .query("tasks")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();
        
        for (const task of tasks) {
          if (task.status === "pending" || task.status === "in_progress") {
            pendingTasks++;
            // Check if overdue
            if (task.dueDate && task.dueDate < Date.now()) {
              overdueTasks++;
            }
          }
          if (task.status === "completed") {
            completedTasks++;
            // Calculate completion time if we have both created and completed dates
            if (task.completedAt && task.createdAt) {
              totalCompletionTime += (task.completedAt - task.createdAt);
              completedTasksWithTime++;
            }
          }
        }
      }
    } else {
      // For agency members, get assigned tasks
      const tasks = await ctx.db
        .query("tasks")
        .withIndex("by_assignee", (q) => q.eq("assigneeId", args.userId))
        .collect();
      
      for (const task of tasks) {
        if (task.status === "pending" || task.status === "in_progress") {
          pendingTasks++;
          if (task.dueDate && task.dueDate < Date.now()) {
            overdueTasks++;
          }
        }
        if (task.status === "completed") {
          completedTasks++;
          if (task.completedAt && task.createdAt) {
            totalCompletionTime += (task.completedAt - task.createdAt);
            completedTasksWithTime++;
          }
        }
      }
    }

    // Calculate task completion rate
    const totalTasks = pendingTasks + completedTasks;
    const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Calculate average task completion time (in days)
    const avgTaskCompletionTime = completedTasksWithTime > 0 
      ? Math.round((totalCompletionTime / completedTasksWithTime) / (1000 * 60 * 60 * 24)) 
      : null;

    // Get shared clients (for agency members)
    let sharedClients = 0;
    if (user.businessRole === "agency_member" && user.customAgencyId) {
      // Get clients from the same agency
      const agencyClients = await ctx.db
        .query("users")
        .withIndex("by_custom_agency", (q) => q.eq("customAgencyId", user.customAgencyId))
        .filter((q) => q.eq(q.field("businessRole"), "client"))
        .collect();
      
      sharedClients = agencyClients.length;
    }

    // Simple availability logic - could be enhanced with actual status tracking
    const availability = pendingTasks > 10 ? "Busy" : overdueTasks > 0 ? "Limited" : "Available";

    return {
      activeProjects,
      pendingTasks,
      overdueTasks,
      completedProjects,
      completedTasks,
      taskCompletionRate,
      avgTaskCompletionTime,
      sharedClients,
      teamProjects,
      availability
    };
  },
});

// Get projects shared between two users (for collaboration view)
export const getSharedProjects = query({
  args: { 
    currentUserId: v.string(),
    otherUserId: v.string()
  },
  handler: async (ctx, args) => {
    // Get projects where both users are involved
    const currentUserProjects = new Set<string>();
    const otherUserProjects = new Set<string>();

    // Get current user's projects
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.currentUserId))
      .first();

    const otherUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.otherUserId))
      .first();

    if (!currentUser || !otherUser) return [];

    // Get owned projects
    const currentOwned = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.currentUserId))
      .collect();
    
    currentOwned.forEach(p => currentUserProjects.add(p._id));

    const otherOwned = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.otherUserId))
      .collect();
    
    otherOwned.forEach(p => otherUserProjects.add(p._id));

    // Get assigned projects
    const currentAssignments = await ctx.db
      .query("projectAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.currentUserId))
      .collect();
    
    currentAssignments.forEach(a => currentUserProjects.add(a.projectId));

    const otherAssignments = await ctx.db
      .query("projectAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.otherUserId))
      .collect();
    
    otherAssignments.forEach(a => otherUserProjects.add(a.projectId));

    // Find intersection
    const sharedProjectIds = Array.from(currentUserProjects).filter(id => 
      otherUserProjects.has(id)
    );

    // Get project details
    const sharedProjects = [];
    for (const projectId of sharedProjectIds) {
      const project = await ctx.db.get(projectId as any);
      if (project) {
        sharedProjects.push(project);
      }
    }

    return sharedProjects;
  },
});