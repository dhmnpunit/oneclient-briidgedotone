# Messaging System Workflow Diagrams

## User Workflow Diagrams

This document outlines the complete user workflows for the messaging system across different roles and scenarios.

## Core Messaging Workflows

### 1. Sending a Message Workflow
```mermaid
flowchart TD
    A[User Opens Chat] --> B{Select Conversation}
    B -->|Existing| C[Open Conversation]
    B -->|New| D[Create New Conversation]
    
    D --> E{Conversation Type}
    E -->|Direct| F[Select User]
    E -->|Project Group| G[Select Project]
    
    F --> H[Create Direct Conversation]
    G --> I[Create Project Group]
    
    H --> C
    I --> C
    
    C --> J[Type Message]
    J --> K{Add Attachments?}
    K -->|Yes| L[Upload Files]
    K -->|No| M[Send Message]
    L --> M
    
    M --> N[Message Sent]
    N --> O[Real-time Delivery]
    O --> P[Recipients Notified]
    P --> Q[Update Conversation List]
    
    style A fill:#e3f2fd
    style N fill:#4caf50
    style O fill:#ff9800
```

### 2. Receiving and Reading Messages Workflow
```mermaid
flowchart TD
    A[Message Received] --> B[Real-time Notification]
    B --> C{User Online?}
    
    C -->|Yes| D[Show in-app Notification]
    C -->|No| E[Queue Push Notification]
    
    D --> F[Update Conversation Badge]
    E --> F
    
    F --> G[User Opens App]
    G --> H[See Unread Count]
    H --> I[Click Conversation]
    I --> J[Load Messages]
    J --> K[Mark as Read]
    K --> L[Send Read Receipt]
    L --> M[Update Sender's View]
    
    style A fill:#e3f2fd
    style B fill:#ff9800
    style K fill:#4caf50
    style L fill:#2196f3
```

### 3. File Sharing Workflow
```mermaid
flowchart TD
    A[User Clicks Attach] --> B[File Picker Opens]
    B --> C[Select File(s)]
    C --> D{File Validation}
    
    D -->|Valid| E[Upload to Storage]
    D -->|Invalid| F[Show Error Message]
    F --> B
    
    E --> G[Generate Storage ID]
    G --> H[Create Attachment Record]
    H --> I[Send Message with Attachment]
    I --> J[Recipients See File]
    J --> K{Download File?}
    
    K -->|Yes| L[Download from Storage]
    K -->|No| M[View File Preview]
    
    L --> N[File Downloaded]
    M --> O[Preview in Chat]
    
    style A fill:#e3f2fd
    style E fill:#ff9800
    style I fill:#4caf50
    style F fill:#f44336
```

## Role-Specific Workflows

### Agency Owner Message Management
```mermaid
flowchart TD
    A[Agency Owner Login] --> B[Access All Conversations]
    B --> C{View Type}
    
    C -->|Team| D[Team Conversations]
    C -->|Clients| E[Client Conversations]
    C -->|Projects| F[Project Groups]
    C -->|All| G[Combined View]
    
    D --> H[Team Member Chat]
    E --> I[Client Communication]
    F --> J[Project Collaboration]
    
    H --> K[Admin Actions Available]
    I --> K
    J --> K
    
    K --> L{Admin Action}
    L -->|Archive| M[Archive Conversation]
    L -->|Export| N[Export Chat History]
    L -->|Moderate| O[Moderate Content]
    
    M --> P[Update Status]
    N --> Q[Generate Export]
    O --> R[Take Moderation Action]
    
    style A fill:#ffebee
    style K fill:#ff9800
    style P fill:#4caf50
```

### Client Project Communication
```mermaid
flowchart TD
    A[Client Login] --> B[View Assigned Projects]
    B --> C{Select Communication}
    
    C -->|Project Team| D[Project Group Chat]
    C -->|Individual Team Member| E[Direct Message]
    
    D --> F[See All Project Participants]
    F --> G[Team Members + Agency Owner]
    G --> H[Project-Related Discussion]
    
    E --> I[One-on-One Communication]
    I --> J{Team Member Available?}
    J -->|Yes| K[Direct Chat]
    J -->|No| L[Leave Message]
    
    H --> M[Share Project Files]
    K --> M
    L --> M
    
    M --> N[Collaboration Complete]
    
    style A fill:#e8f5e8
    style D fill:#4caf50
    style E fill:#2196f3
    style M fill:#ff9800
```

### Team Member Workflow
```mermaid
flowchart TD
    A[Team Member Login] --> B[Check Assigned Projects]
    B --> C{Communication Needed}
    
    C -->|Client Update| D[Message Assigned Client]
    C -->|Team Collaboration| E[Team Member Chat]
    C -->|Project Discussion| F[Project Group]
    C -->|Escalation| G[Contact Agency Owner]
    
    D --> H{Update Type}
    H -->|Progress| I[Send Progress Update]
    H -->|Question| J[Ask for Clarification]
    H -->|Deliverable| K[Share Completed Work]
    
    E --> L[Team Coordination]
    F --> M[Project Planning]
    G --> N[Issue Resolution]
    
    I --> O[Client Responds]
    J --> O
    K --> O
    L --> P[Team Alignment]
    M --> Q[Project Progress]
    N --> R[Issue Resolved]
    
    style A fill:#f3e5f5
    style D fill:#4caf50
    style E fill:#2196f3
    style F fill:#ff9800
    style G fill:#9c27b0
```

## System Integration Workflows

### Project Creation Integration
```mermaid
flowchart TD
    A[New Project Created] --> B[Trigger Conversation Creation]
    B --> C[Identify Participants]
    C --> D[Get Project Team]
    D --> E[Get Project Client]
    E --> F[Get Agency Owner]
    
    F --> G[Create Project Group Conversation]
    G --> H[Add All Participants]
    H --> I[Set Conversation Metadata]
    I --> J[Send Welcome Message]
    J --> K[Notify All Participants]
    K --> L[Project Chat Ready]
    
    style A fill:#e3f2fd
    style G fill:#4caf50
    style J fill:#ff9800
    style L fill:#2196f3
```

### User Role Change Integration
```mermaid
flowchart TD
    A[User Role Updated] --> B[Analyze Current Access]
    B --> C{Role Change Type}
    
    C -->|Promotion| D[Grant Additional Access]
    C -->|Demotion| E[Revoke Access]
    C -->|Assignment Change| F[Update Project Access]
    
    D --> G[Add to New Conversations]
    E --> H[Remove from Conversations]
    F --> I[Update Project Groups]
    
    G --> J[Send Notification]
    H --> K[Archive User's View]
    I --> L[Refresh Participant Lists]
    
    J --> M[Access Updated]
    K --> M
    L --> M
    
    style A fill:#e3f2fd
    style D fill:#4caf50
    style E fill:#f44336
    style F fill:#ff9800
```

### Project Assignment Workflow
```mermaid
flowchart TD
    A[Team Member Assigned to Project] --> B[Check Project Group Exists]
    B --> C{Group Exists?}
    
    C -->|Yes| D[Add Member to Group]
    C -->|No| E[Create Project Group]
    E --> D
    
    D --> F[Update Participant List]
    F --> G[Send Welcome Message]
    G --> H[Notify Existing Members]
    H --> I[Member Added Successfully]
    
    style A fill:#e3f2fd
    style D fill:#4caf50
    style G fill:#ff9800
    style I fill:#2196f3
```

## Error Handling Workflows

### Message Delivery Failure
```mermaid
flowchart TD
    A[Send Message] --> B[Store in Database]
    B --> C{Storage Success?}
    
    C -->|Yes| D[Send to Recipients]
    C -->|No| E[Show Error to Sender]
    E --> F[Allow Retry]
    F --> A
    
    D --> G{Delivery Success?}
    G -->|Yes| H[Mark as Sent]
    G -->|No| I[Queue for Retry]
    
    H --> J[Update UI]
    I --> K[Retry Delivery]
    K --> L{Max Retries?}
    L -->|No| D
    L -->|Yes| M[Mark as Failed]
    M --> N[Notify Sender]
    
    style C fill:#ff9800
    style E fill:#f44336
    style G fill:#ff9800
    style M fill:#f44336
```

### File Upload Failure
```mermaid
flowchart TD
    A[Upload File] --> B{File Valid?}
    B -->|No| C[Show Validation Error]
    B -->|Yes| D[Start Upload]
    
    C --> E[Allow Re-selection]
    E --> A
    
    D --> F{Upload Success?}
    F -->|Yes| G[Create Attachment Record]
    F -->|No| H[Show Upload Error]
    
    H --> I[Retry Option]
    I --> J{User Retries?}
    J -->|Yes| D
    J -->|No| K[Cancel Upload]
    
    G --> L[Attach to Message]
    L --> M[Send Message]
    K --> N[Remove from UI]
    
    style B fill:#ff9800
    style C fill:#f44336
    style F fill:#ff9800
    style H fill:#f44336
```

### Connection Loss Recovery
```mermaid
flowchart TD
    A[Connection Lost] --> B[Show Offline Indicator]
    B --> C[Queue Outgoing Messages]
    C --> D[Attempt Reconnection]
    
    D --> E{Reconnected?}
    E -->|Yes| F[Sync Queued Messages]
    E -->|No| G[Exponential Backoff]
    G --> H[Wait and Retry]
    H --> D
    
    F --> I[Fetch Missed Messages]
    I --> J[Update Conversation Views]
    J --> K[Show Online Indicator]
    K --> L[Normal Operation]
    
    style A fill:#f44336
    style B fill:#ff9800
    style F fill:#4caf50
    style K fill:#4caf50
```

## Performance Optimization Workflows

### Message Pagination
```mermaid
flowchart TD
    A[Open Conversation] --> B[Load Recent Messages]
    B --> C[Show Last 50 Messages]
    C --> D[User Scrolls Up]
    D --> E{More Messages Available?}
    
    E -->|Yes| F[Load Previous Batch]
    E -->|No| G[Show "No More Messages"]
    
    F --> H[Prepend to Message List]
    H --> I[Update Scroll Position]
    I --> J[Continue Scrolling?]
    J -->|Yes| D
    J -->|No| K[Stop Loading]
    
    style A fill:#e3f2fd
    style F fill:#4caf50
    style G fill:#9e9e9e
```

### Search Optimization
```mermaid
flowchart TD
    A[User Types Search] --> B[Debounce Input]
    B --> C{Query Length > 2?}
    C -->|No| D[Clear Results]
    C -->|Yes| E[Search Database]
    
    E --> F[Filter by User Access]
    F --> G[Rank Results]
    G --> H[Return Top 20]
    H --> I[Display Results]
    
    I --> J[User Clicks Result]
    J --> K[Open Conversation]
    K --> L[Highlight Searched Term]
    
    style A fill:#e3f2fd
    style E fill:#ff9800
    style F fill:#4caf50
    style I fill:#2196f3
```

## Real-Time Update Workflows

### Live Message Updates
```mermaid
flowchart TD
    A[Message Sent] --> B[Database Updated]
    B --> C[Trigger Real-time Event]
    C --> D[Identify Recipients]
    D --> E[Send Push to Connected Clients]
    E --> F{Client Connected?}
    
    F -->|Yes| G[Update UI Immediately]
    F -->|No| H[Store for Later Sync]
    
    G --> I[Show New Message]
    I --> J[Update Conversation List]
    J --> K[Play Notification Sound]
    
    H --> L[Queue in Database]
    L --> M[Deliver on Reconnect]
    
    style A fill:#e3f2fd
    style C fill:#ff9800
    style G fill:#4caf50
    style H fill:#9e9e9e
```

### Typing Indicators
```mermaid
flowchart TD
    A[User Starts Typing] --> B[Send Typing Event]
    B --> C[Recipients See Indicator]
    C --> D{Still Typing?}
    
    D -->|Yes| E[Continue Indicator]
    D -->|No| F[Send Stop Typing Event]
    
    E --> G[Reset Timer]
    G --> H[Wait 3 Seconds]
    H --> D
    
    F --> I[Hide Indicator]
    I --> J[Clear Typing State]
    
    style A fill:#e3f2fd
    style C fill:#ff9800
    style F fill:#4caf50
```

## Security Validation Workflows

### Access Permission Check
```mermaid
flowchart TD
    A[User Requests Access] --> B[Get User Role]
    B --> C[Get Resource Type]
    C --> D{Permission Check}
    
    D -->|Conversation| E[Check Conversation Participants]
    D -->|Message| F[Check Message Conversation]
    D -->|File| G[Check File Message Access]
    
    E --> H{User in Participants?}
    F --> I{User Can Access Conversation?}
    G --> J{User Can Access Message?}
    
    H -->|Yes| K[Grant Access]
    H -->|No| L[Deny Access]
    I -->|Yes| K
    I -->|No| L
    J -->|Yes| K
    J -->|No| L
    
    K --> M[Proceed with Request]
    L --> N[Return 403 Error]
    
    style D fill:#ff9800
    style K fill:#4caf50
    style L fill:#f44336
```