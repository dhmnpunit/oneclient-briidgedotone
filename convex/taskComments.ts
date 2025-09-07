import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { logActivity } from "./lib/activityLogger";

// Create a new comment
export const createComment = mutation({
  args: {
    taskId: v.id("tasks"),
    userId: v.string(), // Clerk user ID
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    
    // Get task to find project
    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    
    // Get user info for activity logging
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();
    
    const userName = user ? (user.name || user.email?.split('@')[0] || 'User') : 'Unknown User';
    
    const commentId = await ctx.db.insert("taskComments", {
      taskId: args.taskId,
      userId: args.userId,
      content: args.content,
      createdAt: now,
      updatedAt: now,
    });
    
    // Log activity for the comment
    await logActivity(ctx.db, {
      type: "task_commented",
      description: `${userName} commented on task: ${task.title}`,
      actorId: args.userId,
      actorName: userName,
      projectId: task.projectId,
      entityId: commentId,
      metadata: {
        taskId: args.taskId,
        taskTitle: task.title,
        commentPreview: args.content.substring(0, 100)
      },
      visibleToClient: true,
    });
    
    return commentId;
  },
});

// Update a comment
export const updateComment = mutation({
  args: {
    commentId: v.id("taskComments"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.commentId, {
      content: args.content,
      updatedAt: Date.now(),
    });
  },
});

// Delete a comment
export const deleteComment = mutation({
  args: {
    commentId: v.id("taskComments"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.commentId);
  },
});

// Get comments for a specific task with user information
export const getCommentsByTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("taskComments")
      .withIndex("by_task_created", (q) => q.eq("taskId", args.taskId))
      .order("asc") // Oldest first
      .collect();

    // Enrich comments with user information
    const enrichedComments = await Promise.all(
      comments.map(async (comment) => {
        // Get user information
        const user = await ctx.db
          .query("users")
          .filter((q) => q.eq(q.field("clerkId"), comment.userId))
          .first();

        return {
          ...comment,
          userName: user ? (user.name || user.email?.split('@')[0] || 'User') : 'Unknown User',
          userAvatar: user?.avatar || null,
        };
      })
    );

    return enrichedComments;
  },
});

// Get comment count for a task
export const getCommentCount = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("taskComments")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect();
    
    return comments.length;
  },
});