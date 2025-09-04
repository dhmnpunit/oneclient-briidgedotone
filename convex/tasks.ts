import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { logActivity } from "./lib/activityLogger";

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
    // Create the task
    const taskId = await ctx.db.insert("tasks", {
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
    
    // Recalculate project progress
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    
    const completedTasks = allTasks.filter(t => t.status === "completed").length;
    const totalTasks = allTasks.length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // Update project progress
    await ctx.db.patch(args.projectId, {
      progress,
      updatedAt: Date.now(),
    });
    
    // Log activity (safe - won't break if fails)
    await logActivity(ctx.db, {
      type: "task_created",
      description: `New task: ${args.title}`,
      actorId: args.createdBy,
      projectId: args.projectId,
      entityId: taskId,
      visibleToClient: true,
    });
    
    return taskId;
  },
});

// Update task (for assignment and other fields)
export const updateTask = mutation({
  args: {
    taskId: v.id("tasks"),
    assignedTo: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    priority: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    )),
    dueDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { taskId, ...updates } = args;
    
    const updateData: any = { updatedAt: Date.now() };
    
    if (updates.assignedTo !== undefined) updateData.assignedTo = updates.assignedTo;
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.dueDate !== undefined) updateData.dueDate = updates.dueDate;
    
    await ctx.db.patch(taskId, updateData);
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
    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    
    const updateData: any = {
      status: args.status,
      updatedAt: Date.now(),
    };
    
    // Set completedAt timestamp when marking as completed
    if (args.status === "completed") {
      updateData.completedAt = Date.now();
    }
    
    // Update the task
    await ctx.db.patch(args.taskId, updateData);
    
    // Recalculate project progress
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", task.projectId))
      .collect();
    
    const completedTasks = allTasks.filter(t => t.status === "completed").length;
    const totalTasks = allTasks.length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // Update project progress
    await ctx.db.patch(task.projectId, {
      progress,
      updatedAt: Date.now(),
    });
    
    // Log activity for task completion (most important for clients)
    if (args.status === "completed") {
      await logActivity(ctx.db, {
        type: "task_completed",
        description: `Task completed: ${task.title}`,
        actorId: task.assignedTo || "system",
        projectId: task.projectId,
        entityId: args.taskId,
        visibleToClient: true,
      });
    }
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

// Get all tasks for a user (agency owner sees all, members see assigned)
export const getTasksForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get user to check role
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();
    
    if (!user) return [];
    
    // Agency owners see all tasks from their projects
    if (user.businessRole === "agency_owner") {
      // Get all projects owned by this user
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
        .collect();
      
      // Get tasks for all these projects
      const allTasks = [];
      for (const project of projects) {
        const projectTasks = await ctx.db
          .query("tasks")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();
        allTasks.push(...projectTasks);
      }
      return allTasks;
    }
    
    // Agency members see only assigned tasks
    if (user.businessRole === "agency_member") {
      return await ctx.db
        .query("tasks")
        .filter((q) => q.eq(q.field("assignedTo"), args.userId))
        .collect();
    }
    
    // Freelancers see tasks from their projects
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.userId))
      .collect();
    
    const allTasks = [];
    for (const project of projects) {
      const projectTasks = await ctx.db
        .query("tasks")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();
      allTasks.push(...projectTasks);
    }
    return allTasks;
  },
});

// Delete task
export const deleteTask = mutation({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    
    const projectId = task.projectId;
    
    // Delete the task
    await ctx.db.delete(args.taskId);
    
    // Recalculate project progress
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();
    
    const completedTasks = allTasks.filter(t => t.status === "completed").length;
    const totalTasks = allTasks.length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // Update project progress
    await ctx.db.patch(projectId, {
      progress,
      updatedAt: Date.now(),
    });
  },
});