# OneClient + Clerk Data Architecture Diagrams

## Clerk + Convex Entity Relationship

```mermaid
erDiagram
    %% Clerk Entities (Authentication Layer)
    ClerkUser {
        string id PK "user_xxx"
        string email
        string firstName
        string lastName
        object publicMetadata
        object privateMetadata
        datetime createdAt
    }
    
    ClerkOrganization {
        string id PK "org_xxx"
        string name
        string slug
        object publicMetadata
        datetime createdAt
    }
    
    ClerkOrganizationMembership {
        string id PK
        string userId FK
        string organizationId FK
        string role "admin|member"
        datetime createdAt
    }
    
    %% Convex Entities (Business Logic Layer)
    ConvexUser {
        string id PK
        string clerkId FK "References ClerkUser.id"
        string name
        string avatar
        string businessRole "agency_owner|agency_member|freelancer|client"
        string agencyId "References ConvexAgency.clerkOrgId"
        datetime createdAt
        datetime updatedAt
    }
    
    ConvexAgency {
        string id PK
        string clerkOrgId FK "References ClerkOrganization.id"
        string name
        string ownerId "References ClerkUser.id"
        object settings
        datetime createdAt
    }
    
    ConvexClient {
        string id PK
        string clerkId FK "Client's ClerkUser.id"
        string assignedToId "Agency or Freelancer ClerkUser.id"
        string assignedMemberId "Specific agency member ClerkUser.id"
        string companyName
        string status "active|inactive"
        datetime assignedAt
    }
    
    ConvexProject {
        string id PK
        string name
        string description
        string clientId FK
        string assignedToId "ClerkUser.id"
        string status "in-progress|completed|not-started"
        number budget
        datetime startDate
        datetime dueDate
    }
    
    ConvexInvoice {
        string id PK
        string projectId FK
        string clientId FK
        string issuedBy "ClerkUser.id"
        number amount
        string status "draft|sent|paid"
        datetime issueDate
        datetime dueDate
    }
    
    %% Relationships
    ClerkUser ||--o{ ClerkOrganizationMembership : "member of"
    ClerkOrganization ||--o{ ClerkOrganizationMembership : "has members"
    
    ClerkUser ||--|| ConvexUser : "synced to"
    ClerkOrganization ||--|| ConvexAgency : "synced to"
    
    ConvexUser ||--o{ ConvexClient : "manages"
    ConvexClient ||--o{ ConvexProject : "has"
    ConvexProject ||--o{ ConvexInvoice : "generates"
```

## Authentication & Authorization Flow

```mermaid
sequenceDiagram
    participant U as User
    participant NJS as Next.js
    participant CM as Clerk Middleware
    participant CV as Convex
    participant DB as Database
    
    Note over U,DB: User Authentication
    U->>NJS: Request /agency-owner/dashboard
    NJS->>CM: Check authentication
    CM->>CM: Validate JWT token
    CM-->>NJS: User + Role + Org data
    
    Note over NJS: Route-level authorization
    NJS->>NJS: Check if role matches route
    NJS->>CV: Query with Clerk context
    
    Note over CV,DB: Business-level authorization
    CV->>CV: Extract Clerk user ID from context
    CV->>DB: Query user permissions
    DB-->>CV: User business role & relationships
    CV->>CV: Apply business logic filters
    CV->>DB: Execute filtered query
    DB-->>CV: Filtered results
    CV-->>NJS: Authorized data
    NJS-->>U: Render dashboard
```

## Organization & User Management

```mermaid
graph TD
    subgraph "Clerk Organizations"
        CO1[Agency A - org_abc123]
        CO2[Agency B - org_def456]
        CO3[No Organization - Freelancers]
    end
    
    subgraph "Clerk Users in Agency A"
        CU1[Owner - user_owner1]
        CU2[Member - user_member1]
        CU3[Member - user_member2]
        CU4[Client - user_client1]
        CU5[Client - user_client2]
    end
    
    subgraph "Clerk Users - Freelancers"
        CU6[Freelancer - user_free1]
        CU7[Client - user_client3]
        CU8[Client - user_client4]
    end
    
    subgraph "Convex Business Logic"
        CV1[Client Assignments]
        CV2[Project Assignments]
        CV3[Permission Filtering]
    end
    
    %% Organization memberships
    CO1 --> CU1
    CO1 --> CU2
    CO1 --> CU3
    
    %% Business relationships
    CU1 -.->|manages| CU4
    CU1 -.->|manages| CU5
    CU1 -.->|assigns to| CU2
    CU1 -.->|assigns to| CU3
    CU2 -.->|works on| CU4
    CU3 -.->|works on| CU5
    
    CU6 -.->|manages| CU7
    CU6 -.->|manages| CU8
    
    %% Sync to Convex
    CO1 --> CV1
    CO2 --> CV1
    CU1 --> CV2
    CU2 --> CV2
    CU6 --> CV2
    
    style CO1 fill:#e1f5fe
    style CO2 fill:#e1f5fe
    style CU1 fill:#fff3e0
    style CU6 fill:#e8f5e8
```

## User Onboarding & Invitation Flow

```mermaid
flowchart TD
    A[User Registration] --> B{Registration Type}
    
    B -->|Self Registration| C[Freelancer Signup]
    B -->|Self Registration| D[Agency Owner Signup]
    B -->|Invitation| E[Agency Member Invite]
    B -->|Invitation| F[Client Invite]
    
    %% Self Registration Flows
    C --> C1[Clerk: Create user]
    C1 --> C2[Clerk: Set role metadata]
    C2 --> C3[Convex: Sync user data]
    C3 --> C4[Redirect: /freelancer/dashboard]
    
    D --> D1[Clerk: Create user + organization]
    D1 --> D2[Clerk: Set owner role]
    D2 --> D3[Convex: Sync user + agency]
    D3 --> D4[Redirect: /agency-owner/dashboard]
    
    %% Invitation Flows
    E --> E1[Agency Owner sends Clerk org invite]
    E1 --> E2[Email sent with invite link]
    E2 --> E3[Member clicks & accepts]
    E3 --> E4[Clerk: Add to organization]
    E4 --> E5[Clerk: Set member role]
    E5 --> E6[Convex: Sync member data]
    E6 --> E7[Redirect: /agency-member/dashboard]
    
    F --> F1{Invite Source}
    F1 -->|Agency Owner| F2[Custom invite system]
    F1 -->|Freelancer| F3[Custom invite system]
    F2 --> F4[Email with signup link + token]
    F3 --> F4
    F4 --> F5[Client clicks & signs up]
    F5 --> F6[Clerk: Create user with client role]
    F6 --> F7[Convex: Create client relationship]
    F7 --> F8[Redirect: /client/dashboard]
```

## Permission & Data Access Matrix

```mermaid
graph LR
    subgraph "Clerk Roles"
        CR1[agency_owner]
        CR2[agency_member] 
        CR3[freelancer]
        CR4[client]
    end
    
    subgraph "Convex Data Access"
        subgraph "Agency Owner Access"
            AO1[All agency users]
            AO2[All agency clients]
            AO3[All agency projects]
            AO4[All agency invoices]
            AO5[Agency settings]
        end
        
        subgraph "Agency Member Access"
            AM1[Own profile]
            AM2[Assigned client info]
            AM3[Assigned projects]
            AM4[Project tasks]
            AM5[Time tracking]
        end
        
        subgraph "Freelancer Access"
            FL1[Own profile]
            FL2[Own clients]
            FL3[Own projects]
            FL4[Own invoices]
            FL5[Client communication]
        end
        
        subgraph "Client Access"
            CL1[Own profile]
            CL2[Own projects - read only]
            CL3[Own invoices - read only]
            CL4[Messages with assigned member]
            CL5[Project documents]
        end
    end
    
    CR1 --> AO1
    CR1 --> AO2
    CR1 --> AO3
    CR1 --> AO4
    CR1 --> AO5
    
    CR2 --> AM1
    CR2 --> AM2
    CR2 --> AM3
    CR2 --> AM4
    CR2 --> AM5
    
    CR3 --> FL1
    CR3 --> FL2
    CR3 --> FL3
    CR3 --> FL4
    CR3 --> FL5
    
    CR4 --> CL1
    CR4 --> CL2
    CR4 --> CL3
    CR4 --> CL4
    CR4 --> CL5
```

## Data Synchronization Flow

```mermaid
sequenceDiagram
    participant C as Clerk
    participant W as Webhook
    participant NJS as Next.js API
    participant CV as Convex
    
    Note over C,CV: User Created in Clerk
    C->>W: user.created webhook
    W->>NJS: POST /api/webhooks/clerk
    NJS->>CV: syncUserToConvex mutation
    CV->>CV: Create user record with clerkId
    CV-->>NJS: Success
    
    Note over C,CV: Organization Created
    C->>W: organization.created webhook
    W->>NJS: POST /api/webhooks/clerk
    NJS->>CV: syncAgencyToConvex mutation
    CV->>CV: Create agency record with clerkOrgId
    CV-->>NJS: Success
    
    Note over C,CV: User Joins Organization
    C->>W: organizationMembership.created webhook
    W->>NJS: POST /api/webhooks/clerk
    NJS->>CV: updateUserRole mutation
    CV->>CV: Update user with agency relationship
    CV-->>NJS: Success
    
    Note over C,CV: User Updates Profile
    C->>W: user.updated webhook
    W->>NJS: POST /api/webhooks/clerk
    NJS->>CV: updateUserProfile mutation
    CV->>CV: Sync profile changes
    CV-->>NJS: Success
```

## Business Logic Permission Checks

```mermaid
flowchart TD
    A[API Request with Clerk Context] --> B[Extract Clerk User ID]
    B --> C[Get Convex User Record]
    C --> D{Check Business Role}
    
    D -->|agency_owner| E{Same Agency?}
    E -->|Yes| F[Allow: Full Agency Access]
    E -->|No| G[Deny: Different Agency]
    
    D -->|agency_member| H{Assigned to Client?}
    H -->|Yes| I[Allow: Client Project Access]
    H -->|No| J{Agency Common Resource?}
    J -->|Yes| K[Allow: Limited Agency Access]
    J -->|No| L[Deny: Not Assigned]
    
    D -->|freelancer| M{Own Resource?}
    M -->|Yes| N[Allow: Own Data Access]
    M -->|No| O[Deny: Not Owner]
    
    D -->|client| P{Own Data?}
    P -->|Yes| Q[Allow: Read-Only Access]
    P -->|No| R[Deny: Not Owner]
    
    F --> S[Execute Query with Filters]
    I --> S
    K --> S
    N --> S
    Q --> S
    
    G --> T[Return 403 Error]
    L --> T
    O --> T
    R --> T
    
    style F fill:#4caf50
    style I fill:#4caf50
    style K fill:#4caf50
    style N fill:#4caf50
    style Q fill:#4caf50
    style G fill:#f44336
    style L fill:#f44336
    style O fill:#f44336
    style R fill:#f44336
```

## Technical Implementation Stack

```mermaid
graph TB
    subgraph "Frontend Layer"
        A1[Next.js Pages]
        A2[Clerk Components]
        A3[Protected Routes]
    end
    
    subgraph "Middleware Layer" 
        B1[Clerk Middleware]
        B2[Route Protection]
        B3[Role Validation]
    end
    
    subgraph "API Layer"
        C1[Next.js API Routes]
        C2[Clerk Webhooks]
        C3[Convex Functions]
    end
    
    subgraph "Authentication Layer"
        D1[Clerk Auth]
        D2[Organizations]
        D3[User Management]
        D4[Invitations]
    end
    
    subgraph "Business Logic Layer"
        E1[Convex Queries]
        E2[Convex Mutations]
        E3[Permission Filters]
        E4[Business Rules]
    end
    
    subgraph "Data Layer"
        F1[Convex Database]
        F2[Real-time Sync]
        F3[Clerk User Store]
    end
    
    A1 --> B1
    A2 --> B1
    A3 --> B2
    
    B1 --> C1
    B2 --> C2
    B3 --> C3
    
    C1 --> D1
    C2 --> D2
    C3 --> E1
    
    D1 --> E1
    D2 --> E2
    D3 --> E3
    D4 --> E4
    
    E1 --> F1
    E2 --> F1
    E3 --> F2
    E4 --> F3
```