# Settings Integration Data Flow Diagrams

## 🏗️ System Architecture Overview

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[Settings UI Components]
        RH[React Hooks]
        CS[Component State]
    end
    
    subgraph "Authentication Layer"
        CL[Clerk SDK]
        CA[Clerk API]
        CU[Clerk User Object]
    end
    
    subgraph "Data Layer"
        CV[Convex Database]
        CF[Convex Functions]
        CQ[Convex Queries]
        CM[Convex Mutations]
    end
    
    subgraph "External Services"
        CE[Clerk Cloud]
        S3[File Storage]
    end
    
    UI --> RH
    RH --> CS
    RH --> CL
    RH --> CQ
    CS --> CM
    
    CL --> CA
    CA --> CE
    
    CQ --> CV
    CM --> CV
    
    CL --> CU
    CU --> UI
```

## 📊 Data Schema Relationships

```mermaid
erDiagram
    CLERK_USER ||--|| CONVEX_USER : "links to"
    CONVEX_USER ||--o{ NOTIFICATION_SETTINGS : "has"
    CONVEX_USER ||--o{ UI_PREFERENCES : "has"
    CONVEX_USER ||--o{ AGENCIES : "belongs to"
    
    CLERK_USER {
        string id PK
        string email
        string fullName
        string imageUrl
        boolean emailVerified
        boolean twoFactorEnabled
        datetime createdAt
        datetime updatedAt
    }
    
    CONVEX_USER {
        string _id PK
        string clerkId FK
        string email
        string name
        string avatar
        string businessRole
        string company
        string jobTitle
        string bio
        string location
        string phone
        object notificationSettings
        object uiPreferences
        datetime createdAt
        datetime updatedAt
    }
    
    NOTIFICATION_SETTINGS {
        boolean emailNotifications
        boolean projectUpdates
        boolean teamMessages
        boolean clientMessages
        boolean invoiceNotifications
        boolean taskUpdates
        boolean marketingEmails
    }
    
    UI_PREFERENCES {
        string theme
        string language
        string timezone
        string dateFormat
        string currency
    }
```

## 🔄 Profile Update Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Settings UI
    participant RH as React Hook
    participant CM as Convex Mutation
    participant DB as Convex DB
    participant T as Toast
    
    U->>UI: Edit Profile Fields
    UI->>UI: Local State Update
    U->>UI: Click Save
    UI->>RH: Call updateProfile()
    RH->>RH: Validate Input
    
    alt Validation Success
        RH->>CM: Execute Mutation
        RH->>UI: Optimistic Update
        CM->>DB: Update Database
        DB-->>CM: Success Response
        CM-->>RH: Confirmation
        RH-->>T: Show Success Toast
    else Validation Failure
        RH-->>UI: Show Error
        RH-->>T: Show Error Toast
    end
```

## 🔐 Security Operations Flow

```mermaid
flowchart LR
    subgraph "Password Change"
        PC[Password Form] --> PV[Validate]
        PV --> CR1[Clerk Redirect]
        CR1 --> CP[Clerk Portal]
        CP --> CE1[Change Complete]
    end
    
    subgraph "2FA Setup"
        TF[2FA Toggle] --> CS[Check Status]
        CS --> CR2[Clerk Redirect]
        CR2 --> TS[2FA Setup Page]
        TS --> QR[QR Code]
        QR --> VA[Verify App]
        VA --> CE2[2FA Enabled]
    end
    
    subgraph "Session Management"
        SL[Session List] --> SD[Session Data]
        SD --> RA[Revoke Action]
        RA --> API[Clerk API Call]
        API --> SR[Session Revoked]
        SR --> UL[Update List]
    end
```

## 🎨 Component Data Integration

```mermaid
graph TB
    subgraph "Data Sources"
        CLD[Clerk Data]
        CVD[Convex Data]
    end
    
    subgraph "useSettings Hook"
        USH[useSettings]
        UC[useClerk]
        UQ[useQuery]
        UM[useMutation]
    end
    
    subgraph "Settings Components"
        PC[ProfileCard]
        NC[NotificationCard]
        SC[SecurityCard]
        BC[BillingCard]
    end
    
    subgraph "Data Fields"
        subgraph "Read-Only Clerk"
            RO1[Email]
            RO2[Name]
            RO3[Avatar URL]
            RO4[2FA Status]
        end
        
        subgraph "Editable Convex"
            ED1[Company]
            ED2[Job Title]
            ED3[Bio]
            ED4[Location]
            ED5[Phone]
            ED6[Preferences]
        end
    end
    
    CLD --> UC
    CVD --> UQ
    UC --> USH
    UQ --> USH
    UM --> USH
    
    USH --> PC
    USH --> NC
    USH --> SC
    USH --> BC
    
    RO1 --> PC
    RO2 --> PC
    RO3 --> PC
    RO4 --> SC
    
    ED1 --> PC
    ED2 --> PC
    ED3 --> PC
    ED4 --> PC
    ED5 --> PC
    ED6 --> NC
```

## 📡 Real-time Synchronization

```mermaid
sequenceDiagram
    participant C as Clerk
    participant W as Webhook
    participant CV as Convex
    participant UI as UI Component
    
    Note over C,UI: User Updates Profile in Clerk
    
    C->>W: User Update Event
    W->>CV: Sync User Data
    CV->>CV: Update Database
    CV-->>UI: Real-time Update
    UI->>UI: Re-render Component
    
    Note over C,UI: User Updates in Settings UI
    
    UI->>CV: Direct Update
    CV->>CV: Update Database
    CV-->>UI: Optimistic Update
    
    Note over C,UI: Periodic Sync
    
    loop Every Login
        C->>CV: Sync Latest Data
        CV->>CV: Merge Changes
    end
```

## 🔀 Notification Settings Flow

```mermaid
stateDiagram-v2
    [*] --> Loading: Component Mount
    Loading --> Fetching: Load Settings
    Fetching --> Display: Settings Loaded
    Display --> Editing: Toggle Switch
    Editing --> Saving: Auto-save
    Saving --> Updating: Convex Mutation
    Updating --> Display: Success
    Updating --> Error: Failure
    Error --> Display: Retry
    Display --> [*]: Component Unmount
```

## 🎯 Avatar Upload Flow

```mermaid
flowchart TD
    Start([User Selects Image]) --> Valid{Valid Image?}
    Valid -->|No| Error1[Show Error]
    Valid -->|Yes| Preview[Show Preview]
    Preview --> Upload[Upload to Clerk]
    Upload --> Process[Clerk Processes]
    Process --> Store[Store URL]
    Store --> Update1[Update Clerk User]
    Store --> Update2[Update Convex User]
    Update1 --> Refresh[Refresh UI]
    Update2 --> Refresh
    Refresh --> Complete([Avatar Updated])
    Error1 --> Start
```

## 📊 Settings Page State Management

```mermaid
graph TB
    subgraph "Page State"
        AT[Active Tab]
        LS[Loading States]
        ES[Error States]
        VS[Validation States]
    end
    
    subgraph "Form States"
        PF[Profile Form]
        NF[Notification Form]
        SF[Security Form]
        BF[Billing Form]
    end
    
    subgraph "Data States"
        CD[Clerk Data]
        CVD[Convex Data]
        LD[Local Data]
        TD[Temp Data]
    end
    
    AT --> PF
    AT --> NF
    AT --> SF
    AT --> BF
    
    CD --> PF
    CD --> SF
    CVD --> PF
    CVD --> NF
    
    PF --> LD
    NF --> LD
    SF --> TD
    BF --> TD
    
    LS --> PF
    LS --> NF
    ES --> VS
    VS --> PF
```

## 🔒 Role-Based Access Control

```mermaid
graph LR
    subgraph "User Roles"
        AO[Agency Owner]
        AM[Agency Member]
        FR[Freelancer]
        CL[Client]
    end
    
    subgraph "Settings Access"
        PS[Profile Settings]
        NS[Notification Settings]
        SS[Security Settings]
        BS[Billing Settings]
        TS[Team Settings]
    end
    
    AO --> PS
    AO --> NS
    AO --> SS
    AO --> BS
    AO --> TS
    
    AM --> PS
    AM --> NS
    AM --> SS
    
    FR --> PS
    FR --> NS
    FR --> SS
    FR --> BS
    
    CL --> PS
    CL --> NS
    CL --> SS
    
    style BS fill:#f9f,stroke:#333,stroke-width:2px
    style TS fill:#f9f,stroke:#333,stroke-width:2px
```

## 🚀 Deployment Architecture

```mermaid
graph TB
    subgraph "Development"
        DEV[Local Environment]
        DEVC[Convex Dev]
        DEVK[Clerk Dev]
    end
    
    subgraph "Staging"
        STG[Staging App]
        STGC[Convex Staging]
        STGK[Clerk Staging]
    end
    
    subgraph "Production"
        PRD[Production App]
        PRDC[Convex Prod]
        PRDK[Clerk Prod]
    end
    
    DEV --> DEVC
    DEV --> DEVK
    
    STG --> STGC
    STG --> STGK
    
    PRD --> PRDC
    PRD --> PRDK
    
    DEVC -.->|Deploy| STGC
    STGC -.->|Deploy| PRDC
    
    DEVK -.->|Config| STGK
    STGK -.->|Config| PRDK
```

## 📈 Performance Optimization Strategy

```mermaid
graph TD
    subgraph "Optimization Techniques"
        OC[Optimistic Updates]
        LC[Lazy Loading]
        DC[Data Caching]
        DB[Debouncing]
        MM[Memoization]
    end
    
    subgraph "Applied To"
        PU[Profile Updates]
        NS[Notification Saves]
        AV[Avatar Uploads]
        SL[Session Lists]
    end
    
    OC --> PU
    OC --> NS
    
    LC --> AV
    LC --> SL
    
    DC --> PU
    DC --> SL
    
    DB --> NS
    DB --> PU
    
    MM --> SL
```

---

## 📝 Key Integration Points

### 1. **Clerk ↔ Convex Synchronization**
- Webhook-based updates for real-time sync
- Login-time data reconciliation
- Conflict resolution strategy (Clerk as source of truth for auth data)

### 2. **Frontend State Management**
- React hooks for centralized settings logic
- Optimistic updates for better UX
- Error boundaries for graceful failures

### 3. **Security Considerations**
- All password operations through Clerk
- 2FA management via Clerk portal
- Session management with proper revocation

### 4. **Performance Optimizations**
- Debounced saves for notification toggles
- Cached user data with TTL
- Lazy loaded heavy components

### 5. **Data Consistency**
- Transaction-like updates for related fields
- Validation at both frontend and backend
- Audit logging for security operations

---

This comprehensive data flow diagram illustrates how the settings integration works across all layers of the application, ensuring a secure, performant, and user-friendly experience.