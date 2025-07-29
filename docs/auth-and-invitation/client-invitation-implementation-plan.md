# Client Invitation System Implementation Plan

## 🎯 Overview

This document outlines the implementation plan for the custom client invitation system in OneClient. Unlike agency member invitations which use Clerk's organization system, client invitations require a custom implementation since clients are customers, not team members.

## 🔄 Client Invitation Flow

### **High-Level Process:**
```
Agency Owner → Sends Invitation → Client Gets Email → Client Signs Up → Auto-linked to Agency
```

### **Detailed User Journey:**

#### **1. Agency Owner Perspective:**
- Navigate to clients section
- Click "Invite New Client" button
- Fill invitation form (email, company name, message)
- Send invitation
- Track pending invitations
- See when client accepts and joins

#### **2. Client Perspective:**
- Receive professional invitation email
- Click invitation link
- Land on custom signup page showing agency info
- Create account via Clerk
- Automatically get client role and agency relationship
- Access client dashboard immediately

---

## 📊 Technical Architecture

### **Database Schema Updates**

#### **New Table: clientInvitations**
```typescript
clientInvitations: defineTable({
  email: v.string(),
  inviterUserId: v.string(), // Agency owner/freelancer Clerk ID
  inviterAgencyId: v.optional(v.string()), // Agency Clerk org ID (if agency)
  token: v.string(), // Unique invitation token
  companyName: v.optional(v.string()),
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
  .index("by_status", ["status"])
```

#### **Update Existing: users table**
```typescript
// Add field to track client relationships
users: defineTable({
  // ... existing fields
  invitedByUserId: v.optional(v.string()), // Who invited this client
  invitedByAgencyId: v.optional(v.string()), // Which agency invited them
  // ... rest remains same
})
```

### **API Routes Needed**

#### **1. Send Client Invitation**
```typescript
// POST /api/invitations/client/send
{
  email: string,
  companyName?: string,
  personalMessage?: string
}
```

#### **2. Validate Invitation Token**
```typescript
// GET /api/invitations/client/validate?token=xxx
// Returns invitation details if valid
```

#### **3. Accept Invitation**
```typescript
// POST /api/invitations/client/accept
{
  token: string,
  clerkUserId: string // After user signs up
}
```

---

## 🔧 Implementation Steps

### **Phase 1: Backend Foundation**

#### **Step 1.1: Update Convex Schema**
- Add `clientInvitations` table to schema
- Update `users` table with invitation tracking
- Deploy schema changes

#### **Step 1.2: Create Convex Functions**
```typescript
// convex/clientInvitations.ts
export const sendClientInvitation = mutation({...})
export const validateInvitationToken = query({...})
export const acceptInvitation = mutation({...})
export const getPendingInvitations = query({...})
export const cancelInvitation = mutation({...})
```

#### **Step 1.3: Create API Routes**
- `/api/invitations/client/send` - Send invitation email
- `/api/invitations/client/validate` - Validate token
- `/api/invitations/client/accept` - Process acceptance

### **Phase 2: Email System**

#### **Step 2.1: Email Template**
Create professional invitation email template:
```html
Subject: You're invited to collaborate with [Agency Name]

Hi there,

[Agency Owner Name] from [Agency Name] has invited you to collaborate on upcoming projects.

[Personal Message if provided]

Click here to get started: [Invitation Link]

This invitation expires in 7 days.

Best regards,
The OneClient Team
```

#### **Step 2.2: Email Delivery**
Choose email service:
- **Option A**: Use Clerk's email system (if possible)
- **Option B**: Integrate with Resend/SendGrid
- **Option C**: Use Next.js built-in email

### **Phase 3: Frontend Components**

#### **Step 3.1: Invitation Form Component**
```typescript
// components/invitations/ClientInvitationForm.tsx
interface ClientInvitationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}
```

#### **Step 3.2: Pending Client Invitations**
```typescript
// components/invitations/PendingClientInvitations.tsx
// Shows list of pending client invitations
// Actions: Resend, Cancel, View details
```

#### **Step 3.3: Custom Signup Page**
```typescript
// app/invite/client/[token]/page.tsx
// Custom signup page for invited clients
// Shows agency info, invitation details
// Integrates with Clerk signup
```

### **Phase 4: Integration Points**

#### **Step 4.1: Agency Owner Dashboard**
- Add "Invite Client" button
- Show pending client invitations
- Client management section

#### **Step 4.2: Client Dashboard Update**
- Show which agency they belong to
- Display relationship info
- Appropriate permissions

#### **Step 4.3: Webhook Updates**
Update existing webhook to handle client signups:
```typescript
// Handle client user creation
case 'user.created':
  // Check if user signed up via invitation
  // Auto-assign relationships and roles
```

---

## 🎨 User Interface Design

### **Agency Owner Interface**

#### **1. Client Invitation Button**
```
[Invite New Client] button in clients section
```

#### **2. Invitation Form**
```
┌─────────────────────────────────────┐
│ Invite New Client                   │
├─────────────────────────────────────┤
│ Email Address: [________________]   │
│ Company Name:  [________________]   │
│ Personal Message: (optional)        │
│ [____________________________]     │
│ [____________________________]     │
│                                     │
│ [Cancel]  [Send Invitation]        │
└─────────────────────────────────────┘
```

#### **3. Pending Invitations List**
```
┌─────────────────────────────────────┐
│ Pending Client Invitations         │
├─────────────────────────────────────┤
│ 📧 john@company.com                │
│    Company ABC • Sent 2 days ago    │
│    [Resend] [Cancel]               │
├─────────────────────────────────────┤
│ 📧 sarah@startup.io                │
│    Startup Inc • Sent 5 days ago   │
│    [Resend] [Cancel]               │
└─────────────────────────────────────┘
```

### **Client Interface**

#### **1. Invitation Landing Page**
```
┌─────────────────────────────────────┐
│ Welcome to OneClient                │
├─────────────────────────────────────┤
│ You've been invited by:             │
│ 🏢 Design Agency Pro                │
│                                     │
│ "We're excited to work with you on  │
│ your upcoming project!"             │
│                                     │
│ [Create Account & Get Started]      │
│                                     │
│ Already have an account?            │
│ [Sign In Instead]                   │
└─────────────────────────────────────┘
```

---

## 🔒 Security Considerations

### **Token Security**
- Generate cryptographically secure tokens
- Set reasonable expiration (7 days)
- One-time use tokens
- Validate token before any operations

### **Email Validation**
- Validate email format
- Prevent duplicate invitations to same email
- Rate limiting on invitation sending

### **Authorization**
- Only agency owners/freelancers can send invitations
- Clients can only accept invitations meant for their email
- Proper role assignment validation

---

## 🧪 Testing Strategy

### **Unit Tests**
- Token generation and validation
- Email format validation
- Invitation expiry logic
- Role assignment logic

### **Integration Tests**
- Full invitation flow end-to-end
- Email delivery testing
- Database relationship creation
- Webhook processing

### **User Acceptance Testing**
- Agency owner can send invitations
- Clients receive and can accept invitations
- Proper dashboard access after acceptance
- Error handling for expired/invalid tokens

---

## 📈 Success Metrics

### **Functionality Metrics**
- ✅ Agency owners can send client invitations
- ✅ Clients can accept invitations successfully
- ✅ Proper role and relationship assignment
- ✅ Email delivery working reliably

### **User Experience Metrics**
- ✅ Invitation acceptance rate > 80%
- ✅ Time from invitation to acceptance < 24 hours
- ✅ Zero failed role assignments
- ✅ Smooth signup flow completion

---

## 🚀 Implementation Timeline

### **Week 1: Backend Foundation**
- Update Convex schema
- Create invitation functions
- Build API routes
- Basic email system

### **Week 2: Frontend Components**
- Invitation form component
- Pending invitations display
- Custom signup page
- Integration with existing UI

### **Week 3: Integration & Polish**
- Dashboard integration
- Webhook updates
- Error handling
- UI polish and testing

### **Week 4: Testing & Launch**
- Comprehensive testing
- Bug fixes
- Documentation updates
- Feature launch

---

## 🔄 Future Enhancements

### **Phase 2 Features**
- Bulk client invitations
- Invitation templates
- Custom branding in emails
- Invitation analytics

### **Advanced Features**
- Client invitation approval workflow
- Client onboarding checklist
- Integration with CRM systems
- Advanced client management

---

## 📝 Notes

### **Technical Decisions**
- **Why custom system?** Clients aren't organization members in Clerk
- **Why 7-day expiry?** Balances security with user convenience
- **Why email-based?** Standard practice for B2B invitations

### **Alternative Approaches Considered**
1. **Using Clerk organizations for clients** - Rejected (wrong conceptual model)
2. **SMS-based invitations** - Future enhancement
3. **No-signup client access** - Too insecure for client data

This implementation plan provides a complete roadmap for building a professional client invitation system that integrates seamlessly with the existing OneClient authentication architecture.