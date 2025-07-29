import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Assign a team member to a project
export const assignTeamMember = mutation({
  args: {
    projectId: v.id("projects"),
    userId: v.string(), // Clerk user ID
    role: v.optional(v.string()),
    assignedBy: v.string(), // Who assigned them
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projectAssignments", {
      projectId: args.projectId,
      userId: args.userId,
      role: args.role || "Team Member",
      assignedAt: Date.now(),
      assignedBy: args.assignedBy,
    });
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

// Get all project assignments for projects owned by a user (for showing team avatars)
export const getAllProjectAssignments = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    // First get all projects owned by this user
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .collect();
    
    const projectIds = projects.map(p => p._id);
    
    // Then get all assignments for these projects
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