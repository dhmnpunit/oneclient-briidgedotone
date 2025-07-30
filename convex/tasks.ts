import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new task
export const createTask = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    projectId: v.id("projects"),
    assignedTo: v.optional(v.string()), // Clerk user ID
    priority: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    )),
    dueDate: v.optional(v.number()),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("tasks", {
      projectId: args.projectId,
      title: args.title,
      description: args.description,
      assignedTo: args.assignedTo,
      assignedBy: args.createdBy,
      status: "todo",
      priority: args.priority || "medium",
      dueDate: args.dueDate,
      order: Date.now(), // Use timestamp for ordering
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Update task status
export const updateTaskStatus = mutation({
  args: {
    taskId: v.id("tasks"),
    status: v.union(
      v.literal("todo"),
      v.literal("in_progress"), 
      v.literal("completed"),
      v.literal("blocked")
    ),
  },
  handler: async (ctx, args) => {
    const updateData: any = {
      status: args.status,
      updatedAt: Date.now(),
    };
    
    // Set completedAt timestamp when marking as completed
    if (args.status === "completed") {
      updateData.completedAt = Date.now();
    }
    
    await ctx.db.patch(args.taskId, updateData);
  },
});

// Get tasks by project
export const getTasksByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

// Delete task
export const deleteTask = mutation({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.taskId);
  },
});