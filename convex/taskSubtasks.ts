import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new subtask
export const createSubtask = mutation({
  args: {
    taskId: v.id("tasks"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    // Get the current subtasks count to set the order
    const existingSubtasks = await ctx.db
      .query("taskSubtasks")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect();
    
    const order = existingSubtasks.length;
    const now = Date.now();
    
    return await ctx.db.insert("taskSubtasks", {
      taskId: args.taskId,
      title: args.title,
      completed: false,
      order,
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Toggle subtask completion status
export const toggleSubtask = mutation({
  args: {
    subtaskId: v.id("taskSubtasks"),
  },
  handler: async (ctx, args) => {
    const subtask = await ctx.db.get(args.subtaskId);
    if (!subtask) throw new Error("Subtask not found");
    
    await ctx.db.patch(args.subtaskId, {
      completed: !subtask.completed,
      updatedAt: Date.now(),
    });
  },
});

// Update subtask title
export const updateSubtask = mutation({
  args: {
    subtaskId: v.id("taskSubtasks"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.subtaskId, {
      title: args.title,
      updatedAt: Date.now(),
    });
  },
});

// Delete a subtask
export const deleteSubtask = mutation({
  args: {
    subtaskId: v.id("taskSubtasks"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.subtaskId);
  },
});

// Get subtasks for a specific task
export const getSubtasksByTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("taskSubtasks")
      .withIndex("by_task_order", (q) => q.eq("taskId", args.taskId))
      .collect();
  },
});

// Get subtask progress for a task (completed/total)
export const getSubtaskProgress = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const subtasks = await ctx.db
      .query("taskSubtasks")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect();
    
    const total = subtasks.length;
    const completed = subtasks.filter(s => s.completed).length;
    
    return {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  },
});