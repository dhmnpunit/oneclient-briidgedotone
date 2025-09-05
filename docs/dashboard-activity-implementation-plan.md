# Client Dashboard Enhancement Implementation Plan
## Items Needing Attention & Activity Feed

**Created:** December 4, 2024  
**Estimated Time:** 4-5 hours  
**Risk Level:** Medium (modifying core mutations)  
**Priority:** High (improves client experience)

---

## 🎯 Objective
Implement real-time "Items Needing Your Attention" and "What's Happening" sections on the client dashboard with actual data tracking instead of mock data.

---

## 📋 Phase 1: Database Setup (30 minutes)
### NO RISK - Only adding new tables

### Step 1.1: Add Activity Log Table
**File:** `/convex/schema.ts`

```typescript
// ADD to schema (don't modify existing tables)
activities: defineTable({
  type: v.union(
    v.literal("task_created"),
    v.literal("task_completed"),
    v.literal("task_updated"),
    v.literal("project_status_changed"),
    v.literal("invoice_created"),
    v.literal("invoice_status_changed"),
    v.literal("team_member_assigned"),
    v.literal("team_member_removed"),
    v.literal("message_sent"),
    v.literal("file_uploaded"),
    v.literal("progress_updated")
  ),
  description: v.string(),
  actorId: v.string(), // User who performed action
  actorName: v.optional(v.string()), // Cached for performance
  projectId: v.optional(v.id("projects")),
  entityId: v.optional(v.string()), // ID of task/invoice/etc
  metadata: v.optional(v.object({
    oldValue: v.optional(v.any()),
    newValue: v.optional(v.any()),
    fileName: v.optional(v.string()),
    progress: v.optional(v.number()),
  })),
  visibleToClient: v.boolean(), // Control what clients see
  timestamp: v.number(),
})
.index("by_project", ["projectId", "timestamp"])
.index("by_timestamp", ["timestamp"])
.index("by_type", ["type", "timestamp"])
```

### Step 1.2: Test Schema Migration
1. Run `npx convex dev`
2. Verify no errors
3. Check dashboard still works
4. ✅ **Checkpoint:** Existing functionality intact

---

## 📋 Phase 2: Create Query Functions (1 hour)
### LOW RISK - New queries, don't affect existing code

### Step 2.1: Create Dashboard Queries File
**File:** `/convex/dashboard.ts` (NEW FILE)

```typescript
import { query } from "./_generated/server";
import { v } from "convex/values";

// Get prioritized items needing client attention
export const getClientAttentionItems = query({
  args: { clientId: v.string() },
  handler: async (ctx, args) => {
    const items = [];
    
    // 1. Get overdue invoices
    const invoices = await ctx.db
      .query("invoices")
      .filter((q) => q.eq(q.field("clientId"), args.clientId))
      .collect();
    
    const now = Date.now();
    invoices.forEach(invoice => {
      if (invoice.status !== "paid" && invoice.dueDate) {
        const daysOverdue = Math.floor((now - invoice.dueDate) / (1000 * 60 * 60 * 24));
        if (daysOverdue > 0) {
          items.push({
            id: invoice._id,
            type: "invoice_overdue",
            priority: "critical",
            title: `Invoice ${invoice.number} is ${daysOverdue} days overdue`,
            amount: invoice.total,
            link: "/client/billing",
            daysOverdue
          });
        } else if (daysOverdue > -7) {
          items.push({
            id: invoice._id,
            type: "invoice_due_soon",
            priority: "high",
            title: `Invoice ${invoice.number} due in ${Math.abs(daysOverdue)} days`,
            amount: invoice.total,
            link: "/client/billing",
            daysTillDue: Math.abs(daysOverdue)
          });
        }
      }
    });
    
    // 2. Get projects with upcoming deadlines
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
            link: `/client/projects?projectId=${project._id}`,
            daysOverdue: Math.abs(daysUntilDue)
          });
        } else if (daysUntilDue <= 7) {
          items.push({
            id: project._id,
            type: "project_due_soon",
            priority: "high",
            title: `Project "${project.title}" due in ${daysUntilDue} days`,
            link: `/client/projects?projectId=${project._id}`,
            daysTillDue: daysUntilDue
          });
        }
      }
    });
    
    // 3. Get unread messages
    const conversations = await ctx.db
      .query("conversations")
      .collect();
    
    let totalUnread = 0;
    conversations.forEach(conv => {
      // Check if client is participant
      if (conv.participants?.includes(args.clientId)) {
        totalUnread += conv.unreadCount || 0;
      }
    });
    
    if (totalUnread > 0) {
      items.push({
        id: "unread_messages",
        type: "unread_messages",
        priority: "medium",
        title: `${totalUnread} unread message${totalUnread > 1 ? 's' : ''} from your team`,
        link: "/client/messages",
        count: totalUnread
      });
    }
    
    // Sort by priority
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    items.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    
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
    // Get client's projects
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .collect();
    
    const projectIds = projects.map(p => p._id);
    
    // Get activities for these projects
    const activities = [];
    for (const projectId of projectIds) {
      const projectActivities = await ctx.db
        .query("activities")
        .withIndex("by_project", (q) => 
          q.eq("projectId", projectId)
        )
        .filter((q) => q.eq(q.field("visibleToClient"), true))
        .order("desc")
        .take(args.limit || 20)
        .collect();
      
      activities.push(...projectActivities);
    }
    
    // Sort all activities by timestamp
    activities.sort((a, b) => b.timestamp - a.timestamp);
    
    // Limit total results
    return activities.slice(0, args.limit || 20);
  },
});
```

### Step 2.2: Test New Queries
1. Test in Convex dashboard
2. Verify queries return empty arrays (no activities yet)
3. ✅ **Checkpoint:** Queries ready, existing functionality intact

---

## 📋 Phase 3: Update Mutations Safely (2-3 hours)
### MEDIUM RISK - Modifying existing functions

### Step 3.1: Create Activity Logging Helper
**File:** `/convex/lib/activityLogger.ts` (NEW FILE)

```typescript
import { DatabaseWriter } from "../_generated/server";

export async function logActivity(
  db: DatabaseWriter,
  activity: {
    type: string;
    description: string;
    actorId: string;
    actorName?: string;
    projectId?: string;
    entityId?: string;
    metadata?: any;
    visibleToClient?: boolean;
  }
) {
  try {
    await db.insert("activities", {
      ...activity,
      visibleToClient: activity.visibleToClient ?? true,
      timestamp: Date.now(),
    });
  } catch (error) {
    // Log error but don't break the mutation
    console.error("Failed to log activity:", error);
  }
}
```

### Step 3.2: Update Task Mutations
**File:** `/convex/tasks.ts`

**SAFE APPROACH: Add logging AFTER successful operations**

```typescript
import { logActivity } from "./lib/activityLogger";

// Update createTask
export const createTask = mutation({
  handler: async (ctx, args) => {
    // EXISTING CODE - DON'T CHANGE
    const taskId = await ctx.db.insert("tasks", {
      // ... existing fields
    });
    
    // ... existing progress calculation
    
    // NEW: Add activity logging (won't break if fails)
    await logActivity(ctx.db, {
      type: "task_created",
      description: `New task added: ${args.title}`,
      actorId: args.createdBy,
      projectId: args.projectId,
      entityId: taskId,
      visibleToClient: true,
    });
    
    return taskId; // EXISTING RETURN
  },
});

// Update updateTaskStatus
export const updateTaskStatus = mutation({
  handler: async (ctx, args) => {
    // EXISTING CODE - DON'T CHANGE
    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    
    // ... existing update logic
    
    // NEW: Add activity logging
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
    
    // ... existing return
  },
});
```

### Step 3.3: Update Project Mutations
**File:** `/convex/projects.ts`

```typescript
// Update updateProject
export const updateProject = mutation({
  handler: async (ctx, args) => {
    // EXISTING CODE - Get old values first
    const oldProject = await ctx.db.get(args.projectId);
    
    // ... existing update logic
    
    // NEW: Log status changes
    if (args.status && oldProject && args.status !== oldProject.status) {
      await logActivity(ctx.db, {
        type: "project_status_changed",
        description: `Project status changed to ${args.status}`,
        actorId: "system", // Or get from auth
        projectId: args.projectId,
        metadata: {
          oldValue: oldProject.status,
          newValue: args.status,
        },
        visibleToClient: true,
      });
    }
    
    // ... existing return
  },
});
```

### Step 3.4: Update Team Assignment Mutations
**File:** `/convex/projectAssignments.ts`

```typescript
// Update assignTeamMember
export const assignTeamMember = mutation({
  handler: async (ctx, args) => {
    // EXISTING CODE
    const assignmentId = await ctx.db.insert("projectAssignments", {
      // ... existing fields
    });
    
    // NEW: Log activity
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.userId))
      .first();
    
    await logActivity(ctx.db, {
      type: "team_member_assigned",
      description: `${user?.name || "Team member"} joined the project`,
      actorId: args.assignedBy,
      projectId: args.projectId,
      entityId: assignmentId,
      visibleToClient: true,
    });
    
    return assignmentId;
  },
});
```

### Step 3.5: Update Invoice Mutations
**File:** `/convex/invoices.ts`

```typescript
// Update createInvoice
export const createInvoice = mutation({
  handler: async (ctx, args) => {
    // EXISTING CODE
    const invoiceId = await ctx.db.insert("invoices", {
      // ... existing fields
    });
    
    // NEW: Log activity (only if sent to client)
    if (args.status === "sent") {
      await logActivity(ctx.db, {
        type: "invoice_created",
        description: `New invoice #${args.number} created`,
        actorId: args.createdBy,
        projectId: args.projectId,
        entityId: invoiceId,
        metadata: { amount: args.total },
        visibleToClient: true,
      });
    }
    
    return invoiceId;
  },
});
```

### Step 3.6: Test Each Updated Mutation
**TEST AFTER EACH FILE UPDATE:**
1. Create a task → Check activity logged
2. Complete a task → Check activity logged
3. Update project status → Check activity logged
4. Assign team member → Check activity logged
5. Create invoice → Check activity logged
6. ✅ **Checkpoint:** All mutations working with logging

---

## 📋 Phase 4: Update Dashboard UI (1 hour)
### LOW RISK - Only updating display logic

### Step 4.1: Update Dashboard Page
**File:** `/src/app/client/dashboard/page.tsx`

```typescript
// Add new imports
import { api } from '../../../../convex/_generated/api';

// Replace mock activity data with real query
const attentionItems = useQuery(
  api.dashboard.getClientAttentionItems,
  user?.id ? { clientId: user.id } : "skip"
) || [];

const activityFeed = useQuery(
  api.dashboard.getClientActivityFeed,
  user?.id ? { clientId: user.id, limit: 10 } : "skip"
) || [];

// Update "Items Needing Your Attention" section
// Use attentionItems array instead of individual checks

// Update "What's Happening" section  
// Use activityFeed array with real timestamps
```

### Step 4.2: Add Time Formatting Helper
```typescript
const getTimeAgo = (timestamp: number) => {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return new Date(timestamp).toLocaleDateString();
};
```

---

## 📋 Phase 5: Testing & Validation (30 minutes)

### Step 5.1: Functional Testing Checklist
- [ ] Create new task → Activity appears in feed
- [ ] Complete task → Activity appears in feed
- [ ] Change project status → Activity appears in feed
- [ ] Assign team member → Activity appears in feed
- [ ] Remove team member → Activity appears in feed
- [ ] Create invoice → Activity appears in feed
- [ ] Mark invoice paid → Activity appears in feed

### Step 5.2: Attention Items Testing
- [ ] Create overdue invoice → Appears as critical
- [ ] Create invoice due in 5 days → Appears as high
- [ ] Send message to client → Appears as unread
- [ ] Set project deadline to tomorrow → Appears as high
- [ ] Complete all items → Shows "Everything on track"

### Step 5.3: Performance Testing
- [ ] Dashboard loads in <2 seconds
- [ ] Activities paginate properly
- [ ] No N+1 queries
- [ ] Works with 100+ activities

### Step 5.4: Edge Cases
- [ ] User with no projects
- [ ] User with no activities
- [ ] Very old activities (>30 days)
- [ ] Deleted projects/tasks
- [ ] Invalid data handling

---

## 🔄 Rollback Plan

If issues occur at any phase:

1. **Phase 1 Issues:** Remove new table from schema
2. **Phase 2 Issues:** Delete new query file
3. **Phase 3 Issues:** Remove logActivity calls (keep mutations working)
4. **Phase 4 Issues:** Revert to mock data
5. **Emergency:** Git revert to previous commit

---

## ⚠️ Critical Safety Rules

1. **NEVER** modify existing mutation logic - only ADD logging
2. **ALWAYS** test after each file change
3. **ALWAYS** wrap logging in try-catch
4. **NEVER** let logging failure break mutations
5. **ALWAYS** keep backup of working code

---

## 📊 Success Metrics

- ✅ No existing functionality broken
- ✅ All mutations still work if logging fails
- ✅ Dashboard shows real activities
- ✅ Attention items are accurate
- ✅ Performance remains good (<2s load)

---

## 🚀 Deployment Steps

1. Deploy schema changes
2. Deploy query functions
3. Deploy mutation updates (one at a time)
4. Deploy UI updates
5. Monitor for errors
6. Celebrate! 🎉

---

## 📝 Notes

- Start implementation during low-traffic period
- Have Convex dashboard open for monitoring
- Keep original code commented (don't delete)
- Document any deviations from plan
- Activity history starts empty (expected)