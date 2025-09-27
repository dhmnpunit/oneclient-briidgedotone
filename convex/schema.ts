import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(), // Reference to Clerk user ID
    email: v.string(),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.optional(v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"), 
      v.literal("freelancer"),
      v.literal("client")
    )),
    agencyId: v.optional(v.string()), // Reference to Clerk organization ID (keeping temporarily)
    customAgencyId: v.optional(v.string()), // Reference to custom agency ID
    invitedByUserId: v.optional(v.string()), // Who invited this client
    invitedByAgencyId: v.optional(v.string()), // Which agency invited them
    
    // Profile fields
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    bio: v.optional(v.string()),
    location: v.optional(v.string()),
    phone: v.optional(v.string()),
    
    // Notification preferences
    notificationSettings: v.optional(v.object({
      emailNotifications: v.boolean(),
      projectUpdates: v.boolean(),
      teamMessages: v.boolean(),
      clientMessages: v.boolean(),
      invoiceNotifications: v.boolean(),
      taskUpdates: v.boolean(),
      marketingEmails: v.boolean(),
    })),
    
    // UI preferences
    uiPreferences: v.optional(v.object({
      theme: v.union(v.literal("light"), v.literal("dark"), v.literal("system")),
      language: v.string(),
      timezone: v.string(),
      dateFormat: v.string(),
      currency: v.string(),
    })),
    
    // Dodo subscription references (new)
    dodoCustomerId: v.optional(v.string()),
    dodoSubscriptionId: v.optional(v.id("dodoSubscriptions")),
    
    // Shared subscription fields
    planType: v.optional(v.union(v.literal("freelancer"), v.literal("team_small"), v.literal("team_large"))),
    subscriptionStatus: v.optional(v.string()),
    
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_email", ["email"])
    .index("by_agency", ["agencyId"])
    .index("by_custom_agency", ["customAgencyId"])
    .index("by_dodo_customer", ["dodoCustomerId"])
    .index("by_dodo_subscription", ["dodoSubscriptionId"]),
    
  agencies: defineTable({
    id: v.optional(v.string()), // Custom agency ID (will replace clerkOrgId)
    clerkOrgId: v.optional(v.string()), // Reference to Clerk organization ID (keeping temporarily)
    name: v.string(),
    ownerId: v.string(), // Clerk user ID of owner
    settings: v.optional(v.object({})),
    createdAt: v.number(),
  })
    .index("by_custom_id", ["id"])
    .index("by_clerk_org_id", ["clerkOrgId"]),

  agencyMemberships: defineTable({
    agencyId: v.string(), // Custom agency ID
    userId: v.string(), // Clerk user ID
    role: v.union(v.literal("owner"), v.literal("member")),
    invitedAt: v.optional(v.number()), // When invitation was sent
    joinedAt: v.number(), // When user joined/accepted
    invitedBy: v.optional(v.string()), // Who invited them (for members)
  })
    .index("by_agency", ["agencyId"])
    .index("by_user", ["userId"])
    .index("by_agency_user", ["agencyId", "userId"]),

  agencyInvitations: defineTable({
    agencyId: v.string(), // Custom agency ID
    email: v.string(), // Invitee email
    name: v.optional(v.string()), // Invitee name
    inviterUserId: v.string(), // Who sent invitation (agency owner)
    token: v.string(), // Secure invitation token
    role: v.literal("member"), // Always member (owners created via subscription)
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"), 
      v.literal("expired"),
      v.literal("cancelled")
    ),
    personalMessage: v.optional(v.string()),
    expiresAt: v.number(), // 7 days from creation
    createdAt: v.number(),
    acceptedAt: v.optional(v.number()),
  })
    .index("by_agency", ["agencyId"])
    .index("by_email", ["email"])
    .index("by_token", ["token"])
    .index("by_inviter", ["inviterUserId"])
    .index("by_status", ["status"]),
  
  clients: defineTable({
    clerkId: v.optional(v.string()), // Client's Clerk user ID (empty until invitation accepted)
    email: v.optional(v.string()), // Email for pending clients
    name: v.optional(v.string()), // Client name from invitation
    phone: v.optional(v.string()), // Client phone from invitation
    assignedToId: v.string(), // Agency or Freelancer Clerk user ID
    assignedMemberId: v.optional(v.string()), // Specific agency member
    status: v.union(v.literal("active"), v.literal("inactive"), v.literal("lead"), v.literal("pending")),
    invitationToken: v.optional(v.string()), // Link to invitation token
    assignedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_assigned_to", ["assignedToId"])
    .index("by_assigned_member", ["assignedMemberId"])
    .index("by_email", ["email"])
    .index("by_invitation_token", ["invitationToken"]),

  clientInvitations: defineTable({
    name: v.optional(v.string()),
    email: v.string(),
    phone: v.optional(v.string()),
    inviterUserId: v.string(), // Agency owner/freelancer Clerk ID
    inviterAgencyId: v.optional(v.string()), // Agency Clerk org ID (if agency)
    token: v.string(), // Unique invitation token
    personalMessage: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"), 
      v.literal("expired"),
      v.literal("cancelled")
    ),
    expiresAt: v.number(),
    createdAt: v.number(),
    acceptedAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"])
    .index("by_inviter", ["inviterUserId"])
    .index("by_agency", ["inviterAgencyId"])
    .index("by_status", ["status"]),

  projects: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    
    // Client & Agency Relations
    clientId: v.string(), // Reference to users table (client)
    agencyId: v.optional(v.string()), // Reference to agencies table
    ownerId: v.string(), // Project owner (agency_owner or freelancer)
    
    // Project Details
    status: v.union(
      v.literal("planned"),
      v.literal("in_progress"), 
      v.literal("on_hold"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
    priority: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("urgent")
    )),
    
    // Timeline
    startDate: v.optional(v.number()),
    dueDate: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    
    // Progress & Budget
    progress: v.number(), // 0-100
    budget: v.optional(v.number()),
    
    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_client", ["clientId"])
    .index("by_agency", ["agencyId"])
    .index("by_owner", ["ownerId"])
    .index("by_status", ["status"])
    .index("by_due_date", ["dueDate"]),

  projectAssignments: defineTable({
    projectId: v.id("projects"),
    userId: v.string(), // Agency member assigned to project
    role: v.optional(v.string()), // "lead", "developer", "designer", etc.
    assignedAt: v.number(),
    assignedBy: v.string(), // Who assigned them
  })
    .index("by_project", ["projectId"])
    .index("by_user", ["userId"])
    .index("by_assignee", ["projectId", "userId"]),

  tasks: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    description: v.optional(v.string()),
    
    // Assignment
    assignedTo: v.optional(v.string()), // User ID
    assignedBy: v.optional(v.string()), // Who assigned it
    
    // Status & Priority
    status: v.union(
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("blocked"),
      v.literal("review")
    ),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"), 
      v.literal("high")
    ),
    
    // Timeline
    dueDate: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    estimatedHours: v.optional(v.number()),
    actualHours: v.optional(v.number()),
    
    // Order for display
    order: v.number(),
    
    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_assigned_to", ["assignedTo"])
    .index("by_status", ["status"])
    .index("by_project_status", ["projectId", "status"]),

  taskSubtasks: defineTable({
    taskId: v.id("tasks"),
    title: v.string(),
    completed: v.boolean(),
    order: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_task", ["taskId"])
    .index("by_task_order", ["taskId", "order"]),

  taskComments: defineTable({
    taskId: v.id("tasks"),
    userId: v.string(), // Clerk user ID of commenter
    content: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_task", ["taskId"])
    .index("by_task_created", ["taskId", "createdAt"])
    .index("by_user", ["userId"]),

  projectDocuments: defineTable({
    projectId: v.id("projects"),
    name: v.string(),
    fileUrl: v.string(), // Convex file storage URL
    fileSize: v.number(),
    fileType: v.string(), // "pdf", "image", "document", etc.
    uploadedBy: v.string(), // User ID
    uploadedAt: v.number(),
    
    // Visibility
    visibleToClient: v.boolean(), // Whether client can see this
    tags: v.optional(v.array(v.string())), // "contract", "wireframe", etc.
  })
    .index("by_project", ["projectId"])
    .index("by_uploaded_by", ["uploadedBy"])
    .index("by_client_visible", ["projectId", "visibleToClient"]),

  projectComments: defineTable({
    projectId: v.id("projects"),
    taskId: v.optional(v.id("tasks")), // Optional: comment on specific task
    authorId: v.string(), // User ID
    content: v.string(),
    
    // Thread support
    parentCommentId: v.optional(v.id("projectComments")),
    
    // Mentions and notifications
    mentions: v.optional(v.array(v.string())), // User IDs mentioned
    
    // Timestamps
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_project", ["projectId"])
    .index("by_task", ["taskId"])
    .index("by_author", ["authorId"])
    .index("by_parent", ["parentCommentId"]),

  // Invoice Management Tables
  invoices: defineTable({
    number: v.string(), // Auto-generated: INV-YYYY-NNNN
    clientId: v.string(), // Reference to users table (client)
    projectId: v.optional(v.id("projects")), // Optional project link
    createdBy: v.string(), // Creator user ID (freelancer, agency_owner, agency_member)
    agencyId: v.optional(v.string()), // For agency invoices
    
    // Invoice status and dates
    status: v.union(
      v.literal("draft"),
      v.literal("sent"), 
      v.literal("paid"),
      v.literal("overdue"),
      v.literal("canceled")
    ),
    issueDate: v.number(), // Timestamp
    dueDate: v.number(), // Timestamp
    paidDate: v.optional(v.number()), // When payment was received
    
    // Financial details
    subtotal: v.number(),
    taxRate: v.optional(v.number()), // Percentage (e.g., 10 for 10%)
    taxAmount: v.optional(v.number()),
    discount: v.optional(v.number()),
    total: v.number(),
    currency: v.string(), // ISO currency code (USD, EUR, etc.)
    
    // Company information (for display on invoice)
    companyName: v.optional(v.string()),
    companyAddress: v.optional(v.string()),
    companyCity: v.optional(v.string()),
    companyState: v.optional(v.string()),
    companyZip: v.optional(v.string()),
    companyEmail: v.optional(v.string()),
    
    // Additional information
    notes: v.optional(v.string()),
    termsAndConditions: v.optional(v.string()),
    
    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_client", ["clientId"])
    .index("by_creator", ["createdBy"])
    .index("by_agency", ["agencyId"])
    .index("by_project", ["projectId"])
    .index("by_status", ["status"])
    .index("by_due_date", ["dueDate"]),

  invoiceItems: defineTable({
    invoiceId: v.id("invoices"),
    description: v.string(),
    quantity: v.number(),
    unitPrice: v.number(),
    totalAmount: v.number(), // quantity * unitPrice
    
    // Optional project/task linking
    projectId: v.optional(v.id("projects")),
    taskId: v.optional(v.id("tasks")),
    
    // Display order
    order: v.number(),
    createdAt: v.number(),
  })
    .index("by_invoice", ["invoiceId"])
    .index("by_project", ["projectId"])
    .index("by_task", ["taskId"]),

  invoicePayments: defineTable({
    invoiceId: v.id("invoices"),
    amount: v.number(),
    paymentDate: v.number(),
    paymentMethod: v.string(), // "stripe", "paypal", "bank_transfer", "check"
    transactionId: v.optional(v.string()), // External payment ID
    status: v.union(
      v.literal("pending"),
      v.literal("completed"), 
      v.literal("failed"),
      v.literal("refunded")
    ),
    
    // Payment processor references
    stripePaymentIntentId: v.optional(v.string()),
    paypalOrderId: v.optional(v.string()),
    
    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_invoice", ["invoiceId"])
    .index("by_status", ["status"]),

  // Messaging System Tables
  conversations: defineTable({
    type: v.union(
      v.literal("direct"),       // 1-on-1 conversation
      v.literal("project_group") // Project team + client group
    ),
    participants: v.array(v.string()), // Array of user IDs (clerk IDs)
    projectId: v.optional(v.id("projects")), // For project groups
    createdBy: v.string(), // User ID who created conversation
    
    // Conversation metadata
    lastMessage: v.optional(v.string()),
    lastMessageAt: v.optional(v.number()),
    
    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_participant", ["participants"])
    .index("by_project", ["projectId"])
    .index("by_created_by", ["createdBy"])
    .index("by_last_message", ["lastMessageAt"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.string(), // User ID (clerk ID)
    content: v.string(),
    timestamp: v.number(),
    
    // Optional features
    editedAt: v.optional(v.number()),
    isDeleted: v.boolean(),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_sender", ["senderId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_conversation_time", ["conversationId", "timestamp"]),

  messageReads: defineTable({
    messageId: v.id("messages"),
    userId: v.string(), // User ID who read the message
    readAt: v.number(),
  })
    .index("by_message", ["messageId"])
    .index("by_user", ["userId"])
    .index("by_message_user", ["messageId", "userId"]),

  // Dodo Billing Tables
  dodoSubscriptions: defineTable({
    dodoSubscriptionId: v.string(),
    dodoCustomerId: v.string(),
    ownerId: v.string(), // OneClient user ID (freelancer or agency owner)
    organizationId: v.optional(v.string()), // OneClient agency ID
    planType: v.union(v.literal("freelancer"), v.literal("team_small"), v.literal("team_large")),
    status: v.union(
      v.literal("active"),
      v.literal("on_hold"), 
      v.literal("failed"),
      v.literal("canceled"),
      v.literal("trialing")
    ),
    currentPeriodStart: v.number(),
    currentPeriodEnd: v.number(),
    trialEnd: v.optional(v.number()),
    cancelAtPeriodEnd: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_dodo_subscription", ["dodoSubscriptionId"])
    .index("by_dodo_customer", ["dodoCustomerId"])
    .index("by_owner", ["ownerId"])
    .index("by_organization", ["organizationId"])
    .index("by_status", ["status"]),

  // Activity log for tracking all events
  activities: defineTable({
    type: v.string(), // "task_created", "task_completed", etc.
    description: v.string(),
    actorId: v.string(), // User who performed action
    actorName: v.optional(v.string()), // Cached for performance
    projectId: v.optional(v.id("projects")),
    entityId: v.optional(v.string()), // ID of task/invoice/etc
    metadata: v.optional(v.any()), // Flexible additional data
    visibleToClient: v.boolean(), // Control what clients see
    timestamp: v.number(),
  })
    .index("by_project", ["projectId", "timestamp"])
    .index("by_timestamp", ["timestamp"]),

  // Notifications for task comments and other events
  notifications: defineTable({
    userId: v.string(), // Recipient user ID (clerk ID)
    type: v.union(
      v.literal("task_comment"),
      v.literal("task_assigned"),
      v.literal("task_status_changed")
    ),
    taskId: v.optional(v.id("tasks")), // Related task
    commentId: v.optional(v.id("taskComments")), // Related comment for task_comment type
    triggeredBy: v.string(), // User ID who triggered the notification
    triggeredByName: v.optional(v.string()), // Cached name for performance
    title: v.string(), // Notification title
    message: v.string(), // Notification message/preview
    isRead: v.boolean(),
    projectId: v.optional(v.id("projects")), // For easy filtering
    createdAt: v.number(),
    readAt: v.optional(v.number()),
  })
    .index("by_user", ["userId", "isRead"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_task", ["taskId"])
    .index("by_project", ["projectId"]),

});