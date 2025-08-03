# Messaging System Integration Architecture

## System Architecture Overview

This document outlines how the messaging system integrates with the existing OneClient platform architecture, including authentication, project management, user roles, and real-time capabilities.

## High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[React UI Components]
        RT[Real-time Hooks]
        ST[State Management]
    end
    
    subgraph "API Layer"
        CQ[Convex Queries]
        CM[Convex Mutations]
        CS[Convex Subscriptions]
    end
    
    subgraph "Authentication"
        CL[Clerk Auth]
        AT[Auth Tokens]
        RM[Role Management]
    end
    
    subgraph "Database Layer"
        CV[Convex Database]
        MSG[Messages Tables]
        USR[User Tables]
        PRJ[Project Tables]
    end
    
    subgraph "External Services"
        FS[File Storage]
        PN[Push Notifications]
        EM[Email Service]
    end
    
    UI --> RT
    RT --> CS
    UI --> CQ
    UI --> CM
    
    CQ --> CV
    CM --> CV
    CS --> CV
    
    CL --> AT
    AT --> RM
    RM --> CQ
    RM --> CM
    
    CV --> MSG
    CV --> USR
    CV --> PRJ
    
    CM --> FS
    CM --> PN
    CM --> EM
    
    style UI fill:#e3f2fd
    style CV fill:#4caf50
    style CL fill:#ff9800
```

## Integration Points

### 1. Authentication Integration (Clerk)

#### Current Authentication Flow
```mermaid
sequenceDiagram
    participant U as User
    participant C as Client App
    participant CL as Clerk
    participant CV as Convex
    participant MS as Messaging System
    
    U->>C: Login Request
    C->>CL: Authenticate
    CL-->>C: Auth Token
    C->>CV: API Call with Token
    CV->>CV: Validate Token
    CV->>CV: Get User from Database
    CV->>MS: Check Message Permissions
    MS-->>CV: Permission Result
    CV-->>C: API Response
```

#### Message Permission Integration
```typescript
// Integration with existing user roles
async function getUserMessagePermissions(ctx: any) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Not authenticated");
  
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", identity.subject))
    .first();
    
  if (!user) throw new ConvexError("User not found");
  
  return {
    userId: user._id,
    role: user.role,
    agencyId: user.agencyId,
    canAccessAllConversations: user.role === 'agency_owner',
    canCreateConversations: true,
    canModerateMessages: ['agency_owner', 'agency_member'].includes(user.role)
  };
}
```

### 2. Project Management Integration

#### Project-Based Conversations
```mermaid
graph TD
    PC[Project Created] --> CPC[Create Project Conversation]
    CPC --> ATP[Add Team Participants]
    ATP --> ACP[Add Client Participant]
    ACP --> AAP[Add Agency Owner]
    
    PU[Project Updated] --> UPC[Update Participants]
    UPC --> ATM[Add/Remove Team Members]
    ATM --> NP[Notify Participants]
    
    PD[Project Deleted] --> APC[Archive Project Conversation]
    APC --> NCP[Notify Current Participants]
    
    style PC fill:#e3f2fd
    style CPC fill:#4caf50
    style PU fill:#ff9800
    style PD fill:#f44336
```

#### Project Assignment Hooks
```typescript
// Integration with project assignment system
export const onProjectAssignmentChange = internalMutation({
  args: {
    projectId: v.id("projects"),
    newAssignees: v.array(v.string()),
    removedAssignees: v.array(v.string())
  },
  handler: async (ctx, args) => {
    // Find existing project conversation
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_project_id", q => q.eq("projectId", args.projectId))
      .first();
    
    if (conversation) {
      // Update participants
      const updatedParticipants = conversation.participants
        .filter(p => !args.removedAssignees.includes(p))
        .concat(args.newAssignees);
      
      await ctx.db.patch(conversation._id, {
        participants: updatedParticipants,
        updatedAt: Date.now()
      });
      
      // Send system message about changes
      await ctx.db.insert("messages", {
        conversationId: conversation._id,
        senderId: "system",
        content: `Project team updated. Added: ${args.newAssignees.join(', ')}. Removed: ${args.removedAssignees.join(', ')}.`,
        timestamp: Date.now(),
        isDeleted: false
      });
    }
  }
});
```

### 3. User Role-Based Access Control

#### Role Permission Matrix
```mermaid
graph TD
    subgraph "Agency Owner"
        AO[Full Access]
        AO --> AO1[All Conversations]
        AO --> AO2[Admin Functions]
        AO --> AO3[Export Data]
    end
    
    subgraph "Team Member"
        TM[Limited Access]
        TM --> TM1[Assigned Projects]
        TM --> TM2[Team Conversations]
        TM --> TM3[Assigned Clients]
    end
    
    subgraph "Client"
        CL[Project Access]
        CL --> CL1[Own Projects Only]
        CL --> CL2[Assigned Team]
        CL --> CL3[Project Groups]
    end
    
    subgraph "Freelancer"
        FR[Contract Access]
        FR --> FR1[Contracted Projects]
        FR --> FR2[Direct Contact]
        FR --> FR3[Limited History]
    end
    
    style AO fill:#4caf50
    style TM fill:#2196f3
    style CL fill:#ff9800
    style FR fill:#9c27b0
```

#### Access Control Implementation
```typescript
// Role-based conversation filtering
export const getConversationsForUser = query({
  args: {},
  handler: async (ctx) => {
    const permissions = await getUserMessagePermissions(ctx);
    
    let conversations;
    
    switch (permissions.role) {
      case 'agency_owner':
        // Access all conversations
        conversations = await ctx.db.query("conversations").collect();
        break;
        
      case 'agency_member':
      case 'team_member':
        // Access conversations where user is participant
        conversations = await ctx.db
          .query("conversations")
          .filter(q => q.field("participants").includes(permissions.userId))
          .collect();
        break;
        
      case 'client':
        // Access only project-related conversations
        const userProjects = await ctx.db
          .query("projects")
          .withIndex("by_client_id", q => q.eq("clientId", permissions.userId))
          .collect();
        
        const projectIds = userProjects.map(p => p._id);
        
        conversations = await ctx.db
          .query("conversations")
          .filter(q => 
            q.or(
              q.field("participants").includes(permissions.userId),
              q.and(
                q.field("type").eq("project_group"),
                q.field("projectId").in(projectIds)
              )
            )
          )
          .collect();
        break;
        
      default:
        conversations = [];
    }
    
    return conversations;
  }
});
```

### 4. Real-Time Integration

#### WebSocket Connection Management
```mermaid
sequenceDiagram
    participant C as Client
    participant CV as Convex
    participant RT as Real-time Engine
    participant DB as Database
    
    C->>CV: Subscribe to Conversations
    CV->>RT: Register Subscription
    RT->>DB: Watch for Changes
    
    Note over DB: Message Sent
    DB->>RT: Change Event
    RT->>CV: Trigger Update
    CV->>C: Real-time Update
    C->>C: Update UI
```

#### Real-Time Event Handling
```typescript
// Real-time message subscription
export const useMessageSubscription = () => {
  const conversations = useQuery(api.messages.getConversationsForUser);
  const activeConversationId = useQuery(api.messages.getActiveConversation);
  
  // Subscribe to new messages in active conversation
  const messages = useQuery(
    api.messages.getMessagesForConversation,
    activeConversationId ? { conversationId: activeConversationId } : "skip"
  );
  
  // Real-time typing indicators
  const typingUsers = useQuery(
    api.messages.getTypingUsers,
    activeConversationId ? { conversationId: activeConversationId } : "skip"
  );
  
  return { conversations, messages, typingUsers };
};
```

### 5. File Storage Integration

#### File Upload Architecture
```mermaid
graph TD
    UI[User Selects File] --> VF[Validate File]
    VF --> UF[Upload to Convex Storage]
    UF --> GS[Generate Storage ID]
    GS --> CA[Create Attachment Record]
    CA --> SM[Send Message with Attachment]
    SM --> RT[Real-time Delivery]
    
    subgraph "File Validation"
        VF --> FT[Check File Type]
        VF --> FS[Check File Size]
        VF --> FN[Check File Name]
    end
    
    subgraph "Storage Management"
        UF --> CS[Convex Storage]
        CS --> URL[Generate Access URL]
        URL --> EXP[Set Expiration]
    end
    
    style VF fill:#ff9800
    style UF fill:#4caf50
    style RT fill:#2196f3
```

#### File Access Control
```typescript
// Secure file access
export const getFileUrl = query({
  args: { attachmentId: v.id("attachments") },
  handler: async (ctx, args) => {
    const permissions = await getUserMessagePermissions(ctx);
    
    // Get attachment details
    const attachment = await ctx.db.get(args.attachmentId);
    if (!attachment) throw new ConvexError("Attachment not found");
    
    // Get associated message
    const message = await ctx.db.get(attachment.messageId);
    if (!message) throw new ConvexError("Message not found");
    
    // Check conversation access
    const hasAccess = await canAccessConversation(
      ctx, 
      message.conversationId, 
      permissions.userId
    );
    
    if (!hasAccess) {
      throw new ConvexError("Access denied");
    }
    
    // Generate secure URL
    return await ctx.storage.getUrl(attachment.storageId);
  }
});
```

### 6. Notification Integration

#### Multi-Channel Notification System
```mermaid
graph TD
    NE[New Message Event] --> ND[Notification Dispatcher]
    
    ND --> IAN[In-App Notification]
    ND --> PN[Push Notification]
    ND --> EN[Email Notification]
    
    IAN --> UP[Update UI Badges]
    IAN --> SN[Show Notification]
    
    PN --> COS[Check Online Status]
    COS -->|Offline| SPN[Send Push]
    COS -->|Online| SKP[Skip Push]
    
    EN --> CES[Check Email Settings]
    CES -->|Enabled| SE[Send Email]
    CES -->|Disabled| SKE[Skip Email]
    
    style ND fill:#e3f2fd
    style IAN fill:#4caf50
    style PN fill:#ff9800
    style EN fill:#2196f3
```

#### Notification Preferences
```typescript
// User notification preferences
export const updateNotificationPreferences = mutation({
  args: {
    inApp: v.boolean(),
    push: v.boolean(),
    email: v.boolean(),
    emailDigest: v.boolean()
  },
  handler: async (ctx, args) => {
    const permissions = await getUserMessagePermissions(ctx);
    
    await ctx.db.patch(permissions.userId, {
      notificationPreferences: {
        inApp: args.inApp,
        push: args.push,
        email: args.email,
        emailDigest: args.emailDigest,
        updatedAt: Date.now()
      }
    });
  }
});
```

### 7. Search Integration

#### Full-Text Search Architecture
```mermaid
graph TD
    SQ[Search Query] --> SI[Search Index]
    SI --> FT[Full-Text Search]
    FT --> FR[Filter Results]
    FR --> PR[Permission Check]
    PR --> RR[Rank Results]
    RR --> RF[Return Filtered]
    
    subgraph "Search Optimization"
        FT --> MC[Message Content]
        FT --> AN[Attachment Names]
        FT --> CN[Contact Names]
    end
    
    subgraph "Permission Filtering"
        PR --> CR[Check Role]
        PR --> CA[Check Access]
        PR --> CP[Check Projects]
    end
    
    style SQ fill:#e3f2fd
    style FT fill:#4caf50
    style PR fill:#ff9800
```

#### Search Implementation
```typescript
// Message search with permissions
export const searchMessages = query({
  args: { 
    query: v.string(),
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const permissions = await getUserMessagePermissions(ctx);
    const limit = args.limit || 20;
    
    // Get accessible conversations
    const conversations = await getConversationsForUser(ctx, {});
    const conversationIds = conversations.map(c => c._id);
    
    // Search messages in accessible conversations
    const messages = await ctx.db
      .query("messages")
      .withSearchIndex("search_content", q => 
        q.search("content", args.query)
      )
      .filter(q => 
        q.and(
          q.field("conversationId").in(conversationIds),
          q.eq(q.field("isDeleted"), false)
        )
      )
      .take(limit);
    
    // Include conversation context
    const results = await Promise.all(
      messages.map(async (message) => {
        const conversation = await ctx.db.get(message.conversationId);
        const sender = await ctx.db.get(message.senderId);
        
        return {
          message,
          conversation,
          sender: sender ? { name: sender.name, avatar: sender.avatar } : null
        };
      })
    );
    
    return results;
  }
});
```

### 8. Analytics Integration

#### Message Analytics Architecture
```mermaid
graph TD
    ME[Message Events] --> EA[Event Aggregator]
    EA --> MA[Message Analytics]
    EA --> UA[Usage Analytics]
    EA --> PA[Performance Analytics]
    
    MA --> MC[Message Count]
    MA --> RT[Response Time]
    MA --> AT[Active Threads]
    
    UA --> DU[Daily Users]
    UA --> MU[Monthly Users]
    UA --> FU[Feature Usage]
    
    PA --> LT[Load Times]
    PA --> ET[Error Tracking]
    PA --> UP[Uptime]
    
    style EA fill:#e3f2fd
    style MA fill:#4caf50
    style UA fill:#ff9800
    style PA fill:#2196f3
```

#### Analytics Event Tracking
```typescript
// Analytics integration
export const trackMessageEvent = internalMutation({
  args: {
    event: v.string(),
    userId: v.string(),
    conversationId: v.optional(v.id("conversations")),
    metadata: v.optional(v.object({}))
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("analytics_events", {
      event: args.event,
      userId: args.userId,
      conversationId: args.conversationId,
      metadata: args.metadata,
      timestamp: Date.now()
    });
    
    // Send to external analytics if configured
    if (process.env.ANALYTICS_ENDPOINT) {
      await fetch(process.env.ANALYTICS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: args.event,
          properties: {
            userId: args.userId,
            conversationId: args.conversationId,
            timestamp: Date.now(),
            ...args.metadata
          }
        })
      });
    }
  }
});
```

## Performance Considerations

### Database Optimization
- **Indexing Strategy**: Optimize for common query patterns
- **Pagination**: Implement efficient message pagination
- **Caching**: Cache frequently accessed conversations
- **Connection Pooling**: Manage database connections efficiently

### Real-Time Optimization
- **Connection Management**: Efficient WebSocket handling
- **Event Batching**: Batch multiple updates
- **Selective Updates**: Only update relevant UI components
- **Offline Support**: Queue messages when offline

### Security Measures
- **Input Validation**: Sanitize all user inputs
- **Access Control**: Verify permissions on every request
- **Rate Limiting**: Prevent message spam
- **Audit Logging**: Track all message operations

This integration architecture ensures the messaging system works seamlessly with the existing OneClient platform while maintaining security, performance, and scalability.