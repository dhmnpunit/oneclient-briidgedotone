# OneClient Authentication Flow Diagrams

## User Registration Flow

```mermaid
flowchart TD
    A[User visits /signup] --> B{Select Account Type}
    B -->|Freelancer| C[Self Registration]
    B -->|Agency Owner| D[Self Registration]
    B -->|Agency Member| E[Invitation Only - Disabled]
    B -->|Client| F[Invitation Only - Disabled]
    
    C --> G[Fill Registration Form]
    D --> G
    G --> H[Create Account in Database]
    H --> I[Send Verification Email]
    I --> J[Email Verified]
    J --> K{Redirect Based on Role}
    
    K -->|Freelancer| L[/freelancer/dashboard]
    K -->|Agency Owner| M[/agency-owner/dashboard]
    
    E --> N[Show Invitation Required Message]
    F --> N
```

## Login & Authentication Flow

```mermaid
flowchart TD
    A[User visits /login] --> B[Enter Credentials]
    B --> C[Validate Credentials]
    C -->|Invalid| D[Show Error Message]
    C -->|Valid| E[Create Session/Token]
    
    E --> F{Check User Role}
    F -->|agency-owner| G[Redirect to /agency-owner/dashboard]
    F -->|agency-member| H[Redirect to /agency-member/dashboard]  
    F -->|freelancer| I[Redirect to /freelancer/dashboard]
    F -->|client| J[Redirect to /client/dashboard]
    
    D --> B
```

## Invitation System Flow

```mermaid
flowchart TD
    A[Agency Owner/Freelancer] --> B[Send Invitation]
    B --> C[Generate Invitation Token]
    C --> D[Send Email with Link]
    D --> E[Recipient Clicks Link]
    E --> F[Validate Token]
    
    F -->|Invalid/Expired| G[Show Error Page]
    F -->|Valid| H[Pre-fill Registration Form]
    H --> I[Complete Registration]
    I --> J[Auto-assign Role & Relationships]
    
    J -->|Agency Member| K[Link to Agency Only]
    J -->|Client| L[Link to Agency/Freelancer]
    
    K --> M[Redirect to Dashboard]
    L --> M
    
    Note: Agency Owner assigns clients to members later
```

## Route Protection Flow

```mermaid
flowchart TD
    A[User Requests Protected Route] --> B{Is Authenticated?}
    B -->|No| C[Redirect to /login]
    B -->|Yes| D{Role Matches Route?}
    
    D -->|No| E[403 Forbidden Error]
    D -->|Yes| F{Has Resource Permission?}
    
    F -->|No| G[404 Not Found]
    F -->|Yes| H[Allow Access]
    
    C --> I[After Login Success]
    I --> J[Redirect to Original Route]
```

## User Hierarchy & Permissions

```mermaid
graph TD
    A[Agency Owner] --> B[Agency Member 1]
    A --> C[Agency Member 2]
    A --> D[Agency Member N]
    
    A --> E[Client A - Managed by Owner]
    A --> F[Client B - Managed by Owner]
    A --> G[Client C - Managed by Owner]
    A --> H[Client D - Managed by Owner]
    
    A -.->|Assigns| B
    A -.->|Assigns| C
    B -.->|Works on| E
    B -.->|Works on| F
    C -.->|Works on| G
    C -.->|Works on| H
    
    I[Freelancer] --> J[Client X - Managed by Freelancer]
    I --> K[Client Y - Managed by Freelancer]
    I --> L[Client Z - Managed by Freelancer]
    
    A -.->|Full Management| M[All Agency Data]
    B -.->|Work Access Only| N[Assigned Client Projects]
    C -.->|Work Access Only| O[Assigned Client Projects]
    I -.->|Full Management| P[Own Clients & Projects]
    
    E -.->|View Only| Q[Own Projects Only]
    J -.->|View Only| R[Own Projects Only]
```

## Data Access Control Matrix

```mermaid
graph LR
    A[User Role] --> B{Data Access Level}
    
    B -->|Agency Owner| C[All Agency Data<br/>- All members<br/>- All clients<br/>- All projects<br/>- All invoices]
    
    B -->|Agency Member| D[Assigned Work Only<br/>- Own profile<br/>- Assigned client projects<br/>- Work-related tasks<br/>- Project invoices (view only)]
    
    B -->|Freelancer| E[Own Data Only<br/>- Own profile<br/>- Own clients<br/>- Own projects<br/>- Own invoices]
    
    B -->|Client| F[Limited View<br/>- Own profile<br/>- Own projects<br/>- Own invoices<br/>- Messages to/from assigned member]
```

## Session Management Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant M as Middleware
    participant S as Server
    participant DB as Database
    
    U->>C: Login Request
    C->>S: Validate Credentials
    S->>DB: Check User Data
    DB-->>S: User Data
    S-->>C: Create Session Token
    C-->>U: Set Session Cookie
    
    Note over U,C: Subsequent Requests
    
    U->>C: Access Protected Route
    C->>M: Check Session
    M->>S: Validate Token
    S-->>M: Token Valid + User Data
    M->>M: Check Route Permissions
    M-->>C: Allow/Deny Access
    C-->>U: Route Content/Error
```

## Database Permission Queries

```mermaid
flowchart TD
    A[Database Query Request] --> B{User Role Check}
    
    B -->|Agency Owner| C[Query All Agency Data<br/>WHERE agencyId = user.agencyId]
    
    B -->|Agency Member| D[Query Assigned Data<br/>WHERE assignedToId = user.id<br/>OR agencyId = user.agencyId<br/>AND userRole >= member]
    
    B -->|Freelancer| E[Query Own Data<br/>WHERE userId = user.id<br/>OR assignedToId = user.id]
    
    B -->|Client| F[Query Own Data<br/>WHERE clientId = user.id<br/>AND status = 'active']
    
    C --> G[Return Filtered Results]
    D --> G
    E --> G
    F --> G
```