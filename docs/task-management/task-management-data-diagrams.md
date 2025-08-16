# OneClient Task Management System - Data Diagrams

## 📊 Database Schema Relationships

### **Entity Relationship Diagram**

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_ASSIGNMENTS : assigned_to
    USERS ||--o{ TASKS : created_by
    USERS ||--o{ TASKS : assigned_to
    USERS ||--o{ TASK_ASSIGNMENTS : assigned_to
    USERS ||--o{ TASK_COMMENTS : authored
    
    PROJECTS ||--o{ TASKS : contains
    PROJECTS ||--o{ PROJECT_ASSIGNMENTS : has_assignments
    
    TASKS ||--o{ TASK_ASSIGNMENTS : has_assignments
    TASKS ||--o{ TASK_COMMENTS : has_comments
    
    USERS {
        string clerkId PK
        string name
        string email
        string businessRole
        string agencyId
        number createdAt
    }
    
    PROJECTS {
        id _id PK
        string title
        string description
        string clientId FK
        string ownerId FK
        string status
        string priority
        number startDate
        number dueDate
        number budget
        number progress
        number createdAt
        number updatedAt
    }
    
    PROJECT_ASSIGNMENTS {
        id _id PK
        id projectId FK
        string userId FK
        string role
        string assignedBy FK
        number assignedAt
    }
    
    TASKS {
        id _id PK
        string title
        string description
        id projectId FK
        string assignedTo FK
        string status
        string priority
        number dueDate
        number estimatedHours
        number actualHours
        string createdBy FK
        number createdAt
        number updatedAt
    }
    
    TASK_ASSIGNMENTS {
        id _id PK
        id taskId FK
        string userId FK
        string assignedBy FK
        string role
        number assignedAt
    }
    
    TASK_COMMENTS {
        id _id PK
        id taskId FK
        string userId FK
        string content
        id parentCommentId FK
        number createdAt
    }
```

## 🏗️ System Architecture Overview

### **Task Management Data Flow**

```mermaid
graph TD
    A[User Login] --> B[Project Dashboard]
    B --> C[Select Project]
    C --> D[Project Detail Panel]
    D --> E[Tasks Tab]
    
    E --> F[Task Board View]
    E --> G[Task List View]
    
    F --> H[Create Task]
    F --> I[Update Task Status]
    F --> J[Assign Task]
    
    G --> H
    G --> I
    G --> J
    
    H --> K[Save to Database]
    I --> L[Update Task & Project Progress]
    J --> M[Create Assignment Record]
    
    K --> N[Real-time Update UI]
    L --> N
    M --> N
    
    N --> O[Notify Team Members]
    N --> P[Update Project Statistics]
```

## 📋 Task Status Flow Diagram

### **Task Lifecycle States**

```mermaid
stateDiagram-v2
    [*] --> TODO : Create Task
    TODO --> IN_PROGRESS : Start Work
    TODO --> CANCELLED : Cancel Task
    
    IN_PROGRESS --> COMPLETED : Finish Task
    IN_PROGRESS --> ON_HOLD : Pause Work
    IN_PROGRESS --> TODO : Move Back
    IN_PROGRESS --> CANCELLED : Cancel Task
    
    ON_HOLD --> IN_PROGRESS : Resume Work
    ON_HOLD --> TODO : Reset Status
    ON_HOLD --> CANCELLED : Cancel Task
    
    COMPLETED --> IN_PROGRESS : Reopen Task
    CANCELLED --> TODO : Restore Task
    
    COMPLETED --> [*]
    CANCELLED --> [*]
```

## 👥 Role-Based Access Control

### **Permission Matrix**

```mermaid
graph LR
    subgraph "Agency Owner"
        AO1[View All Tasks]
        AO2[Create Tasks]
        AO3[Assign Anyone]
        AO4[Delete Tasks]
        AO5[Manage All Projects]
    end
    
    subgraph "Agency Member"
        AM1[View Assigned Tasks]
        AM2[Create Tasks in Assigned Projects]
        AM3[Update Own Tasks]
        AM4[Comment on Tasks]
    end
    
    subgraph "Freelancer"
        FL1[View Own Project Tasks]
        FL2[Create Tasks]
        FL3[Assign to Self]
        FL4[Manage Own Tasks]
    end
    
    subgraph "Client"
        CL1[View Relevant Tasks]
        CL2[Comment on Tasks]
        CL3[Request Task Updates]
    end
```

## 🔄 Real-time Data Synchronization

### **Convex Query Dependencies**

```mermaid
graph TD
    A[User Authentication] --> B[Project Query]
    B --> C[Task Query by Project]
    C --> D[Task Assignments Query]
    D --> E[Team Members Query]
    
    F[Task Status Update] --> G[Recalculate Project Progress]
    G --> H[Update Project Record]
    H --> I[Broadcast to All Clients]
    
    J[Task Assignment] --> K[Create Assignment Record]
    K --> L[Send Notification]
    L --> M[Update UI Components]
    
    N[Task Comment] --> O[Save Comment]
    O --> P[Update Activity Feed]
    P --> Q[Notify Assignees]
```

## 📊 Task Analytics & Metrics

### **Progress Calculation Logic**

```mermaid
graph TD
    A[Project Tasks] --> B{Count Tasks by Status}
    B --> C[TODO Tasks]
    B --> D[IN_PROGRESS Tasks]
    B --> E[COMPLETED Tasks]
    B --> F[CANCELLED Tasks]
    
    C --> G[Calculate Completion %]
    D --> G
    E --> G
    F --> H[Exclude from Calculation]
    
    G --> I[Update Project Progress]
    I --> J[Update UI Progress Bars]
    I --> K[Trigger Milestone Checks]
```

### **Team Performance Metrics**

```mermaid
graph LR
    subgraph "Individual Metrics"
        IM1[Tasks Completed]
        IM2[Average Completion Time]
        IM3[Overdue Tasks]
        IM4[Task Quality Score]
    end
    
    subgraph "Team Metrics"
        TM1[Team Velocity]
        TM2[Project Progress Rate]
        TM3[Collaboration Score]
        TM4[Client Satisfaction]
    end
    
    subgraph "Project Metrics"
        PM1[Total Tasks]
        PM2[Completion Percentage]
        PM3[Time to Completion]
        PM4[Budget Utilization]
    end
    
    IM1 --> TM1
    IM2 --> TM2
    IM3 --> TM3
    IM4 --> TM4
    
    TM1 --> PM1
    TM2 --> PM2
    TM3 --> PM3
    TM4 --> PM4
```

## 🎨 UI Component Hierarchy

### **Task Management Interface Structure**

```mermaid
graph TD
    A[ProjectDetailPanel] --> B[TasksTab]
    B --> C[TaskBoard]
    B --> D[TaskList]
    
    C --> E[TaskColumn - TODO]
    C --> F[TaskColumn - IN_PROGRESS]
    C --> G[TaskColumn - COMPLETED]
    
    E --> H[TaskCard]
    F --> H
    G --> H
    
    H --> I[TaskPriorityBadge]
    H --> J[TaskAssigneeAvatar]
    H --> K[TaskDueDate]
    
    D --> L[TaskListItem]
    L --> M[TaskCheckbox]
    L --> N[TaskTitle]
    L --> O[TaskMetadata]
    
    B --> P[CreateTaskButton]
    P --> Q[TaskCreateModal]
    Q --> R[TaskForm]
    
    H --> S[TaskDetailModal]
    S --> T[TaskEditForm]
    S --> U[TaskComments]
    S --> V[TaskActivity]
```

## 🔗 API Integration Points

### **Convex Query/Mutation Flow**

```mermaid
sequenceDiagram
    participant UI as React Component
    participant Hook as useTask Hook
    participant Convex as Convex Functions
    participant DB as Database
    
    UI->>Hook: Create Task
    Hook->>Convex: createTask mutation
    Convex->>DB: Insert task record
    DB->>Convex: Return task ID
    Convex->>Hook: Success response
    Hook->>UI: Update local state
    
    UI->>Hook: Load Tasks
    Hook->>Convex: getTasksByProject query
    Convex->>DB: Query tasks with filters
    DB->>Convex: Return task list
    Convex->>Hook: Real-time updates
    Hook->>UI: Re-render components
    
    UI->>Hook: Update Task Status
    Hook->>Convex: updateTaskStatus mutation
    Convex->>DB: Update task + recalculate progress
    DB->>Convex: Confirm updates
    Convex->>Hook: Broadcast changes
    Hook->>UI: Update all affected components
```

## 📱 Mobile Responsive Design Structure

### **Responsive Task Board Layout**

```mermaid
graph TD
    subgraph "Desktop (>768px)"
        D1[3-Column Kanban Board]
        D2[Side Panel Task Details]
        D3[Full Task Cards]
    end
    
    subgraph "Tablet (768px-1024px)"
        T1[2-Column Board + Drawer]
        T2[Collapsible Side Panel]
        T3[Compact Task Cards]
    end
    
    subgraph "Mobile (<768px)"
        M1[Single Column List]
        M2[Full-Screen Modals]
        M3[Swipe Actions]
        M4[Bottom Sheet Details]
    end
    
    D1 --> T1
    T1 --> M1
    D2 --> T2
    T2 --> M2
    D3 --> T3
    T3 --> M4
```

## 🚀 Deployment & Scaling Considerations

### **Performance Optimization Strategy**

```mermaid
graph TD
    A[Database Queries] --> B[Indexed Searches]
    B --> C[by_project index]
    B --> D[by_assignee index]
    B --> E[by_status index]
    
    F[Real-time Updates] --> G[Optimistic UI Updates]
    G --> H[Local State Management]
    G --> I[Conflict Resolution]
    
    J[Data Loading] --> K[Incremental Loading]
    K --> L[Pagination for Large Task Lists]
    K --> M[Lazy Load Task Details]
    
    N[Caching Strategy] --> O[Query Result Caching]
    O --> P[Component-Level Memoization]
    O --> Q[Image/Avatar Caching]
```

## 🔐 Security & Data Privacy

### **Data Access Control Matrix**

```mermaid
graph LR
    subgraph "Data Sensitivity Levels"
        L1[Public - Project Names]
        L2[Internal - Task Details]  
        L3[Confidential - Client Data]
        L4[Restricted - Financial Info]
    end
    
    subgraph "Access Levels"
        A1[Agency Owner - Full Access]
        A2[Agency Member - Limited]
        A3[Freelancer - Own Projects]
        A4[Client - Relevant Only]
    end
    
    A1 --> L1
    A1 --> L2
    A1 --> L3
    A1 --> L4
    
    A2 --> L1
    A2 --> L2
    
    A3 --> L1
    A3 --> L2
    
    A4 --> L1
```

---

## 📝 Implementation Notes

### **Key Design Decisions**

1. **Single vs Multiple Assignment**: Tasks support single assignee with option for multiple via separate assignment table
2. **Status Workflow**: Simple 4-state workflow (TODO → IN_PROGRESS → COMPLETED/CANCELLED) with ability to move backward
3. **Progress Calculation**: Automatic based on completed vs total tasks, excluding cancelled tasks
4. **Real-time Updates**: Convex handles all real-time synchronization automatically
5. **Mobile-First**: Responsive design with touch-friendly interactions

### **Database Optimization**

- **Indexes**: Created for common query patterns (by_project, by_assignee, by_status)
- **Relationships**: Foreign keys maintain data integrity
- **Performance**: Efficient queries with proper filtering and pagination
- **Scalability**: Schema supports thousands of tasks per project

### **Integration Strategy**

- **Minimal Disruption**: New features integrate with existing project system
- **Code Reuse**: Leverages existing components and hooks where possible
- **Consistent UX**: Maintains established design patterns and user flows
- **Backward Compatibility**: Existing projects work without tasks initially

This comprehensive data diagram provides the technical foundation for implementing the task management system while ensuring it integrates seamlessly with the existing OneClient project management infrastructure.