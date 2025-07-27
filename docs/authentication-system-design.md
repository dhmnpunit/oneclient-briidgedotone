# OneClient Authentication System Design

## Overview
This document outlines the authentication and authorization system for OneClient, a multi-role client management platform.

## Current Status
- ✅ **Backend**: Convex configured with basic user schema
- ❌ **Authentication**: UI-only forms, no actual auth implementation
- ❌ **Authorization**: No route protection or role-based access control

## 🎯 Simple Flow Explanation

### **Who Can Do What?**

**🏢 Agency Owner (Boss)**
- Runs the agency
- Invites team members to join
- Manages ALL clients  
- Assigns specific clients to team members to work on
- Can see everything in the agency

**👷 Agency Member (Employee)**  
- Works for an agency
- Gets assigned clients by the boss
- Can ONLY work on assigned client projects
- Cannot invite clients or manage them
- Can only see their assigned work

**🔨 Freelancer (Solo Worker)**
- Works alone  
- Invites and manages their own clients
- Does all the work themselves
- Can see only their own stuff

**💼 Client (Customer)**
- Gets invited by agency owner OR freelancer
- Can only see their own projects
- Cannot do much - mostly viewing only

### **The Complete Flow:**

#### **Step 1: Getting Started**
```
1. Agency Owner signs up → Creates agency
2. Freelancer signs up → Starts working solo
```

#### **Step 2: Building the Team** 
```
Agency Owner → Invites team members → Members join agency
(Freelancers work alone, no team needed)
```

#### **Step 3: Getting Clients**
```
Agency Owner → Invites clients → Clients join
Freelancer → Invites clients → Clients join
```

#### **Step 4: Assigning Work**
```
Agency Owner → Assigns clients to team members → Members work on projects
Freelancer → Works on own clients directly
```

#### **Step 5: Daily Work**
```
Agency Members → Work on assigned client projects
Freelancers → Work on own client projects  
Clients → View their project progress
Agency Owner → Manages everything
```

### **Key Rules:**
1. **Only agency owners and freelancers can invite clients**
2. **Agency members just work - they don't manage clients**
3. **Everyone can only see what they're supposed to see**
4. **Clients are always managed by someone else (agency owner or freelancer)**

Think of it like a restaurant:
- **Agency Owner** = Restaurant Manager (runs everything)
- **Agency Member** = Chef (cooks assigned orders)  
- **Freelancer** = Food Truck Owner (does everything solo)
- **Client** = Customer (just wants their food)

The chef doesn't take orders or manage customers - they just cook what the manager assigns them! 🍳

## Authentication Flow

### 1. Registration (Public Signup)
```
/signup → User selects role → Creates account → Onboarding
```

**Self-Registration Allowed:**
- ✅ **Freelancers**: Can self-register
- ✅ **Agency Owners**: Can self-register  

**Invitation-Only:**
- ❌ **Agency Members**: Invited by agency owner
- ❌ **Clients**: Invited by freelancer/agency member

### 2. Login & Role-Based Routing
```
/login → Authenticate → Redirect based on role:
├── agency-owner → /agency-owner/dashboard
├── agency-member → /agency-member/dashboard  
├── freelancer → /freelancer/dashboard
└── client → /client/dashboard
```

### 3. User Hierarchy & Permissions

```
Agency Owner (Top Level)
├── Manages entire agency
├── Manages all clients
├── Assigns clients to agency members
├── Can invite agency members AND clients
└── Full access to all agency data

Agency Members
├── Get assigned to specific clients (max 10)
├── Work on assigned client projects
├── Cannot invite or manage clients
└── Limited access to assigned client data only

Freelancer (Independent)
├── Works solo
├── Manages own clients (max 10)
├── Can invite clients directly
└── Access only to own data
```

### 4. Invitation System

**Agency Member Invitation:**
1. Agency owner sends invitation email
2. Recipient clicks invitation link
3. Member creates account with pre-assigned role
4. Account automatically linked to agency

**Client Invitation:**
1. Agency owner OR Freelancer sends invitation
2. Client clicks invitation link  
3. Client creates account with limited access
4. Account automatically assigned to agency/freelancer

### 5. Route Protection Strategy

**Middleware Requirements:**
```javascript
// Authentication Check
- Is user authenticated?
- Valid session/token?

// Authorization Check  
- Does user role match route pattern?
- Does user have permission for specific resource?

// Route Patterns
/agency-owner/* → Requires 'agency-owner' role
/agency-member/* → Requires 'agency-member' role
/freelancer/* → Requires 'freelancer' role
/client/* → Requires 'client' role
```

**Resource-Level Permissions:**
- **Agency Owners**: Access all agency data, manage all clients
- **Agency Members**: Only view assigned client projects (no client management)
- **Freelancers**: Manage own clients and projects  
- **Clients**: Only view own project data

### 6. Data Access Control

**Database Query Filtering:**
```typescript
// Agency Member accessing clients
const clients = await db.query("clients")
  .filter(q => q.eq("assignedToId", currentUser.id))

// Client accessing projects  
const projects = await db.query("projects")
  .filter(q => q.eq("clientId", currentUser.id))
```

## Implementation Recommendations

### Phase 1: Basic Authentication
1. Implement Convex Auth or NextAuth.js
2. Add password hashing and validation
3. Create session management
4. Build login/signup functionality

### Phase 2: Authorization & Route Protection
1. Create authentication middleware
2. Implement role-based route protection
3. Add permission checks to database queries
4. Build invitation system

### Phase 3: Advanced Features
1. Multi-factor authentication
2. Session management and logout
3. Password reset functionality
4. Audit logging

## Security Considerations

### Authentication Security
- Password hashing (bcrypt/scrypt)
- Secure session tokens (JWT/cookies)
- Rate limiting on auth endpoints
- CSRF protection

### Authorization Security
- Principle of least privilege
- Server-side permission validation
- Resource-level access control
- Input validation and sanitization

### Data Protection
- Encrypt sensitive data at rest
- Secure API endpoints
- Audit trails for sensitive operations
- Regular security reviews

## Technical Stack Recommendations

**Authentication Provider Options:**
1. **Convex Auth** (Recommended) - Native Convex integration
2. **NextAuth.js** - Popular Next.js solution
3. **Custom Implementation** - Full control

**Session Management:**
- Secure HTTP-only cookies
- JWT tokens with proper expiration
- Refresh token rotation

**Middleware:**
- Next.js middleware for route protection
- Server-side validation in API routes
- Database-level permission enforcement