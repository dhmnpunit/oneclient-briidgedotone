# Messaging System Data Diagrams

## Database Schema Overview

This document provides comprehensive data diagrams for the messaging system, showing relationships between tables, data flow, and system architecture.

## Core Database Schema

### Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ message_participants : "participates in"
    users ||--o{ messages : "sends"
    users ||--o{ message_reads : "reads"
    
    conversations ||--o{ messages : "contains"
    conversations ||--o{ message_participants : "has"
    conversations }o--|| projects : "belongs to (optional)"
    
    messages ||--o{ message_reads : "tracks reads"
    messages ||--o{ attachments : "has"
    messages }o--|| messages : "replies to (optional)"
    
    attachments }o--|| convex_storage : "stored in"
    
    users {
        string id PK
        string clerkId
        string name
        string email
        string role
        string agencyId
        number createdAt
    }
    
    conversations {
        string id PK
        string type
        string[] participants
        string projectId FK "optional"
        string createdBy FK
        number createdAt
        number updatedAt
        string lastMessage
        number lastMessageAt
        boolean isArchived
    }
    
    messages {
        string id PK
        string conversationId FK
        string senderId FK
        string content
        number timestamp
        number editedAt "optional"
        string replyToId FK "optional"
        string[] attachmentIds
        boolean isDeleted
    }
    
    message_reads {
        string messageId FK
        string userId FK
        number readAt
    }
    
    attachments {
        string id PK
        string messageId FK
        string fileName
        string fileType
        number fileSize
        string storageId FK
        string uploadedBy FK
        number uploadedAt
    }
    
    projects {
        string id PK
        string title
        string clientId
        string[] assignedMembers
        string status
    }
```

## Conversation Types and Access Patterns

### Direct Conversations
```mermaid
graph TD
    A[User A] <--> B[Direct Conversation]
    B <--> C[User B]
    
    B --> D[Messages]
    D --> E[Message 1: User A]
    D --> F[Message 2: User B]
    D --> G[Message 3: User A]
    
    style B fill:#e1f5fe
    style D fill:#f3e5f5
```

### Project Group Conversations
```mermaid
graph TD
    P[Project: Website Redesign] --> PC[Project Conversation]
    
    PC <--> TM1[Team Member 1]
    PC <--> TM2[Team Member 2]
    PC <--> C[Client]
    PC <--> AO[Agency Owner]
    
    PC --> M[Messages]
    M --> M1[Project Update]
    M --> M2[File: Design.pdf]
    M --> M3[Question from Client]
    
    style PC fill:#e8f5e8
    style P fill:#fff3e0
```

## Role-Based Access Control

### Agency Owner Access Pattern
```mermaid
graph TD
    AO[Agency Owner] --> AC{Access Control}
    
    AC --> TC[Team Conversations]
    AC --> CC[Client Conversations]
    AC --> PC[Project Conversations]
    AC --> DC[Direct Conversations]
    
    TC --> TM1[Team Member 1]
    TC --> TM2[Team Member 2]
    
    CC --> C1[Client 1]
    CC --> C2[Client 2]
    
    PC --> P1[Project A Group]
    PC --> P2[Project B Group]
    
    style AO fill:#ffebee
    style AC fill:#e3f2fd
```

### Client Access Pattern
```mermaid
graph TD
    C[Client] --> CA{Access Control}
    
    CA --> AP[Assigned Projects Only]
    
    AP --> P1[Project 1 Group]
    AP --> P2[Project 2 Group]
    
    P1 --> TM1[Team Member A]
    P1 --> TM2[Team Member B]
    P1 --> AO1[Agency Owner]
    
    P2 --> TM3[Team Member C]
    P2 --> AO2[Agency Owner]
    
    CA --> DM[Direct Messages]
    DM --> ATM[Assigned Team Members Only]
    
    style C fill:#e8f5e8
    style CA fill:#fff3e0
```

### Team Member Access Pattern
```mermaid
graph TD
    TM[Team Member] --> TMA{Access Control}
    
    TMA --> OTM[Other Team Members]
    TMA --> AC[Assigned Clients]
    TMA --> APG[Assigned Project Groups]
    TMA --> AO[Agency Owner]
    
    AC --> C1[Client 1]
    AC --> C2[Client 2]
    
    APG --> PG1[Project Group 1]
    APG --> PG2[Project Group 2]
    
    style TM fill:#f3e5f5
    style TMA fill:#e1f5fe
```

## Message Flow Architecture

### Real-Time Message Delivery
```mermaid
sequenceDiagram
    participant S as Sender
    participant DB as Convex Database
    participant R1 as Receiver 1
    participant R2 as Receiver 2
    
    S->>DB: Send Message
    DB->>DB: Store Message
    DB->>DB: Update Conversation
    
    DB-->>R1: Real-time Update
    DB-->>R2: Real-time Update
    
    R1->>DB: Mark as Read
    DB-->>S: Read Receipt
    DB-->>R2: Read Status Update
```

### File Attachment Flow
```mermaid
sequenceDiagram
    participant U as User
    participant C as Client App
    participant CV as Convex
    participant S as Storage
    
    U->>C: Select File
    C->>CV: Upload File
    CV->>S: Store File
    S-->>CV: Return Storage ID
    CV->>CV: Create Attachment Record
    CV->>CV: Send Message with Attachment
    CV-->>C: Message Sent
    C-->>U: Show Message with File
```

## Data Queries and Indexing

### Key Database Indexes
```mermaid
graph TD
    CI[Conversation Indexes]
    MI[Message Indexes]
    RI[Read Status Indexes]
    AI[Attachment Indexes]
    
    CI --> CI1[by_participant]
    CI --> CI2[by_project_id]
    CI --> CI3[by_created_at]
    CI --> CI4[by_last_message_at]
    
    MI --> MI1[by_conversation_id]
    MI --> MI2[by_sender_id]
    MI --> MI3[by_timestamp]
    MI --> MI4[by_reply_to_id]
    
    RI --> RI1[by_message_id]
    RI --> RI2[by_user_id]
    RI --> RI3[by_read_at]
    
    AI --> AI1[by_message_id]
    AI --> AI2[by_uploaded_by]
    AI --> AI3[by_file_type]
    
    style CI fill:#e3f2fd
    style MI fill:#e8f5e8
    style RI fill:#fff3e0
    style AI fill:#f3e5f5
```

### Query Performance Patterns
```mermaid
graph TD
    UQ[User Queries] --> CL[Conversation List]
    UQ --> ML[Message List]
    UQ --> UC[Unread Count]
    UQ --> MS[Message Search]
    
    CL --> CL1[Get conversations where user in participants]
    CL --> CL2[Order by lastMessageAt desc]
    CL --> CL3[Include last message preview]
    
    ML --> ML1[Get messages by conversationId]
    ML --> ML2[Order by timestamp desc]
    ML --> ML3[Paginate results]
    ML --> ML4[Include read status]
    
    UC --> UC1[Count unread messages per conversation]
    UC --> UC2[Aggregate by conversation]
    
    MS --> MS1[Full-text search in message content]
    MS --> MS2[Filter by user access permissions]
    MS --> MS3[Include context messages]
    
    style UQ fill:#ffebee
    style CL fill:#e3f2fd
    style ML fill:#e8f5e8
    style UC fill:#fff3e0
    style MS fill:#f3e5f5
```

## Integration with Existing Systems

### User Management Integration
```mermaid
graph TD
    CM[Clerk Auth] --> UM[User Management]
    UM --> UR[User Roles]
    
    UR --> AO[Agency Owner]
    UR --> TM[Team Member]
    UR --> C[Client]
    UR --> F[Freelancer]
    
    UM --> PA[Project Assignments]
    PA --> PC[Project Conversations]
    
    UM --> MS[Messaging System]
    MS --> AC[Access Control]
    MS --> PS[Permission Checks]
    
    style CM fill:#e3f2fd
    style UM fill:#e8f5e8
    style MS fill:#fff3e0
```

### Project System Integration
```mermaid
graph TD
    PS[Project System] --> PGC[Project Group Creation]
    PS --> PAU[Project Assignment Updates]
    PS --> PSC[Project Status Changes]
    
    PGC --> AC[Auto-create Conversation]
    AC --> ATM[Add Team Members]
    AC --> ACC[Add Client]
    AC --> AAO[Add Agency Owner]
    
    PAU --> UPC[Update Participants]
    UPC --> ARM[Add/Remove Members]
    
    PSC --> PN[Project Notifications]
    PN --> GM[Group Message]
    
    style PS fill:#e3f2fd
    style PGC fill:#e8f5e8
    style PAU fill:#fff3e0
    style PSC fill:#f3e5f5
```

## Storage and Performance Considerations

### Message Storage Strategy
```mermaid
graph TD
    MS[Message Storage] --> HS[Hot Storage]
    MS --> CS[Cold Storage]
    MS --> AS[Archive Storage]
    
    HS --> RM[Recent Messages: 30 days]
    HS --> AM[Active Conversations]
    
    CS --> OM[Older Messages: 30-365 days]
    CS --> IC[Inactive Conversations]
    
    AS --> VM[Very Old Messages: 1+ years]
    AS --> DC[Deleted Conversations]
    
    RM --> FQ[Fast Queries]
    OM --> SQ[Slower Queries]
    VM --> BQ[Batch Queries]
    
    style HS fill:#4caf50
    style CS fill:#ff9800
    style AS fill:#9e9e9e
```

### Caching Strategy
```mermaid
graph TD
    UC[User Cache] --> CLC[Conversation List Cache]
    UC --> MCC[Message Content Cache]
    UC --> URC[Unread Count Cache]
    
    CLC --> CL1[Last 20 conversations]
    CLC --> CL2[Conversation metadata]
    
    MCC --> MC1[Last 50 messages per conversation]
    MCC --> MC2[Message attachments]
    
    URC --> UR1[Per-conversation unread counts]
    URC --> UR2[Total unread count]
    
    CT[Cache TTL]
    CT --> CT1[Conversation List: 5 minutes]
    CT --> CT2[Messages: 10 minutes]
    CT --> CT3[Unread Count: 1 minute]
    
    style UC fill:#e3f2fd
    style CT fill:#fff3e0
```

## Security and Privacy Model

### Access Control Matrix
```mermaid
graph TD
    ACM[Access Control Matrix]
    
    ACM --> AOR[Agency Owner Rights]
    ACM --> TMR[Team Member Rights]
    ACM --> CR[Client Rights]
    ACM --> FR[Freelancer Rights]
    
    AOR --> AOR1[Read: All conversations]
    AOR --> AOR2[Write: All conversations]
    AOR --> AOR3[Admin: Manage all]
    
    TMR --> TMR1[Read: Assigned projects + team]
    TMR --> TMR2[Write: Assigned projects + team]
    TMR --> TMR3[Admin: Own messages only]
    
    CR --> CR1[Read: Own projects only]
    CR --> CR2[Write: Own projects only]
    CR --> CR3[Admin: None]
    
    FR --> FR1[Read: Assigned projects]
    FR --> FR2[Write: Assigned projects]
    FR --> FR3[Admin: Own messages only]
    
    style ACM fill:#ffebee
    style AOR fill:#4caf50
    style TMR fill:#2196f3
    style CR fill:#ff9800
    style FR fill:#9c27b0
```

### Data Privacy Layers
```mermaid
graph TD
    DP[Data Privacy] --> EC[Encryption at Rest]
    DP --> ET[Encryption in Transit]
    DP --> AL[Access Logging]
    DP --> DR[Data Retention]
    
    EC --> SD[Sensitive Data Encryption]
    EC --> FA[File Attachment Encryption]
    
    ET --> TLS[TLS 1.3 for API calls]
    ET --> WSS[WSS for real-time updates]
    
    AL --> UAL[User Access Logs]
    AL --> MAL[Message Access Logs]
    AL --> AAL[Admin Action Logs]
    
    DR --> MP[Message Purging Policy]
    DR --> FP[File Purging Policy]
    DR --> LP[Log Purging Policy]
    
    style DP fill:#ffebee
    style EC fill:#4caf50
    style ET fill:#2196f3
    style AL fill:#ff9800
    style DR fill:#9c27b0
```