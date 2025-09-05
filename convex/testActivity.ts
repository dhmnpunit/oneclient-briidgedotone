import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { logActivity } from "./lib/activityLogger";

// Test mutation to create sample activities (for testing only)
export const createTestActivity = mutation({
  args: {
    clientId: v.string(),
    projectId: v.optional(v.id("projects")),
  },
  handler: async (ctx, args) => {
    // Get a project for this client
    let projectId = args.projectId;
    if (!projectId) {
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
        .first();
      
      if (!projects) {
        throw new Error("No projects found for this client");
      }
      projectId = projects._id;
    }
    
    // Create test activities
    const activities = [
      {
        type: "task_completed",
        description: "Task completed: Design homepage wireframes",
        actorId: "test-user",
        actorName: "Sarah Designer",
      },
      {
        type: "task_created", 
        description: "New task: Review brand guidelines",
        actorId: "test-user",
        actorName: "Mike Developer",
      },
      {
        type: "project_status_changed",
        description: "Project moved to in progress", 
        actorId: "test-user",
        actorName: "Team Lead",
      },
      {
        type: "team_member_assigned",
        description: "John Developer joined the project",
        actorId: "test-user", 
        actorName: "John Developer",
      }
    ];
    
    // Log each activity with small time delays
    for (let i = 0; i < activities.length; i++) {
      await logActivity(ctx.db, {
        ...activities[i],
        projectId: projectId,
        entityId: `test-${i}`,
        visibleToClient: true,
      });
    }
    
    return { success: true, activitiesCreated: activities.length };
  },
});