# OneClient Task Management System Implementation Plan

## 🎯 **Overview**

Build a comprehensive task management system within existing projects, allowing teams to create, assign, track, and manage tasks with real-time updates and progress calculation.

## 📋 **Current State Assessment**

### ✅ **What's Already Built:**
- Complete project management system with CRUD operations
- Team assignment system with role-based access
- Real-time database with Convex
- User authentication and role management
- Project detail panels and UI components

### 🔴 **What's Missing:**
- Task creation and management functionality
- Task assignment to team members
- Task status tracking and updates
- Progress calculation from task completion
- Task due dates and priority management
- Task filtering and organization

## 🏗️ **Implementation Phases**

### **Phase 1: Database Foundation & Schema**
**Duration: 1 day**

#### **1.1 Task Schema Enhancement**
- [x] Tasks table already exists in schema ✅
- [ ] Add task assignment relationship table
- [ ] Add task comments/activity log table
- [ ] Add task time tracking table (optional)

#### **1.2 Convex Functions Creation**
- [ ] Create `convex/tasks.ts` with CRUD operations
- [ ] Create `convex/taskAssignments.ts` for task assignments
- [ ] Create `convex/taskComments.ts` for task discussions
- [ ] Add task-related helper functions

### **Phase 2: Core Task Management**
**Duration: 2-3 days**

#### **2.1 Task CRUD Operations**
- [ ] Implement task creation within projects
- [ ] Enable task editing and updates
- [ ] Add task deletion functionality
- [ ] Create task list views with filtering

#### **2.2 Task Status Management**
- [ ] Implement status transitions (todo → in_progress → completed)
- [ ] Add status update UI components
- [ ] Create status change tracking
- [ ] Add bulk status operations

#### **2.3 Task Organization**
- [ ] Add task priority levels (low, medium, high, urgent)
- [ ] Implement task due date management
- [ ] Create task ordering and sorting
- [ ] Add task search and filtering

### **Phase 3: Task Assignment System**
**Duration: 2 days**

#### **3.1 Assignment Management**
- [ ] Assign tasks to specific team members
- [ ] Support multiple assignees per task
- [ ] Add assignment notifications
- [ ] Track assignment history

#### **3.2 Role-Based Task Access**
- [ ] Agency owners see all project tasks
- [ ] Team members see only assigned tasks
- [ ] Clients see relevant tasks (optional)
- [ ] Freelancers manage their own tasks

### **Phase 4: Progress Tracking & Analytics**
**Duration: 2 days**

#### **4.1 Progress Calculation**
- [ ] Auto-calculate project progress from task completion
- [ ] Update project status based on tasks
- [ ] Add milestone tracking
- [ ] Create completion notifications

#### **4.2 Task Analytics**
- [ ] Task completion rates by team member
- [ ] Average task completion time
- [ ] Overdue task tracking
- [ ] Team productivity metrics

### **Phase 5: Task UI Components**
**Duration: 2-3 days**

#### **5.1 Task List Interface**
- [ ] Create task board view (Kanban style)
- [ ] Add task list view with filtering
- [ ] Implement drag-and-drop status updates
- [ ] Add task quick actions

#### **5.2 Task Detail Views**
- [ ] Task detail modal/panel
- [ ] Task editing interface
- [ ] Task comment system
- [ ] Task activity timeline

### **Phase 6: Advanced Features**
**Duration: 1-2 days**

#### **6.1 Task Templates**
- [ ] Create common task templates
- [ ] Project template with predefined tasks
- [ ] Task checklists and subtasks
- [ ] Template sharing between projects

#### **6.2 Time Tracking (Optional)**
- [ ] Task time logging
- [ ] Time estimation vs actual
- [ ] Team time reports
- [ ] Billing integration preparation

## 🔧 **Technical Implementation Details**

### **Database Schema Extensions**

#### **tasks table (already exists)**
```typescript
tasks: defineTable({
  title: v.string(),
  description: v.optional(v.string()),
  projectId: v.id("projects"),
  assignedTo: v.optional(v.string()), // Single assignee
  status: v.union(
    v.literal("todo"),
    v.literal("in_progress"), 
    v.literal("completed"),
    v.literal("cancelled")
  ),
  priority: v.union(
    v.literal("low"),
    v.literal("medium"),
    v.literal("high"), 
    v.literal("urgent")
  ),
  dueDate: v.optional(v.number()),
  createdBy: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
})
.index("by_project", ["projectId"])
.index("by_assignee", ["assignedTo"])
.index("by_status", ["status"])
```

#### **taskAssignments table (new)**
```typescript
taskAssignments: defineTable({
  taskId: v.id("tasks"),
  userId: v.string(), // Clerk user ID
  assignedBy: v.string(),
  assignedAt: v.number(),
  role: v.optional(v.string()), // Task-specific role
})
.index("by_task", ["taskId"])
.index("by_user", ["userId"])
```

#### **taskComments table (new)**
```typescript
taskComments: defineTable({
  taskId: v.id("tasks"),
  userId: v.string(),
  content: v.string(),
  createdAt: v.number(),
  parentCommentId: v.optional(v.id("taskComments")), // For threading
})
.index("by_task", ["taskId"])
.index("by_user", ["userId"])
```

### **Convex Functions Structure**

#### **tasks.ts**
```typescript
// Core task operations
export const createTask = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    projectId: v.id("projects"),
    assignedTo: v.optional(v.string()),
    priority: v.optional(v.union(...)),
    dueDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Create task with validation
    // Check project permissions
    // Auto-assign to creator if no assignee
  }
});

export const updateTaskStatus = mutation({
  args: {
    taskId: v.id("tasks"),
    status: v.union(...),
  },
  handler: async (ctx, args) => {
    // Update task status
    // Recalculate project progress
    // Send notifications
  }
});

export const getTasksByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    // Get all tasks for a project
    // Apply role-based filtering
    // Include assignee information
  }
});

export const getTasksByAssignee = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get tasks assigned to specific user
    // Include project context
    // Filter by permissions
  }
});
```

#### **taskAssignments.ts**
```typescript
export const assignTask = mutation({
  args: {
    taskId: v.id("tasks"),
    userId: v.string(),
    assignedBy: v.string(),
  },
  handler: async (ctx, args) => {
    // Assign task to user
    // Check permissions
    // Send notification
  }
});

export const unassignTask = mutation({
  args: { assignmentId: v.id("taskAssignments") },
  handler: async (ctx, args) => {
    // Remove task assignment
    // Update task status if needed
  }
});
```

### **UI Component Architecture**

#### **Task Board Component**
```typescript
// TaskBoard.tsx - Kanban-style task board
const TaskBoard = ({ projectId }) => {
  const tasks = useQuery(api.tasks.getTasksByProject, { projectId });
  
  const columns = [
    { id: 'todo', title: 'To Do', tasks: tasks?.filter(t => t.status === 'todo') },
    { id: 'in_progress', title: 'In Progress', tasks: tasks?.filter(t => t.status === 'in_progress') },
    { id: 'completed', title: 'Completed', tasks: tasks?.filter(t => t.status === 'completed') },
  ];
  
  return (
    <div className="grid grid-cols-3 gap-4">
      {columns.map(column => (
        <TaskColumn key={column.id} column={column} />
      ))}
    </div>
  );
};
```

#### **Task Card Component**
```typescript
// TaskCard.tsx - Individual task display
const TaskCard = ({ task }) => {
  return (
    <div className="bg-white p-3 rounded-lg border shadow-sm">
      <h4 className="font-medium">{task.title}</h4>
      <div className="flex items-center justify-between mt-2">
        <TaskPriorityBadge priority={task.priority} />
        <TaskAssigneeAvatar userId={task.assignedTo} />
      </div>
      {task.dueDate && (
        <div className="text-xs text-gray-500 mt-1">
          Due: {formatDate(task.dueDate)}
        </div>
      )}
    </div>
  );
};
```

### **Integration with Existing Project System**

#### **Project Detail Panel Updates**
- Add "Tasks" tab to existing project detail panel
- Show task progress in project overview
- Display task statistics in project cards

#### **Dashboard Updates**
- Add task widgets to agency dashboard
- Show assigned tasks for team members
- Display overdue tasks and notifications

#### **Progress Calculation Integration**
```typescript
// Update project progress based on task completion
const calculateProjectProgress = (tasks: Task[]) => {
  if (tasks.length === 0) return 0;
  
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  return Math.round((completedTasks / tasks.length) * 100);
};

// Auto-update project progress when tasks change
export const updateTaskStatus = mutation({
  // ... existing code
  handler: async (ctx, args) => {
    await ctx.db.patch(args.taskId, { status: args.status });
    
    // Recalculate project progress
    const task = await ctx.db.get(args.taskId);
    const projectTasks = await ctx.db.query("tasks")
      .withIndex("by_project", q => q.eq("projectId", task.projectId))
      .collect();
    
    const progress = calculateProjectProgress(projectTasks);
    await ctx.db.patch(task.projectId, { progress });
  }
});
```

## 🧪 **Testing Strategy**

### **Unit Testing**
- [ ] Test task CRUD operations
- [ ] Validate task assignment logic
- [ ] Test progress calculation accuracy
- [ ] Verify permission-based access

### **Integration Testing**
- [ ] Test task-project relationship
- [ ] Validate real-time updates
- [ ] Test cross-component communication
- [ ] Verify notification system

### **User Acceptance Testing**
- [ ] Task creation and management workflow
- [ ] Team assignment and collaboration
- [ ] Progress tracking accuracy
- [ ] Mobile responsiveness

## 📊 **Success Metrics**

### **Functional Requirements**
- [ ] Tasks can be created within projects
- [ ] Team members can be assigned to tasks
- [ ] Task status updates work correctly
- [ ] Project progress updates automatically
- [ ] Real-time updates function properly
- [ ] Role-based access control works

### **Performance Requirements**
- [ ] Task board loads within 2 seconds
- [ ] Status updates process within 1 second
- [ ] Real-time updates appear immediately
- [ ] Drag-and-drop interactions are smooth

### **User Experience Requirements**
- [ ] Intuitive task creation flow
- [ ] Clear task assignment process
- [ ] Visual progress indicators
- [ ] Responsive design maintained

## 🚀 **Implementation Steps**

### **Immediate Next Steps**
1. **Create Convex Functions**: Start with `convex/tasks.ts`
2. **Build Task Components**: Create basic task UI components
3. **Integrate with Projects**: Add tasks tab to project detail panel
4. **Test Basic Functionality**: Verify CRUD operations work
5. **Add Assignment System**: Implement team member assignments

### **Week 1: Foundation**
- [ ] Create database functions for tasks
- [ ] Build basic task CRUD operations
- [ ] Create simple task list UI
- [ ] Test with real data

### **Week 2: Assignment & Status**
- [ ] Implement task assignment system
- [ ] Add status management
- [ ] Build task board interface
- [ ] Add progress calculation

### **Week 3: Advanced Features**
- [ ] Add task filtering and search
- [ ] Implement due date management
- [ ] Create task comments system
- [ ] Add bulk operations

### **Week 4: Polish & Testing**
- [ ] Add drag-and-drop functionality
- [ ] Implement notifications
- [ ] Complete testing and bug fixes
- [ ] Documentation and deployment

## 🔄 **Future Enhancements**

### **Phase 2 Features**
- [ ] Task templates and automation
- [ ] Time tracking integration
- [ ] Advanced reporting and analytics
- [ ] Mobile app support

### **Integrations**
- [ ] Calendar integration for due dates
- [ ] Email notifications for task updates
- [ ] Slack/Discord integration
- [ ] Third-party time tracking tools

---

## 🎯 **Getting Started**

To begin implementation:

1. **Review current project system** to understand integration points
2. **Create `convex/tasks.ts`** with basic CRUD operations
3. **Build simple task UI** within existing project detail panel
4. **Test functionality** with existing projects and team members
5. **Iterate and expand** based on user feedback

This implementation plan builds upon the solid foundation of the existing project management system, ensuring seamless integration and maintaining the established code quality and user experience standards.