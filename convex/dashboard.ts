import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get prioritized items needing client attention
export const getClientAttentionItems = query({
  args: { clientId: v.string() },
  handler: async (ctx, args) => {
    const items = [];
    
    // 1. Check overdue and upcoming invoices
    const invoices = await ctx.db
      .query("invoices")
      .filter((q) => q.eq(q.field("clientId"), args.clientId))
      .collect();
    
    const now = Date.now();
    invoices.forEach(invoice => {
      if (invoice.status !== "paid" && invoice.dueDate) {
        const daysUntilDue = Math.floor((invoice.dueDate - now) / (1000 * 60 * 60 * 24));
        
        if (daysUntilDue < -7) {
          // Very overdue
          items.push({
            id: invoice._id,
            type: "invoice_overdue",
            priority: "critical",
            title: `Invoice ${invoice.number} is ${Math.abs(daysUntilDue)} days overdue`,
            amount: invoice.total,
            link: "/client/billing"
          });
        } else if (daysUntilDue < 0) {
          // Overdue
          items.push({
            id: invoice._id,
            type: "invoice_overdue",
            priority: "critical",
            title: `Invoice ${invoice.number} is overdue`,
            amount: invoice.total,
            link: "/client/billing"
          });
        } else if (daysUntilDue <= 7) {
          // Due soon
          items.push({
            id: invoice._id,
            type: "invoice_due_soon",
            priority: "high",
            title: `Invoice ${invoice.number} due in ${daysUntilDue} days`,
            amount: invoice.total,
            link: "/client/billing"
          });
        }
      }
    });
    
    // 2. Check projects with upcoming deadlines
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .collect();
    
    projects.forEach(project => {
      if (project.dueDate && project.status !== "completed") {
        const daysUntilDue = Math.floor((project.dueDate - now) / (1000 * 60 * 60 * 24));
        
        if (daysUntilDue < 0) {
          items.push({
            id: project._id,
            type: "project_overdue",
            priority: "critical",
            title: `Project "${project.title}" is overdue`,
            link: `/client/projects?projectId=${project._id}`
          });
        } else if (daysUntilDue <= 3) {
          items.push({
            id: project._id,
            type: "project_due_soon",
            priority: "high",
            title: `Project "${project.title}" due in ${daysUntilDue} days`,
            link: `/client/projects?projectId=${project._id}`
          });
        }
      }
    });
    
    // 3. Check for tasks with new comments that need client attention
    const projectIds = projects.map(p => p._id);
    
    for (const projectId of projectIds) {
      // Get tasks for this project
      const tasks = await ctx.db
        .query("tasks")
        .withIndex("by_project", (q) => q.eq("projectId", projectId))
        .collect();
      
      for (const task of tasks) {
        // Get recent comments (last 24 hours)
        const oneDayAgo = now - (24 * 60 * 60 * 1000);
        const recentComments = await ctx.db
          .query("taskComments")
          .withIndex("by_task_created", (q) => q.eq("taskId", task._id))
          .filter((q) => q.gt(q.field("createdAt"), oneDayAgo))
          .collect();
        
        // Only show if there are comments from team members (not client themselves)
        const teamComments = recentComments.filter(comment => comment.userId !== args.clientId);
        
        if (teamComments.length > 0) {
          items.push({
            id: `task-comments-${task._id}`,
            type: "task_comments_pending",
            priority: teamComments.length > 2 ? "high" : "medium",
            title: `${teamComments.length} new comment${teamComments.length > 1 ? 's' : ''} on "${task.title}"`,
            link: `/client/tasks?taskId=${task._id}`
          });
        }
      }
    }
    
    // 4. Check unread messages (simplified - would need proper conversation query)  
    // For now, just return a placeholder if we have projects
    if (projects.length > 0) {
      // This is simplified - in real implementation would check actual conversations
      items.push({
        id: "messages",
        type: "unread_messages",
        priority: "medium",
        title: "Check for new team updates",
        link: "/client/messages"
      });
    }
    
    // Sort by priority (critical first)
    items.sort((a, b) => {
      const order: any = { critical: 0, high: 1, medium: 2, low: 3 };
      return order[a.priority] - order[b.priority];
    });
    
    return items;
  },
});

// Get activity feed for client
export const getClientActivityFeed = query({
  args: { 
    clientId: v.string(),
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const limitCount = args.limit || 20;
    
    // Get client's projects
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .collect();
    
    if (projects.length === 0) {
      return [];
    }
    
    // Get activities for these projects
    const activities = [];
    
    for (const project of projects.slice(0, 5)) { // Limit projects checked for performance
      const projectActivities = await ctx.db
        .query("activities")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();
      
      // Filter for client-visible activities and sort by timestamp desc
      const visibleActivities = projectActivities
        .filter((a: any) => a.visibleToClient)
        .sort((a: any, b: any) => b.timestamp - a.timestamp)
        .slice(0, 10); // Take top 10
      
      activities.push(...visibleActivities);
    }
    
    // Sort all activities by timestamp descending
    activities.sort((a, b) => b.timestamp - a.timestamp);
    
    // Return limited results
    return activities.slice(0, limitCount);
  },
});

// Get task comment count for a user (simple approach)
export const getTaskCommentCount = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    try {
      // Get user info to determine their role
      const user = await ctx.db
        .query("users")
        .filter((q) => q.eq(q.field("clerkId"), args.userId))
        .first();

      if (!user) return { unread: 0 };

      let unreadCount = 0;
      const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);

      // If user is a client, count team comments on their project tasks
      if (user.businessRole === 'client') {
        const projects = await ctx.db
          .query("projects")
          .withIndex("by_client", (q) => q.eq("clientId", args.userId))
          .collect();

        for (const project of projects) {
          const tasks = await ctx.db
            .query("tasks")
            .withIndex("by_project", (q) => q.eq("projectId", project._id))
            .collect();

          for (const task of tasks) {
            const recentComments = await ctx.db
              .query("taskComments")
              .withIndex("by_task_created", (q) => q.eq("taskId", task._id))
              .filter((q) => q.gt(q.field("createdAt"), oneDayAgo))
              .collect();

            // Count comments from team members (not client themselves)
            const teamComments = recentComments.filter(comment => comment.userId !== args.userId);
            unreadCount += teamComments.length;
          }
        }
      } else {
        // If user is team member, count comments on assigned tasks
        const assignedTasks = await ctx.db
          .query("tasks")
          .filter((q) => q.eq(q.field("assignedTo"), args.userId))
          .collect();

        for (const task of assignedTasks) {
          const recentComments = await ctx.db
            .query("taskComments")
            .withIndex("by_task_created", (q) => q.eq("taskId", task._id))
            .filter((q) => q.gt(q.field("createdAt"), oneDayAgo))
            .collect();

          // Count comments from others (not themselves)
          const otherComments = recentComments.filter(comment => comment.userId !== args.userId);
          unreadCount += otherComments.length;
        }
      }

      return { unread: Math.min(unreadCount, 99) }; // Cap at 99 for display
    } catch (error) {
      console.error("Error getting task comment count:", error);
      return { unread: 0 };
    }
  },
});

// Get notification count for a user
export const getNotificationCount = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    try {
      // Get all notifications for the user first
      const allNotifications = await ctx.db
        .query("notifications")
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .collect();

      // Filter for unread notifications
      const unreadNotifications = allNotifications.filter(n => !n.isRead);

      return {
        unread: unreadNotifications.length,
        total: allNotifications.length
      };
    } catch (error) {
      console.error("Error in getNotificationCount:", error);
      // Return safe defaults if there's an error
      return {
        unread: 0,
        total: 0
      };
    }
  },
});