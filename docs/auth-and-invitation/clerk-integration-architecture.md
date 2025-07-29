# OneClient + Clerk Integration Architecture

## Overview
This document outlines how Clerk authentication integrates with OneClient's multi-role system and Convex backend.

## Clerk vs Convex Responsibilities

### 🔐 **Clerk Handles (Authentication Layer)**
- User registration & login
- Password management & security
- Session management & JWT tokens
- Organizations (agencies)
- User roles within organizations
- Invitation system
- Email verification
- Multi-factor authentication

### 📊 **Convex Handles (Business Logic Layer)**
- Business entities (projects, invoices, tasks)
- Client assignments to agency members
- Business rules ("max 10 clients")
- Data relationships and filtering
- Project workflows and status
- Invoice generation
- File attachments and documents

## Data Architecture with Clerk

### **Clerk Data Structure:**
```typescript
// Clerk Organizations
Agency Organization {
  id: "org_xxx",
  name: "Design Agency Pro",
  createdBy: "user_owner_id"
}

// Clerk Users with Roles
User {
  id: "user_xxx",
  email: "user@example.com", 
  role: "agency_owner" | "agency_member" | "freelancer" | "client",
  organizationMemberships: [
    {
      organization: "org_xxx",
      role: "admin" | "member"
    }
  ]
}
```

### **Convex Data Structure:**
```typescript
// Business entities reference Clerk IDs
users: {
  clerkId: "user_xxx", // Reference to Clerk user
  name: string,
  avatar?: string,
  businessRole: "agency_owner" | "agency_member" | "freelancer" | "client",
  agencyId?: string, // Reference to Clerk organization
  createdAt: number
}

agencies: {
  clerkOrgId: "org_xxx", // Reference to Clerk organization
  name: string,
  ownerId: string, // Clerk user ID
  settings: object
}

clients: {
  clerkId: string, // Client's Clerk user ID
  assignedToId: string, // Freelancer or Agency (Clerk ID)
  assignedMemberId?: string, // Specific agency member (Clerk ID)
  companyName?: string,
  status: "active" | "inactive"
}

projects: {
  name: string,
  clientId: string, // Reference to clients table
  assignedToId: string, // Agency member or freelancer (Clerk ID)
  status: "in-progress" | "completed" | "not-started",
  budget: number,
  startDate: number,
  dueDate: number
}
```

## Authentication Flow with Clerk

### **1. Registration & Onboarding**
```mermaid
flowchart TD
    A[User visits /signup] --> B{Select Role}
    B -->|Freelancer| C[Clerk Signup]
    B -->|Agency Owner| D[Clerk Signup + Create Org]
    B -->|Agency Member| E[Must be invited]
    B -->|Client| F[Must be invited]
    
    C --> G[Set role in Clerk metadata]
    D --> H[Create Clerk org + Set owner role]
    
    G --> I[Sync to Convex]
    H --> I
    I --> J[Redirect to dashboard]
```

### **2. Invitation System**
```mermaid
flowchart TD
    A[Agency Owner] --> B[Invite via Clerk Organizations]
    C[Freelancer] --> D[Custom invite system]
    
    B --> E[Clerk sends org invitation]
    D --> F[Custom invitation flow]
    
    E --> G[Member accepts & joins org]
    F --> H[Client accepts & creates account]
    
    G --> I[Auto-assign role in Clerk]
    H --> J[Create client relationship in Convex]
    
    I --> K[Sync to Convex]
    J --> K
```

### **3. Session & Authorization**
```mermaid
sequenceDiagram
    participant U as User
    participant N as Next.js
    participant C as Clerk
    participant CV as Convex
    
    U->>N: Request protected route
    N->>C: Check session
    C-->>N: User + role + org data
    N->>N: Route-level permission check
    N->>CV: API call with Clerk context
    CV->>CV: Business-level permission check
    CV-->>N: Filtered data
    N-->>U: Render page
```

## Role-Based Data Access

### **Permission Matrix with Clerk:**
```typescript
// In Convex queries
export const getProjects = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
    
    switch (user.businessRole) {
      case "agency_owner":
        // Get all projects for agency
        return ctx.db.query("projects")
          .filter(q => q.eq("agencyId", user.agencyId))
          .collect();
          
      case "agency_member":
        // Get only assigned projects
        return ctx.db.query("projects")
          .filter(q => q.eq("assignedToId", identity.subject))
          .collect();
          
      case "freelancer":
        // Get own projects only
        return ctx.db.query("projects")
          .filter(q => q.eq("assignedToId", identity.subject))
          .collect();
          
      case "client":
        // Get projects where user is the client
        return ctx.db.query("projects")
          .filter(q => q.eq("clientId", user.clerkId))
          .collect();
    }
  }
});
```

## Implementation Benefits

### **Clerk Advantages:**
1. **Built-in Organizations** - Perfect for agencies
2. **Invitation System** - Handles email invites natively  
3. **Role Management** - Custom roles with permissions
4. **Security** - Enterprise-grade auth & session management
5. **Integration** - Native Next.js and webhook support

### **Architecture Benefits:**
1. **Separation of Concerns** - Auth vs Business Logic
2. **Scalability** - Clerk handles auth scaling
3. **Security** - Professional auth provider
4. **Flexibility** - Custom business rules in Convex
5. **Real-time** - Convex provides real-time updates

## Migration Strategy

### **Phase 1: Basic Clerk Setup**
1. Install Clerk in Next.js project
2. Set up custom roles and organizations
3. Migrate existing auth UI to Clerk components

### **Phase 2: Organization Management**
1. Create agencies as Clerk organizations
2. Implement agency member invitations
3. Set up role-based routing

### **Phase 3: Business Logic Integration**
1. Sync Clerk users to Convex
2. Implement permission-based queries
3. Add client assignment workflows

### **Phase 4: Advanced Features**
1. Custom invitation flows for clients
2. Webhook integrations
3. Advanced permission systems

## Configuration Example

### **Clerk Roles:**
```json
{
  "roles": [
    {
      "key": "agency_owner",
      "name": "Agency Owner", 
      "description": "Full agency management access"
    },
    {
      "key": "agency_member",
      "name": "Agency Member",
      "description": "Access to assigned client work"
    },
    {
      "key": "freelancer", 
      "name": "Freelancer",
      "description": "Independent client management"
    },
    {
      "key": "client",
      "name": "Client", 
      "description": "View own projects only"
    }
  ]
}
```

### **Next.js Middleware:**
```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/agency-owner(.*)',
  '/agency-member(.*)', 
  '/freelancer(.*)',
  '/client(.*)'
])

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) {
    auth().protect()
    
    // Check role-based route access
    const { sessionClaims } = auth()
    const userRole = sessionClaims?.metadata?.role
    const pathname = req.nextUrl.pathname
    
    if (pathname.startsWith('/agency-owner') && userRole !== 'agency_owner') {
      return Response.redirect(new URL('/unauthorized', req.url))
    }
    // ... other role checks
  }
})
```