# OneClient Project Management Data Diagrams

## 🗄️ **Database Schema Overview**

This document provides comprehensive visual diagrams and data flow representations for the OneClient project management system.

## 📊 **Entity Relationship Diagram**

```mermaid
erDiagram
    USERS {
        string clerkId PK
        string email
        string name
        string avatar
        enum businessRole
        string agencyId FK
        string invitedByUserId FK
        string invitedByAgencyId FK
        number createdAt
        number updatedAt
    }
    
    AGENCIES {
        string clerkOrgId PK
        string name
        string ownerId FK
        object settings
        number createdAt
    }
    
    PROJECTS {
        id _id PK
        string title
        string description
        string clientId FK
        string agencyId FK
        string ownerId FK
        enum status
        enum priority
        number startDate
        number dueDate
        number completedAt
        number progress
        number budget
        number createdAt
        number updatedAt
    }
    
    PROJECT_ASSIGNMENTS {
        id _id PK
        id projectId FK
        string userId FK
        string role
        number assignedAt
        string assignedBy FK
    }
    
    TASKS {
        id _id PK
        id projectId FK
        string title
        string description
        string assignedTo FK
        string assignedBy FK
        enum status
        enum priority
        number dueDate
        number completedAt
        number estimatedHours
        number actualHours
        number order
        number createdAt
        number updatedAt
    }
    
    PROJECT_DOCUMENTS {
        id _id PK
        id projectId FK
        string name
        string fileUrl
        number fileSize
        string fileType
        string uploadedBy FK
        number uploadedAt
        boolean visibleToClient
        array tags
    }
    
    PROJECT_COMMENTS {
        id _id PK
        id projectId FK
        id taskId FK
        string authorId FK
        string content
        id parentCommentId FK
        array mentions
        number createdAt
        number updatedAt
        number deletedAt
    }
    
    CLIENT_INVITATIONS {
        id _id PK
        string email
        string inviterUserId FK
        string inviterAgencyId FK
        string token
        string companyName
        string personalMessage
        enum status
        number expiresAt
        number createdAt
        number acceptedAt
    }

    %% Relationships
    USERS ||--o{ AGENCIES : "owns"
    USERS }|--|| AGENCIES : "belongs_to"
    USERS ||--o{ PROJECTS : "owns"
    USERS ||--o{ PROJECTS : "is_client_of"
    PROJECTS ||--o{ PROJECT_ASSIGNMENTS : "has"
    USERS ||--o{ PROJECT_ASSIGNMENTS : "assigned_to"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "assigned_to"
    PROJECTS ||--o{ PROJECT_DOCUMENTS : "has"
    USERS ||--o{ PROJECT_DOCUMENTS : "uploaded_by"
    PROJECTS ||--o{ PROJECT_COMMENTS : "has"
    TASKS ||--o{ PROJECT_COMMENTS : "has"
    USERS ||--o{ PROJECT_COMMENTS : "authored_by"
    PROJECT_COMMENTS ||--o{ PROJECT_COMMENTS : "replies_to"
    USERS ||--o{ CLIENT_INVITATIONS : "invited_by"
    AGENCIES ||--o{ CLIENT_INVITATIONS : "from_agency"
```

## 🔄 **Data Flow Diagrams**

### **Project Creation Flow**
```mermaid
flowchart TD
    A[User Creates Project] --> B{User Role?}
    
    B -->|Agency Owner| C[Select Client from Agency Clients]
    B -->|Freelancer| D[Select Client from Freelancer Clients]
    
    C --> E[Fill Project Details]
    D --> E
    
    E --> F[Assign Team Members]
    F --> G[Set Timeline & Budget]
    G --> H[Save to Projects Table]
    
    H --> I[Create Project Assignments]
    I --> J[Send Notifications]
    J --> K[Update Dashboard]
```

### **Task Management Flow**
```mermaid
flowchart TD
    A[Create Task] --> B[Assign to Team Member]
    B --> C[Set Priority & Due Date]
    C --> D[Save to Tasks Table]
    
    D --> E[Task Status Updates]
    E --> F{Status Changed?}
    
    F -->|In Progress| G[Update Project Progress]
    F -->|Completed| H[Calculate Project Completion]
    F -->|Blocked| I[Send Alert to Project Manager]
    
    G --> J[Notify Stakeholders]
    H --> K[Check if Project Complete]
    I --> J
    
    K --> L{All Tasks Done?}
    L -->|Yes| M[Mark Project Complete]
    L -->|No| N[Continue Project]
```

### **Permission-Based Data Access**
```mermaid
flowchart TD
    A[User Requests Project Data] --> B{User Role?}
    
    B -->|Agency Owner| C[Query: agencyId = user.agencyId]
    B -->|Agency Member| D[Query: assignments WHERE userId = user.id]
    B -->|Freelancer| E[Query: ownerId = user.id]
    B -->|Client| F[Query: clientId = user.id]
    
    C --> G[Return All Agency Projects]
    D --> H[Return Only Assigned Projects]
    E --> I[Return Only Owned Projects]
    F --> J[Return Only Client Projects]
    
    G --> K[Apply Visibility Rules]
    H --> K
    I --> K
    J --> K
    
    K --> L[Return Filtered Data]
```

## 🏗️ **System Architecture Diagram**

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[React Components]
        STATE[State Management]
        HOOKS[Custom Hooks]
    end
    
    subgraph "API Layer"
        QUERIES[Convex Queries]
        MUTATIONS[Convex Mutations]
        AUTH[Auth Middleware]
    end
    
    subgraph "Business Logic"
        PERMISSIONS[Permission System]
        VALIDATION[Data Validation]
        CALCULATIONS[Progress Calculations]
    end
    
    subgraph "Data Layer"
        CONVEX[(Convex Database)]
        FILES[File Storage]
        CLERK[Clerk Auth]
    end
    
    UI --> HOOKS
    HOOKS --> QUERIES
    HOOKS --> MUTATIONS
    
    QUERIES --> AUTH
    MUTATIONS --> AUTH
    AUTH --> PERMISSIONS
    
    PERMISSIONS --> VALIDATION
    VALIDATION --> CALCULATIONS
    CALCULATIONS --> CONVEX
    
    CONVEX --> FILES
    CONVEX --> CLERK
```

## 📋 **Data Relationship Patterns**

### **1. Project Ownership Model**
```
Agency Owner Project:
┌─────────────────┐
│    PROJECT      │
├─────────────────┤
│ ownerId: A1     │ ← Agency Owner
│ agencyId: AG1   │ ← Agency
│ clientId: C1    │ ← Client
└─────────────────┘
        │
        ▼
┌─────────────────┐
│   ASSIGNMENTS   │
├─────────────────┤
│ userId: M1      │ ← Agency Member 1
│ userId: M2      │ ← Agency Member 2
│ userId: M3      │ ← Agency Member 3
└─────────────────┘

Freelancer Project:
┌─────────────────┐
│    PROJECT      │
├─────────────────┤
│ ownerId: F1     │ ← Freelancer
│ agencyId: null  │ ← No Agency
│ clientId: C2    │ ← Client
└─────────────────┘
        │
        ▼
┌─────────────────┐
│   ASSIGNMENTS   │
├─────────────────┤
│ userId: F1      │ ← Only Freelancer
└─────────────────┘
```

### **2. Task Hierarchy Structure**
```
Project → Tasks → Comments
   │         │
   │         └── Sub-tasks (via order field)
   │
   └── Documents
   └── Comments (project-level)
   └── Team Assignments

Example:
PROJECT: "Website Redesign"
├── TASK: "Design Homepage" (order: 1)
│   ├── COMMENT: "Initial concepts ready"
│   └── COMMENT: "Client feedback received"
├── TASK: "Develop Frontend" (order: 2)
│   └── COMMENT: "Waiting for designs"
├── TASK: "Setup Backend" (order: 3)
└── DOCUMENT: "Brand Guidelines.pdf"
└── DOCUMENT: "Wireframes.fig"
```

### **3. Permission Inheritance**
```
Agency Level:
Agency Owner → Full Access to All Agency Projects
     │
     ├── Agency Member 1 → Projects where assigned
     ├── Agency Member 2 → Projects where assigned  
     └── Agency Member 3 → Projects where assigned

Project Level:
Project → Assigned Team Members → Can See:
    │                              ├── Project Details
    │                              ├── Assigned Tasks  
    │                              ├── Internal Documents
    │                              └── Comments
    │
    └── Client → Can See:
                 ├── Project Overview
                 ├── Public Documents
                 ├── Progress Updates
                 └── Comments (if included)
```

## 🔍 **Query Optimization Patterns**

### **Efficient Data Loading**
```sql
-- Get Agency Owner Dashboard Data
1. Query projects by agencyId
2. Query assignments for each project
3. Query task counts by project status
4. Calculate aggregate statistics

-- Get Agency Member Dashboard Data  
1. Query assignments by userId
2. Query projects from assignment results
3. Query tasks assigned to member
4. Filter documents by visibility

-- Get Client Dashboard Data
1. Query projects by clientId
2. Query visible documents
3. Query project comments mentioning client
4. Calculate project progress
```

### **Index Strategy**
```javascript
// Primary Indexes for Performance
projects: ["by_client", "by_agency", "by_owner", "by_status", "by_due_date"]
tasks: ["by_project", "by_assigned_to", "by_status", "by_project_status"]  
assignments: ["by_project", "by_user", "by_assignee"]
documents: ["by_project", "by_uploaded_by", "by_client_visible"]
comments: ["by_project", "by_task", "by_author", "by_parent"]

// Compound Indexes for Complex Queries
["projectId", "status"] → Get all completed tasks for a project
["agencyId", "status"] → Get all active projects for an agency
["userId", "assignedAt"] → Get recent assignments for a user
```

## 📊 **Data Analytics Structure**

### **Project Metrics**
```mermaid
pie title Project Status Distribution
    "In Progress" : 45
    "Completed" : 30
    "Planned" : 15
    "On Hold" : 10

pie title Task Completion Rate
    "Completed" : 65
    "In Progress" : 25
    "Todo" : 10
```

### **Team Performance Tracking**
```
Team Member Performance Metrics:
┌──────────────────┬──────────┬─────────────┬──────────────┐
│ Team Member      │ Projects │ Tasks Done  │ Avg. Hours   │
├──────────────────┼──────────┼─────────────┼──────────────┤
│ Alice (Designer) │    3     │     12      │     2.5      │
│ Bob (Developer)  │    2     │     18      │     4.2      │
│ Carol (Manager)  │    4     │      8      │     1.8      │
└──────────────────┴──────────┴─────────────┴──────────────┘

Project Health Indicators:
- Tasks overdue / Total tasks
- Team utilization rate
- Client satisfaction score
- Budget vs. actual spend
```

## 🔗 **Integration Points**

### **Clerk Authentication Integration**
```mermaid
sequenceDiagram
    participant U as User
    participant C as Clerk
    participant CV as Convex
    participant DB as Database
    
    U->>C: Login/Signup
    C->>CV: User Data + Role
    CV->>DB: Sync User Info
    
    U->>CV: Request Projects
    CV->>C: Validate Token
    C->>CV: User Role + Permissions
    CV->>DB: Query with Role Filter
    DB->>CV: Filtered Results
    CV->>U: Project Data
```

### **File Storage Integration**
```mermaid
flowchart LR
    A[Upload File] --> B[Convex File Storage]
    B --> C[Generate File URL]
    C --> D[Save to projectDocuments]
    D --> E[Set Client Visibility]
    E --> F[Notify Team Members]
```

## 🔄 **Real-time Updates Flow**

### **Live Project Updates**
```mermaid
sequenceDiagram
    participant U1 as User 1
    participant U2 as User 2  
    participant CV as Convex
    participant DB as Database
    
    U1->>CV: Update Task Status
    CV->>DB: Save Task Change
    DB->>CV: Confirm Update
    CV->>U2: Real-time Notification
    CV->>U1: Update Confirmation
    
    Note over CV,DB: Triggers project progress recalculation
    CV->>DB: Update Project Progress
    CV->>U1: Updated Progress
    CV->>U2: Updated Progress
```

## 📋 **Data Validation Rules**

### **Business Logic Constraints**
```typescript
// Project Validation Rules
const projectValidation = {
  title: "Required, 3-100 characters",
  clientId: "Must be valid client user",
  ownerId: "Must match authenticated user", 
  dueDate: "Must be future date",
  progress: "0-100 range",
  status: "Valid enum value only"
}

// Task Validation Rules  
const taskValidation = {
  title: "Required, 3-200 characters",
  projectId: "Must exist and user must have access",
  assignedTo: "Must be project team member",
  estimatedHours: "Positive number only",
  order: "Unique within project"
}

// Assignment Validation Rules
const assignmentValidation = {
  userId: "Must be agency member if agency project",
  projectId: "Must exist and user must be owner",
  role: "Optional valid role string"
}
```

## 🚀 **Scalability Considerations**

### **Data Growth Projections**
```
Year 1: 1,000 projects, 10,000 tasks, 100 users
Year 2: 5,000 projects, 50,000 tasks, 500 users  
Year 3: 20,000 projects, 200,000 tasks, 2,000 users

Index Size Estimates:
- projects table: ~20MB
- tasks table: ~200MB  
- documents table: ~50MB
- comments table: ~100MB

Query Performance Targets:
- Project list: <500ms
- Task updates: <200ms
- Document uploads: <3s
- Real-time updates: <100ms
```

### **Optimization Strategies**
```
1. Pagination for large project lists
2. Virtual scrolling for task lists
3. Lazy loading of comments and documents
4. Caching of aggregated statistics
5. Background processing for progress calculations
6. Efficient file storage with CDN delivery
```

---

This comprehensive data diagram documentation provides the foundation for understanding, implementing, and maintaining the OneClient project management system's data architecture.