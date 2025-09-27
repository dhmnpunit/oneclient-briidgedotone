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

    // Enhanced role-based notification system
    const commentPreview = args.content.length > 50
      ? args.content.substring(0, 50) + "..."
      : args.content;

    // Get project to find client
    const project = await ctx.db.get(task.projectId);
    if (!project) throw new Error("Project not found");

    // Get commenter's role
    const commenterRole = user?.businessRole;
    const projectClientId = project.clientId;

    // Determine who should receive notifications based on role-based rules
    const notificationRecipients = new Set<string>();

    // Rule 1: Always notify assigned team member (if different from commenter)
    if (task.assignedTo && task.assignedTo !== args.userId) {
      notificationRecipients.add(task.assignedTo);
    }

    // Rule 2: If commenter is team member (agency-owner, agency-member, freelancer), also notify client
    if (commenterRole && ['agency_owner', 'agency_member', 'freelancer'].includes(commenterRole)) {
      if (projectClientId && projectClientId !== args.userId) {
        notificationRecipients.add(projectClientId);
      }
    }

    // Create notifications for all recipients
    for (const recipientId of notificationRecipients) {
      await ctx.db.insert("notifications", {
        userId: recipientId,
        type: "task_comment",
        taskId: args.taskId,
        commentId: commentId,
        triggeredBy: args.userId,
        triggeredByName: userName,
        title: `New comment on "${task.title}"`,
        message: `${userName}: ${commentPreview}`,
        isRead: false,
        projectId: task.projectId,
        createdAt: now,
      });
    }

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