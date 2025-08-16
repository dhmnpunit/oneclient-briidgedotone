# Complete Agency Member Analysis & Implementation Plan

## **🔍 Detailed Page Analysis**

### **1. Dashboard Page** (`/agency-member/dashboard/page.tsx`)
**Status**: ❌ **Wrong Data Scope**
- **Current**: Shows agency-wide revenue, projects, metrics
- **Should**: Show member-specific assigned work metrics only
- **Issues**: Function name "AgencyOwnerDashboard", uses mock global data
- **Fix Needed**: Member-specific analytics, assigned projects only

### **2. Tasks Page** (`/agency-member/tasks/page.tsx`) 
**Status**: ❌ **Mock Data Only**
- **Current**: Uses hardcoded mock tasks array
- **Should**: Query real Convex data filtered by assignment
- **Issues**: No real-time updates, no assignment filtering
- **Fix Needed**: Connect to Convex `getTasksForUser` with member filtering

### **3. Projects Page** (`/agency-member/projects/page.tsx`)
**Status**: ⚠️ **Partially Correct**
- **Current**: Filters by `assignedClientIds` (good approach)
- **Issues**: Uses mock data, should use real Convex queries
- **Good**: Already implements assignment-based filtering logic
- **Fix Needed**: Replace mock data with real Convex queries

### **4. Clients Page** (`/agency-member/clients/page.tsx`)
**Status**: ✅ **Correctly Scoped**
- **Current**: Properly filters clients by assignment (`clientIds`)
- **Logic**: `mockAgencyMembers[0].clientIds` → filter clients
- **Good**: Shows only assigned clients, member-specific stats
- **Fix Needed**: Connect to real data instead of mock

### **5. Messages Page** (`/agency-member/messages/page.tsx`)
**Status**: ✅ **Functional**
- **Current**: Full messaging interface with team & client contacts
- **Scope**: Appropriate for agency members (can message everyone)
- **Fix Needed**: Minor - connect to real Convex queries

### **6. Team Page** (`/agency-member/team/page.tsx`)
**Status**: ❌ **Wrong Permissions**
- **Current**: Full team management interface with member actions
- **Should**: Read-only team directory (no management capabilities)
- **Issues**: Has create/edit/delete functionality
- **Fix Needed**: Remove management features, make view-only

### **7. Documents Page** (`/agency-member/documents/page.tsx`)
**Status**: ✅ **Appropriate Scope**
- **Current**: Document viewing and basic management
- **Scope**: Good for collaboration and project work
- **Fix Needed**: Minor - connect to real data

### **8. Settings Page** (`/agency-member/settings/page.tsx`)
**Status**: ✅ **Member-Appropriate**
- **Current**: Personal account settings only
- **Scope**: Perfect - no agency-wide settings access
- **Fix Needed**: Minor UI improvements

## **📋 Implementation Plan**

### **Phase 1: Data Integration & Backend (2-3 days)**

#### **Step 1.1: Update Convex Queries**
```typescript
// Add to convex/projects.ts
export const getProjectsForAgencyMember = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db.query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", args.userId))
      .first();
    
    if (!user || user.businessRole !== "agency_member") {
      return [];
    }
    
    // Get projects where member is assigned
    return await ctx.db.query("projects")
      .filter(q => q.or(
        q.eq(q.field("assignedMembers"), user.clerkId),
        q.eq(q.field("ownerId"), user.clerkId)
      ))
      .collect();
  }
});

// Add to convex/tasks.ts  
export const getTasksForAgencyMember = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.query("tasks")
      .filter(q => q.eq(q.field("assignedTo"), args.userId))
      .collect();
  }
});
```

#### **Step 1.2: Create Member Analytics Query**
```typescript
// Add to convex/analytics.ts
export const getMemberDashboardStats = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const tasks = await getTasksForAgencyMember(ctx, { userId: args.userId });
    const projects = await getProjectsForAgencyMember(ctx, { userId: args.userId });
    
    return {
      assignedTasks: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'completed').length,
      assignedProjects: projects.length,
      activeProjects: projects.filter(p => p.status === 'in_progress').length
    };
  }
});
```

### **Phase 2: Frontend Data Integration (2 days)**

#### **Step 2.1: Update Dashboard**
```typescript
// src/app/agency-member/dashboard/page.tsx
export default function AgencyMemberDashboard() {
  const { user } = useUser();
  const memberStats = useQuery(
    api.analytics.getMemberDashboardStats,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Replace hardcoded stats with memberStats
  // Remove "New Project" button (members can't create)
}
```

#### **Step 2.2: Update Tasks Page**
```typescript
// src/app/agency-member/tasks/page.tsx
export default function MemberTasksPage() {
  const { user } = useUser();
  const tasks = useQuery(
    api.tasks.getTasksForAgencyMember,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Remove task creation capabilities
  // Keep task viewing and updating
}
```

### **Phase 3: Permission Restrictions (1 day)**

#### **Step 3.1: Remove Create/Management Buttons**
- **Dashboard**: Remove "New Project" button
- **Tasks**: Remove "Add Task" button 
- **Projects**: Remove "New Project" button
- **Team**: Remove all management actions (add/edit/delete)

#### **Step 3.2: Update Navigation Logic**
```typescript
// Update shared/layouts/dashboard-layout.tsx
const memberNavigation = [
  { name: 'Dashboard', href: '/agency-member/dashboard' },
  { name: 'My Tasks', href: '/agency-member/tasks' },
  { name: 'Projects', href: '/agency-member/projects' },
  { name: 'Clients', href: '/agency-member/clients' },
  { name: 'Messages', href: '/agency-member/messages' },
  { name: 'Team', href: '/agency-member/team' }, // View-only
  { name: 'Documents', href: '/agency-member/documents' },
  { name: 'Settings', href: '/agency-member/settings' }
];
```

### **Phase 4: Real-time Integration (1 day)**

#### **Step 4.1: Connect Message System**
```typescript
// Update messages page to use real Convex queries
const conversations = useQuery(api.messages.getConversationsForUser, 
  { userId: user?.id }
);
```

#### **Step 4.2: Add Live Task Updates**
```typescript
// Ensure tasks auto-update when assigned by owners
// Connect subtasks and comments to real Convex mutations
```

### **Phase 5: UI Polish & Testing (1 day)**

#### **Step 5.1: Update Headers and Labels**
- Change "Total Revenue" → "My Task Completion"
- Change "Active Projects" → "Assigned Projects" 
- Update page titles to be member-specific

#### **Step 5.2: Test Permission Boundaries**
- Verify members only see assigned data
- Test that management features are hidden
- Ensure real-time updates work correctly

## **🎯 Quick Summary**

**Current State**: 70% complete UI, 30% correct data scoping
**Time to Complete**: 6-7 days
**Priority Order**: Backend queries → Data integration → Permission cleanup → Polish

**Key Changes Needed**:
1. **Replace mock data** with Convex queries  
2. **Add assignment-based filtering** for all data
3. **Remove management capabilities** (create/edit/delete)
4. **Update analytics** to be member-specific only
5. **Connect real-time features** to Convex

The agency member functionality is well-structured but needs **data scoping** and **permission restrictions** to function properly as a limited-access role.

## **🔗 Related Files**

### **Frontend Pages to Update**
- `/src/app/agency-member/dashboard/page.tsx` - Replace with member-specific analytics
- `/src/app/agency-member/tasks/page.tsx` - Connect to filtered Convex queries
- `/src/app/agency-member/projects/page.tsx` - Replace mock data with real queries
- `/src/app/agency-member/clients/page.tsx` - Connect to real data (already has correct logic)
- `/src/app/agency-member/team/page.tsx` - Remove management features, make view-only

### **Backend Functions to Add/Update**
- `convex/projects.ts` - Add `getProjectsForAgencyMember`
- `convex/tasks.ts` - Add `getTasksForAgencyMember` 
- `convex/analytics.ts` - Create new file with `getMemberDashboardStats`
- `convex/messages.ts` - Ensure proper user filtering

### **Shared Components to Update**
- `src/components/shared/layouts/dashboard-layout.tsx` - Update navigation for members
- `src/components/auth/ProtectedRoute.tsx` - Ensure proper member role validation

## **🚀 Implementation Priority**

### **High Priority (Must Fix)**
1. Dashboard data scoping (shows wrong metrics)
2. Tasks page real data integration
3. Remove inappropriate management buttons

### **Medium Priority (Should Fix)**
2. Projects page real data connection
3. Team page permission restrictions
4. Message system real-time connection

### **Low Priority (Nice to Have)**
1. UI polish and label updates
2. Enhanced member-specific features
3. Performance optimizations

This plan will transform the agency member role from a mock interface to a fully functional, properly scoped team member experience within the OneClient platform.