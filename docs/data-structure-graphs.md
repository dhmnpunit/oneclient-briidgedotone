# OneClient Data Structure & Relationships

## Entity Relationship Diagram

```mermaid
erDiagram
    User {
        string id PK
        string email UK
        string name
        string passwordHash
        UserRole role
        string avatar
        datetime createdAt
        datetime updatedAt
    }
    
    Agency {
        string id PK
        string name
        string ownerId FK
        string description
        datetime createdAt
    }
    
    AgencyMember {
        string id PK
        string userId FK
        string agencyId FK
        string assignedBy FK
        array clientIds
        datetime joinedAt
    }
    
    Client {
        string id PK
        string userId FK
        string assignedToId FK
        string companyName
        string status
        datetime assignedAt
    }
    
    Project {
        string id PK
        string name
        string description
        string clientId FK
        string assignedToId FK
        string status
        number budget
        datetime startDate
        datetime dueDate
        datetime createdAt
    }
    
    Invoice {
        string id PK
        string projectId FK
        string clientId FK
        string issuedBy FK
        number amount
        string status
        datetime issueDate
        datetime dueDate
    }
    
    Message {
        string id PK
        string fromId FK
        string toId FK
        string threadId
        string content
        boolean read
        datetime sentAt
    }
    
    Invitation {
        string id PK
        string invitedBy FK
        string email
        UserRole role
        string token
        string status
        datetime expiresAt
        datetime createdAt
    }

    %% Relationships
    User ||--o{ Agency : owns
    User ||--o{ AgencyMember : "is member"
    User ||--o{ Client : "is client"
    Agency ||--o{ AgencyMember : contains
    AgencyMember ||--o{ Client : manages
    User ||--o{ Client : "assigned to"
    Client ||--o{ Project : has
    User ||--o{ Project : "assigned to"
    Project ||--o{ Invoice : generates
    User ||--o{ Message : sends
    User ||--o{ Message : receives
    User ||--o{ Invitation : creates
```

## User Role Hierarchy

```mermaid
graph TD
    A[Users] --> B[Agency Owner]
    A --> C[Agency Member]
    A --> D[Freelancer] 
    A --> E[Client]
    
    B --> F[Owns Agency]
    B --> G[Manages All Members]
    B --> H[Access All Data]
    
    C --> I[Belongs to Agency]
    C --> J[Manages Assigned Clients]
    C --> K[Limited Data Access]
    
    D --> L[Independent Worker]
    D --> M[Manages Own Clients]
    D --> N[Own Data Only]
    
    E --> O[Belongs to Freelancer/Member]
    E --> P[Views Own Projects]
    E --> Q[Read-Only Access]
    
    style B fill:#e1f5fe
    style C fill:#f3e5f5
    style D fill:#e8f5e8
    style E fill:#fff3e0
```

## Permission Matrix

```mermaid
graph LR
    subgraph "Agency Owner Permissions"
        A1[Create/Edit Agency]
        A2[Invite Agency Members]
        A3[Assign Clients to Members]
        A4[View All Projects]
        A5[Generate All Invoices]
        A6[Agency-wide Reports]
    end
    
    subgraph "Agency Member Permissions"
        B1[View Own Profile]
        B2[Work on Assigned Projects]
        B3[View Assigned Client Info]
        B4[Update Project Status]
        B5[Time Tracking]
        B6[Project Communication]
    end
    
    subgraph "Freelancer Permissions"
        C1[View Own Profile]
        C2[Invite Clients]
        C3[Manage Own Clients]
        C4[View Own Projects]
        C5[Generate Invoices]
        C6[Client Communication]
    end
    
    subgraph "Client Permissions"
        D1[View Own Profile]
        D2[View Own Projects]
        D3[View Own Invoices]
        D4[Message Assigned Member]
        D5[Download Documents]
    end
```

## Data Flow Architecture

```mermaid
flowchart TD
    A[Client Request] --> B[Next.js Middleware]
    B --> C{Authentication Check}
    C -->|Failed| D[Redirect to Login]
    C -->|Success| E{Authorization Check}
    E -->|Failed| F[403 Forbidden]
    E -->|Success| G[API Route/Page]
    
    G --> H[Convex Client]
    H --> I[Convex Backend]
    I --> J{Role-based Query}
    
    J -->|Agency Owner| K[Query All Agency Data]
    J -->|Agency Member| L[Query Assigned Data]
    J -->|Freelancer| M[Query Own Data]
    J -->|Client| N[Query Own View Data]
    
    K --> O[Filter Results]
    L --> O
    M --> O
    N --> O
    
    O --> P[Return to Client]
    P --> Q[Render UI]
    
    style C fill:#ffeb3b
    style E fill:#ff9800
    style J fill:#4caf50
```

## Database Schema Design

```mermaid
classDiagram
    class User {
        +String id
        +String email
        +String name
        +String passwordHash
        +UserRole role
        +String avatar
        +DateTime createdAt
        +DateTime updatedAt
        +authenticate()
        +hasRole()
        +canAccess()
    }
    
    class Agency {
        +String id
        +String name
        +String ownerId
        +String description
        +DateTime createdAt
        +addMember()
        +removeMember()
        +getMembers()
    }
    
    class Client {
        +String id
        +String userId
        +String assignedToId
        +String companyName
        +String status
        +DateTime assignedAt
        +getProjects()
        +getInvoices()
        +canBeAccessedBy()
    }
    
    class Project {
        +String id
        +String name
        +String clientId
        +String assignedToId
        +ProjectStatus status
        +Number budget
        +DateTime startDate
        +DateTime dueDate
        +updateStatus()
        +generateInvoice()
        +canBeAccessedBy()
    }
    
    User ||--o{ Agency : owns
    User ||--o{ Client : "assigned to"
    Client ||--o{ Project : has
    Agency ||--o{ User : contains
```

## Access Control Logic

```mermaid
flowchart TD
    A[Resource Access Request] --> B{User Role}
    
    B -->|Agency Owner| C{Same Agency?}
    C -->|Yes| D[ALLOW: Full Access]
    C -->|No| E[DENY: Different Agency]
    
    B -->|Agency Member| F{Assigned Client?}
    F -->|Yes| G[ALLOW: Client Data]
    F -->|No| H{Agency Resource?}
    H -->|Yes| I[ALLOW: Limited Agency Data]
    H -->|No| J[DENY: Not Assigned]
    
    B -->|Freelancer| K{Own Resource?}
    K -->|Yes| L[ALLOW: Own Data]
    K -->|No| M[DENY: Not Owner]
    
    B -->|Client| N{Own Data?}
    N -->|Yes| O[ALLOW: Read-Only]
    N -->|No| P[DENY: Not Owner]
    
    style D fill:#4caf50
    style G fill:#4caf50
    style I fill:#4caf50
    style L fill:#4caf50
    style O fill:#4caf50
    style E fill:#f44336
    style J fill:#f44336
    style M fill:#f44336
    style P fill:#f44336
```

## Invitation & Onboarding Flow

```mermaid
stateDiagram-v2
    [*] --> PendingInvitation
    PendingInvitation --> InvitationSent : send_email()
    InvitationSent --> InvitationClicked : user_clicks_link()
    InvitationSent --> InvitationExpired : timeout()
    
    InvitationClicked --> RegistrationForm : valid_token()
    InvitationClicked --> InvalidInvitation : invalid_token()
    
    RegistrationForm --> AccountCreated : complete_registration()
    AccountCreated --> RoleAssigned : assign_role_and_relationships()
    RoleAssigned --> OnboardingComplete : setup_profile()
    
    OnboardingComplete --> [*]
    InvitationExpired --> [*]
    InvalidInvitation --> [*]
```

## Security Layers

```mermaid
graph TD
    A[Frontend Request] --> B[Next.js Middleware Layer]
    B --> C[Authentication Validation]
    C --> D[Role-based Route Protection]
    D --> E[API Route Handler]
    E --> F[Input Validation & Sanitization]
    F --> G[Convex Backend]
    G --> H[Database Query with Filters]
    H --> I[Row-level Security]
    I --> J[Response Data Filtering]
    J --> K[Return Filtered Results]
    
    style C fill:#ff9800
    style D fill:#ff5722
    style F fill:#9c27b0
    style H fill:#4caf50
    style I fill:#2196f3
```