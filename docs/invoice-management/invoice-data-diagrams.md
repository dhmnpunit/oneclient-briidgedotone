# Invoice Management Data Diagrams

## Database Schema Design

### Core Invoice Tables

```mermaid
erDiagram
    invoices {
        string _id PK
        string number "Auto-generated INV-YYYY-NNNN"
        string clientId FK
        string projectId FK "Optional"
        string createdBy FK "Creator user ID"
        string agencyId FK "Optional, for agency invoices"
        string status "draft|sent|paid|overdue|canceled"
        number issueDate "Timestamp"
        number dueDate "Timestamp" 
        number paidDate "Optional timestamp"
        number subtotal "Pre-tax amount"
        number taxRate "Percentage"
        number taxAmount "Calculated tax"
        number discount "Optional discount"
        number total "Final amount"
        string currency "ISO code (USD, EUR)"
        string notes "Optional notes"
        string termsAndConditions "Payment terms"
        string paymentMethod "Payment type"
        number sentDate "When sent to client"
        number lastReminderDate "Last reminder sent"
        number createdAt "Creation timestamp"
        number updatedAt "Last modification"
    }
    
    invoiceItems {
        string _id PK
        string invoiceId FK
        string description "Service description"
        number quantity "Item quantity"
        number unitPrice "Price per unit"
        number totalAmount "quantity * unitPrice"
        string projectId FK "Optional project link"
        string taskId FK "Optional task link"
        number order "Sort order"
        number createdAt "Creation timestamp"
    }
    
    invoicePayments {
        string _id PK
        string invoiceId FK
        number amount "Payment amount"
        number paymentDate "When paid"
        string paymentMethod "stripe|paypal|bank_transfer"
        string transactionId "External payment ID"
        string status "pending|completed|failed|refunded"
        string stripePaymentIntentId "Stripe reference"
        string paypalOrderId "PayPal reference"
        number createdAt "Creation timestamp"
        number updatedAt "Last modification"
    }
    
    users {
        string _id PK
        string clerkId "Clerk user ID"
        string email "User email"
        string name "Full name"
        string role "client|freelancer|agency_owner|agency_member"
    }
    
    projects {
        string _id PK
        string title "Project name"
        string clientId FK
        string status "active|completed|on_hold"
    }
    
    agencies {
        string _id PK
        string name "Agency name"
        string clerkOrgId "Clerk organization ID"
    }
    
    tasks {
        string _id PK
        string title "Task name"
        string projectId FK
        string status "todo|in_progress|completed"
    }

    %% Relationships
    invoices }|--|| users : "clientId"
    invoices }|--|| users : "createdBy"
    invoices }|--o| projects : "projectId"
    invoices }|--o| agencies : "agencyId"
    invoiceItems }|--|| invoices : "invoiceId"
    invoiceItems }|--o| projects : "projectId"
    invoiceItems }|--o| tasks : "taskId"
    invoicePayments }|--|| invoices : "invoiceId"
    projects }|--|| users : "clientId"
```

### Data Flow Architecture

```mermaid
graph TB
    %% User Roles
    AO[Agency Owner]
    AM[Agency Member]
    FL[Freelancer]
    CL[Client]
    
    %% Core Invoice Operations
    CreateInv[Create Invoice]
    EditInv[Edit Invoice]
    SendInv[Send Invoice]
    PayInv[Pay Invoice]
    
    %% Database Tables
    InvTable[(invoices)]
    ItemsTable[(invoiceItems)]
    PayTable[(invoicePayments)]
    
    %% External Services
    Stripe[Stripe Payment]
    Email[Email Service]
    PDF[PDF Generation]
    
    %% Role-based Access
    AO --> CreateInv
    AO --> EditInv
    AO --> SendInv
    
    AM --> CreateInv
    AM --> EditInv
    AM --> SendInv
    
    FL --> CreateInv
    FL --> EditInv
    FL --> SendInv
    
    CL --> PayInv
    
    %% Data Operations
    CreateInv --> InvTable
    CreateInv --> ItemsTable
    
    EditInv --> InvTable
    EditInv --> ItemsTable
    
    SendInv --> InvTable
    SendInv --> Email
    SendInv --> PDF
    
    PayInv --> Stripe
    PayInv --> PayTable
    PayInv --> InvTable
    
    %% Status Updates
    InvTable --> |Status Change| Email
    PayTable --> |Payment Confirmed| InvTable
```

### Invoice Status State Machine

```mermaid
stateDiagram-v2
    [*] --> Draft : Create Invoice
    
    Draft --> Draft : Edit/Update
    Draft --> Sent : Send to Client
    Draft --> Canceled : Cancel Invoice
    
    Sent --> Paid : Payment Received
    Sent --> Overdue : Past Due Date
    Sent --> Canceled : Cancel Invoice
    
    Overdue --> Paid : Payment Received
    Overdue --> Canceled : Cancel Invoice
    
    Paid --> [*] : Complete
    Canceled --> [*] : Complete
    
    note right of Draft
        - Editable
        - Not visible to client
        - No payment processing
    end note
    
    note right of Sent
        - Sent to client
        - PDF generated
        - Payment link active
    end note
    
    note right of Paid
        - Payment confirmed
        - Receipt generated
        - Invoice locked
    end note
    
    note right of Overdue
        - Past due date
        - Automatic reminders
        - Escalation notices
    end note
```

### Role-Based Data Access Patterns

```mermaid
graph LR
    %% Users
    subgraph "Agency Owner"
        AO[Agency Owner]
    end
    
    subgraph "Agency Member"
        AM[Agency Member]
    end
    
    subgraph "Freelancer"
        FL[Freelancer]
    end
    
    subgraph "Client"
        CL[Client]
    end
    
    %% Data Access
    subgraph "Invoice Data Access"
        AllInv[All Agency Invoices]
        MyInv[My Created Invoices]
        FreelanceInv[My Freelance Invoices]
        ClientInv[My Client Invoices]
    end
    
    %% Permissions
    AO --> AllInv
    AM --> MyInv
    FL --> FreelanceInv
    CL --> ClientInv
    
    %% Filters
    AllInv --> |"agencyId = user.agencyId"| InvQuery[Invoice Query]
    MyInv --> |"createdBy = user.id AND agencyId = user.agencyId"| InvQuery
    FreelanceInv --> |"createdBy = user.id AND agencyId = null"| InvQuery
    ClientInv --> |"clientId = user.id"| InvQuery
```

## Data Relationships and Constraints

### Primary Relationships

1. **Invoice → Client (users)**
   - `invoices.clientId → users._id`
   - Every invoice must have a client
   - Cascade: If client deleted, archive invoices

2. **Invoice → Creator (users)**
   - `invoices.createdBy → users._id`
   - Track who created the invoice
   - Used for role-based access control

3. **Invoice → Project**
   - `invoices.projectId → projects._id` (optional)
   - Link invoice to specific project
   - Used for project profitability tracking

4. **Invoice → Agency**
   - `invoices.agencyId → agencies._id` (optional)
   - Null for freelancer invoices
   - Used for agency-wide reporting

### Line Item Relationships

1. **InvoiceItems → Invoice**
   - `invoiceItems.invoiceId → invoices._id`
   - Cascade delete: Remove items when invoice deleted
   - Order by `order` field for consistent display

2. **InvoiceItems → Project/Task**
   - Optional links for detailed tracking
   - Enable project/task-based billing
   - Support time tracking integration

### Payment Relationships

1. **InvoicePayments → Invoice**
   - `invoicePayments.invoiceId → invoices._id`
   - Multiple payments per invoice (partial payments)
   - Track payment history and methods

### Data Integrity Constraints

```typescript
// Convex validation examples
const invoiceValidator = {
  // Status transitions
  validateStatusChange: (currentStatus, newStatus) => {
    const validTransitions = {
      draft: ['sent', 'canceled'],
      sent: ['paid', 'overdue', 'canceled'],
      overdue: ['paid', 'canceled'],
      paid: [], // Final state
      canceled: [] // Final state
    };
    return validTransitions[currentStatus]?.includes(newStatus);
  },
  
  // Financial calculations
  validateTotals: (subtotal, taxRate, taxAmount, discount, total) => {
    const calculatedTax = subtotal * (taxRate / 100);
    const calculatedTotal = subtotal + calculatedTax - (discount || 0);
    return Math.abs(calculatedTotal - total) < 0.01; // Allow for rounding
  },
  
  // Date validations
  validateDates: (issueDate, dueDate) => {
    return dueDate >= issueDate;
  }
};
```

## Query Optimization Patterns

### Database Indexes

```typescript
// Critical indexes for performance
invoices: defineTable({
  // ... schema fields
})
.index("by_client", ["clientId"])           // Client invoice lists
.index("by_creator", ["createdBy"])         // Creator's invoices
.index("by_agency", ["agencyId"])           // Agency invoices
.index("by_status", ["status"])             // Status filtering
.index("by_due_date", ["dueDate"])          // Overdue processing
.index("by_agency_status", ["agencyId", "status"])  // Combined filtering
.index("by_client_status", ["clientId", "status"]); // Client views
```

### Query Patterns

```typescript
// Efficient queries for common operations

// Dashboard statistics
const getInvoiceStats = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    
    // Role-based query building
    const baseQuery = user.role === 'agency_owner' 
      ? ctx.db.query("invoices").withIndex("by_agency", q => q.eq("agencyId", user.agencyId))
      : ctx.db.query("invoices").withIndex("by_creator", q => q.eq("createdBy", args.userId));
    
    const invoices = await baseQuery.collect();
    
    return {
      total: invoices.reduce((sum, inv) => sum + inv.total, 0),
      paid: invoices.filter(inv => inv.status === 'paid').length,
      pending: invoices.filter(inv => inv.status === 'sent').length,
      overdue: invoices.filter(inv => inv.status === 'overdue').length
    };
  }
});

// Paginated invoice list with filters
const getInvoicesWithPagination = query({
  args: { 
    userId: v.id("users"),
    status: v.optional(v.string()),
    limit: v.number(),
    cursor: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    let query = buildRoleBasedQuery(ctx, args.userId);
    
    if (args.status) {
      query = query.filter(q => q.eq(q.field("status"), args.status));
    }
    
    return await query
      .order("desc")
      .paginate({ cursor: args.cursor, numItems: args.limit });
  }
});
```

## Integration Data Flow

### Payment Processing Data Flow

```mermaid
sequenceDiagram
    participant Client
    participant UI
    participant API
    participant Convex
    participant Stripe
    participant Email
    
    Client->>UI: Click Pay Invoice
    UI->>API: POST /api/invoices/{id}/pay
    API->>Stripe: Create Payment Intent
    Stripe-->>API: Payment Intent ID
    API->>Convex: Update invoice status (processing)
    API-->>UI: Redirect to Stripe Checkout
    
    Client->>Stripe: Complete Payment
    Stripe->>API: Webhook: Payment Succeeded
    API->>Convex: Record Payment
    API->>Convex: Update Invoice Status (paid)
    API->>Email: Send Payment Confirmation
    
    Convex-->>UI: Real-time Status Update
    UI-->>Client: Show Payment Success
```

### Email Notification Data Flow

```mermaid
graph TB
    %% Triggers
    InvoiceSent[Invoice Sent]
    PaymentReceived[Payment Received]
    OverdueCheck[Daily Overdue Check]
    
    %% Email Service
    EmailQueue[Email Queue]
    EmailService[Resend Email Service]
    
    %% Templates
    InvoiceTemplate[Invoice Email Template]
    PaymentTemplate[Payment Confirmation Template]
    ReminderTemplate[Overdue Reminder Template]
    
    %% Recipients
    ClientEmail[Client Email]
    CreatorEmail[Creator Email]
    
    %% Flow
    InvoiceSent --> EmailQueue
    PaymentReceived --> EmailQueue
    OverdueCheck --> EmailQueue
    
    EmailQueue --> EmailService
    
    EmailService --> InvoiceTemplate
    EmailService --> PaymentTemplate
    EmailService --> ReminderTemplate
    
    InvoiceTemplate --> ClientEmail
    PaymentTemplate --> ClientEmail
    PaymentTemplate --> CreatorEmail
    ReminderTemplate --> ClientEmail
```

## Data Migration Strategy

### From Mock Data to Convex

```typescript
// Migration script structure
const migrateInvoiceData = mutation({
  handler: async (ctx) => {
    // 1. Create agencies first
    const agencyMap = await createAgencies(ctx);
    
    // 2. Create/map users
    const userMap = await createUsers(ctx);
    
    // 3. Create projects
    const projectMap = await createProjects(ctx, userMap);
    
    // 4. Migrate invoices
    for (const mockInvoice of mockInvoices) {
      const invoiceId = await ctx.db.insert("invoices", {
        number: mockInvoice.number,
        clientId: userMap[mockInvoice.clientId],
        createdBy: userMap[mockInvoice.createdBy],
        agencyId: agencyMap[mockInvoice.agencyId],
        // ... map all fields
      });
      
      // 5. Migrate invoice items
      for (const item of mockInvoice.items) {
        await ctx.db.insert("invoiceItems", {
          invoiceId,
          description: item.description,
          // ... map item fields
        });
      }
    }
  }
});
```

This comprehensive data diagram structure provides the foundation for implementing a robust, scalable invoice management system with proper relationships, constraints, and optimization patterns.