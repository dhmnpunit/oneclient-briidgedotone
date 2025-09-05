import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { logActivity } from "./lib/activityLogger";

// Assign a team member to a project
export const assignTeamMember = mutation({
  args: {
    projectId: v.id("projects"),
    userId: v.string(), // Clerk user ID
    role: v.optional(v.string()),
    assignedBy: v.string(), // Who assigned them
  },
  handler: async (ctx, args) => {
    const assignmentId = await ctx.db.insert("projectAssignments", {
      projectId: args.projectId,
      userId: args.userId,
      role: args.role || "Team Member",
      assignedAt: Date.now(),
      assignedBy: args.assignedBy,
    });
    
    // Get user name for activity log
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();
    
    const userName = user?.name || user?.email || "Team member";
    
    // Log activity
    await logActivity(ctx.db, {
      type: "team_member_assigned",
      description: `${userName} joined the project`,
      actorId: args.assignedBy,
      actorName: userName,
      projectId: args.projectId,
      entityId: assignmentId,
      visibleToClient: true,
    });
    
    return assignmentId;
  },
});

// Remove a team member from a project
export const removeTeamMember = mutation({
  args: {
    assignmentId: v.id("projectAssignments"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.assignmentId);
  },
});

// Get team members assigned to a project
export const getProjectAssignments = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projectAssignments")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

// Get projects assigned to a user (for agency member dashboard)
export const getUserAssignments = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projectAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
  },
});

// Get all project assignments for projects visible to a user (for showing team avatars)
export const getAllProjectAssignments = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // Get the user to check their role
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.ownerId))
      .first();
    
    if (!user) {
      return [];
    }
    
    let projectIds = [];
    
    // If agency owner, get all owned projects
    if (user.businessRole === "agency_owner") {
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
        .collect();
      projectIds = projects.map(p => p._id);
    }
    // If agency member, get only assigned projects
    else if (user.businessRole === "agency_member") {
      const assignments = await ctx.db
        .query("projectAssignments")
        .withIndex("by_user", (q) => q.eq("userId", args.ownerId))
        .collect();
      projectIds = assignments.map(a => a.projectId);
    }
    // For freelancers and others, get owned projects
    else {
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
        .collect();
      projectIds = projects.map(p => p._id);
    }
    
    // Get all assignments for the visible projects
    const assignments = [];
    for (const projectId of projectIds) {
      const projectAssignments = await ctx.db
        .query("projectAssignments")
        .withIndex("by_project", (q) => q.eq("projectId", projectId))
        .collect();
      assignments.push(...projectAssignments);
    }
    
    return assignments;
  },
});