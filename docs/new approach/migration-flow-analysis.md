# Custom Role Management Migration - Flow Analysis

*Analysis of user flows when migrating from Clerk Organizations to Custom Role Management*

---

## Current Flow (With Clerk Organizations)

### **User Signup & Subscription:**
1. **User signs up** → Clerk creates account → Gets `freelancer` role by default
2. **User subscribes** → Polar processes payment → Webhook updates role:
   - Freelancer plan → Stays `freelancer` role
   - Team plans → Becomes `agency_owner` role + Clerk organization created
3. **User goes to dashboard** → Role-based redirect

### **Team Member Invitation (Current):**
1. **Agency owner invites** → Uses Clerk organization system
2. **Clerk sends email** → Standard Clerk invitation email
3. **Member accepts** → Signs up through Clerk → Automatically gets `agency_member` role
4. **Webhook processes** → Syncs to Convex database
5. **Member dashboard access** → Immediate access

### **Client Invitation (Already Custom):**
1. **Agency/Freelancer invites** → Custom invitation system
2. **Resend sends email** → Professional branded email
3. **Client accepts** → Signs up → Gets `freelancer` by default → Webhook changes to `client`
4. **Client dashboard access**

---

## New Flow (Custom Role Management)

### **User Signup & Subscription (IMPROVED):**
1. **User signs up** → Clerk creates account → **NO role assigned** (stays null)
2. **User MUST subscribe** → Redirected to subscription page (cannot access dashboards)
3. **User subscribes** → Polar processes payment → Webhook assigns role:
   - Freelancer plan → Gets `freelancer` role
   - Team plans → Gets `agency_owner` role + **Custom agency created** (not Clerk org)
4. **User goes to dashboard** → Role-based redirect (only after subscription)

### **Team Member Invitation (NEW - Like Client System):**
1. **Agency owner invites** → Custom invitation system (like client invitations)
2. **Resend sends email** → Professional branded email (like client emails)
3. **Member accepts** → Signs up → **Immediately gets `agency_member` role** (skips subscription)
4. **Member dashboard access** → Immediate access (inherits agency owner's subscription)

### **Client Invitation (IMPROVED):**
1. **Agency/Freelancer invites** → Custom invitation system (already exists)
2. **Resend sends email** → Professional branded email (already exists)
3. **Client accepts** → Signs up → **Immediately gets `client` role** (skips subscription)
4. **Client dashboard access** → Immediate access (no subscription needed)

---

## Database Changes Explained

### **Current Database Tables:**
```
users: {
  clerkId: "clerk_123",
  businessRole: "agency_owner",
  agencyId: "clerk_org_456"  // Clerk organization ID
}

agencies: {
  clerkOrgId: "clerk_org_456",  // Links to Clerk
  name: "My Agency",
  ownerId: "clerk_123"
}
```

### **New Database Tables:**
```
users: {
  clerkId: "clerk_123",
  businessRole: "agency_owner",  // null until subscription/invitation
  customAgencyId: "custom_789"   // Our own agency ID
}

agencies: {
  id: "custom_789",           // Our own ID system
  name: "My Agency",
  ownerId: "clerk_123"
}

agencyMemberships: {          // NEW TABLE
  agencyId: "custom_789",
  userId: "clerk_456",
  role: "member",
  joinedAt: timestamp
}

agencyInvitations: {          // NEW TABLE (like clientInvitations)
  agencyId: "custom_789",
  email: "member@email.com",
  token: "secure_token_123",
  status: "pending",
  expiresAt: timestamp
}
```

---

## Step-by-Step Flow Changes

### **1. Agency Owner Creation (When Subscribing to Team Plan):**

**Current:**
1. User subscribes to team plan
2. Polar webhook fires
3. Webhook creates Clerk organization
4. User becomes agency owner
5. Database updated with Clerk org ID

**New:**
1. User subscribes to team plan
2. Polar webhook fires
3. **Webhook assigns `agency_owner` role** (first time role is assigned)
4. **Webhook creates custom agency record** (no Clerk org)
5. Database updated with custom agency ID

### **2. Team Member Invitation:**

**Current (Clerk System):**
1. Agency owner clicks "Invite Team Member"
2. Fills form → Calls Clerk API
3. Clerk sends standard email
4. Member signs up → Automatically added to Clerk organization
5. Webhook processes membership → Updates database
6. Member gets `agency_member` role

**New (Custom System):**
1. Agency owner clicks "Invite Team Member" 
2. Fills form → **Creates record in `agencyInvitations` table**
3. **Resend sends professional branded email** (like client emails)
4. Member clicks link → Goes to **beautiful invitation landing page**
5. Member signs up → **Immediately gets `agency_member` role** (no default role)
6. **Custom acceptance API** → Role assigned during signup
7. **Creates record in `agencyMemberships` table**
8. Member redirects to agency-member dashboard

### **3. What Happens in Database:**

**When Agency Owner Subscribes:**
- `users` table → Role updated to `agency_owner`
- `agencies` table → New agency record created
- `agencyMemberships` table → Owner added as "owner" role

**When Team Member Invited:**
- `agencyInvitations` table → Invitation record created
- Email sent via Resend

**When Team Member Accepts:**
- `users` table → New user created with `agency_member` role (immediate assignment)
- `agencyMemberships` table → Membership record created
- `agencyInvitations` table → Status updated to "accepted"

---

## Key Differences Summary

### **What Stays the Same:**
- Clerk handles all authentication (signup, login, security)
- Polar handles subscriptions and payments
- Client invitation system (already custom)
- All other features (projects, tasks, messaging, invoices)

### **What Changes:**
- **No more Clerk organizations** → Custom agency management
- **No default roles** → Users must subscribe or be invited to get role
- **Team invitations** → Professional branded emails (like client invitations)
- **Role management** → Fully controlled by us, assigned based on context
- **Team member experience** → Beautiful invitation landing pages
- **Subscription enforcement** → No dashboard access without subscription/invitation

### **Benefits:**
- **Consistent Experience** → Team and client invitations both professional
- **Full Control** → Can customize everything about team management
- **Better Branding** → Professional emails and pages for team invitations
- **Future Flexibility** → Can add custom features easily
- **Revenue Protection** → No access without subscription/invitation
- **Cleaner Logic** → No default roles or role transitions
- **Better Conversion** → Forces subscription decision upfront

### **Simple Summary:**
Instead of letting Clerk manage your agency teams, you manage them yourself - just like you already do for clients. Same professional experience, same control, but now for both clients AND team members.

**Key Improvement:** No default roles - users get roles only when they subscribe or accept invitations. This creates a cleaner, revenue-first approach that forces subscription decisions upfront.

---

## No Default Role Strategy

### **Route Protection Logic:**
```typescript
// Enhanced middleware protection
1. Is user authenticated? (Clerk)
2. Does user have a role? (Convex)
3. Does user have valid subscription? (if required)

// Flow:
- No authentication → Redirect to login
- No role → Redirect to subscription page
- No subscription (for paid roles) → Block access
```

### **User States:**
1. **New User** → `businessRole: null` → Must subscribe or accept invitation
2. **Subscribed User** → `businessRole: "freelancer"` or `"agency_owner"` → Dashboard access
3. **Invited Team Member** → `businessRole: "agency_member"` → Inherits subscription
4. **Invited Client** → `businessRole: "client"` → No subscription needed

### **Benefits of No Default Role:**
- **Revenue Enforcement**: Users MUST subscribe to access features
- **Clean Role Assignment**: One-time assignment based on actual context
- **Better UX**: Clear expectations about payment requirements
- **Simpler Logic**: No role transitions or webhook complexity
- **Security**: No temporary access to wrong features

---

## Migration Complexity Assessment

### **Difficulty: MODERATE (5/10)**
**Timeline: 1-2 weeks full-time development**

### **Implementation Phases:**

#### **Phase 1: Database Migration (2-3 days)**
- Create new agency management tables
- Create migration script to convert existing data
- Update existing agency references
- Test data migration thoroughly

#### **Phase 2: Team Invitation System (3-4 days)**
- Build team invitation API endpoints (copy client invitation pattern)
- Create team invitation email templates
- Build invitation acceptance flow
- Update team management UI

#### **Phase 3: Remove Clerk Dependencies (2-3 days)**
- Remove `useOrganization()` hooks
- Update agency dashboard components
- Remove organization webhook processing
- Update role assignment logic

#### **Phase 4: Testing & Polish (2-3 days)**
- Test invitation flows end-to-end
- Verify role assignments work correctly
- Test edge cases and error handling
- Update documentation

### **Files Requiring Changes:**

#### **Major Rewrites (8-10 files):**
- `useInvitations.ts` - Remove `useOrganization()`, add custom logic
- `InvitationForm.tsx` - Change to custom invitation flow
- `/convex/agencies.ts` - Custom agency management functions
- `/convex/agencyInvitations.ts` - New team invitation system
- Webhook handler - Remove organization event processing

#### **Minor Updates (15-20 files):**
- Remove `useOrganization()` imports
- Update `agencyId` references to use custom IDs
- Agency dashboard components
- Team management interfaces

#### **No Changes Needed (80+ files):**
- All authentication flows (login/signup/logout)
- Client invitation system (already custom)
- Project, task, messaging, invoice systems
- User management and profiles
- Subscription and billing (mostly unchanged)

---

## Recommendation

This migration is **feasible and reasonable** - much more so than full Clerk replacement. You'd essentially be extending your successful client invitation pattern to team members, which would create a unified, professional invitation experience across your entire platform.

The effort-to-benefit ratio is good, especially if you value consistency and control over the team management experience.