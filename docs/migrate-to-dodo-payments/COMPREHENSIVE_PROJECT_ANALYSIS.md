# OneClient Project: Comprehensive Analysis for Dodo Payments Migration

**Date:** August 31, 2025  
**Purpose:** Complete technical analysis of the OneClient project to understand all systems and dependencies before migrating from Polar to Dodo Payments

## Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture Analysis](#architecture-analysis)
4. [Database Schema & Data Models](#database-schema--data-models)
5. [Authentication & Authorization System](#authentication--authorization-system)
6. [Current Payment Integration (Polar)](#current-payment-integration-polar)
7. [Subscription & Billing Logic](#subscription--billing-logic)
8. [API Routes & Webhooks](#api-routes--webhooks)
9. [Frontend Components & User Flows](#frontend-components--user-flows)
10. [Environment Configuration](#environment-configuration)
11. [Migration Impact Assessment](#migration-impact-assessment)
12. [Migration Strategy](#migration-strategy)

---

## 1. Project Overview

**OneClient** is a comprehensive client management and project collaboration platform designed for freelancers, agencies, and teams. It provides:

- **Multi-role support**: Freelancers, Agency Owners, Agency Members, and Clients
- **Project management**: Tasks, assignments, progress tracking
- **Client communication**: Messaging system, file sharing
- **Invoice management**: Generation, tracking, payments
- **Team collaboration**: Agency workspace, member invitations
- **Subscription-based billing**: Multiple tier plans via Polar payments

### Core Business Logic

The application operates on a role-based access model:
- **Freelancers**: Individual users managing their own clients (up to 10)
- **Agency Owners**: Create agencies, invite team members, manage larger client bases
- **Agency Members**: Work within agencies, assigned to specific projects
- **Clients**: Access project information, communicate with teams

---

## 2. Technology Stack

### Frontend
- **Framework**: Next.js 15.3.0 with App Router
- **React**: 19.0.0 with TypeScript
- **Styling**: Tailwind CSS 4.0 with custom components
- **UI Components**: Radix UI primitives with shadcn/ui
- **Animations**: Framer Motion 12.7.4
- **Forms**: React Hook Form with Zod validation
- **State Management**: React Query (@tanstack/react-query)

### Backend & Database
- **Backend**: Convex (real-time serverless backend)
- **Database**: Convex integrated database
- **Schema**: TypeScript-defined with automatic API generation
- **Real-time**: Built-in subscriptions and live updates

### Authentication
- **Provider**: Clerk (6.27.1)
- **Features**: Social login, JWT tokens, organization management
- **Integration**: JWT template for Convex authentication

### Payments (Current)
- **Provider**: Polar (@polar-sh/sdk 0.34.11)
- **Environment**: Sandbox mode
- **Features**: Subscription management, webhooks, checkout

### Additional Services
- **Email**: Resend for transactional emails
- **File Storage**: Convex integrated file storage
- **Deployment**: Vercel (inferred from Next.js setup)

---

## 3. Architecture Analysis

### Application Architecture
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Next.js App   │────│  Clerk Auth      │    │   Convex DB     │
│   (Frontend)    │    │  (Authentication)│    │   (Backend)     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  API Routes     │────│  Webhook Handlers│────│  Polar Payments │
│  (/api/...)     │    │  (Clerk/Polar)   │    │  (Current)      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Data Flow Architecture

#### User Registration & Subscription Flow
1. **User signs up** → Clerk creates user account
2. **Clerk webhook** → Syncs user to Convex (no role initially)
3. **User chooses plan** → Frontend calls `/api/checkout/polar`
4. **Polar checkout** → User completes payment
5. **Polar webhook** → Processes subscription, assigns role, updates database
6. **User redirected** → Dashboard based on role

#### Role-based Routing
```
/dashboard (router) 
├── /freelancer/* (businessRole: 'freelancer')
├── /agency-owner/* (businessRole: 'agency_owner')
├── /agency-member/* (businessRole: 'agency_member')
└── /client/* (businessRole: 'client')
```

### File Structure Analysis
```
src/
├── app/                     # Next.js App Router
│   ├── api/                # API endpoints
│   │   ├── checkout/polar/ # Payment checkout
│   │   ├── sync-user/      # User synchronization
│   │   └── webhooks/       # Webhook handlers
│   ├── [role-based-routes]/ # Protected role routes
│   ├── subscribe/          # Pricing page
│   └── dashboard/          # Role router
├── components/             # React components
│   ├── landing/           # Marketing components
│   ├── ui/               # shadcn/ui components
│   └── shared/           # Shared layouts
├── hooks/                # Custom React hooks
├── lib/                  # Utility libraries
└── types/               # TypeScript definitions

convex/
├── schema.ts           # Database schema
├── users.ts           # User management
├── polarWebhooks.ts   # Payment webhooks
├── polarSubscriptions.ts # Subscription queries
└── [business-logic]/ # Various business functions
```

---

## 4. Database Schema & Data Models

### Core Tables

#### `users` Table
```typescript
{
  clerkId: string,              // Primary identifier from Clerk
  email: string,
  name?: string,
  avatar?: string,
  businessRole?: 'agency_owner' | 'agency_member' | 'freelancer' | 'client',
  
  // Legacy fields (being phased out)
  agencyId?: string,           // Clerk organization ID
  
  // New custom agency system
  customAgencyId?: string,     // Custom agency ID
  
  // Invitation tracking
  invitedByUserId?: string,
  invitedByAgencyId?: string,
  
  // Profile data
  company?: string,
  jobTitle?: string,
  bio?: string,
  location?: string,
  phone?: string,
  
  // Settings
  notificationSettings?: object,
  uiPreferences?: object,
  
  // Polar subscription references
  polarCustomerId?: string,
  subscriptionId?: Id<"polarSubscriptions">,
  planType?: 'freelancer' | 'team_small' | 'team_large',
  subscriptionStatus?: string,
  
  createdAt: number,
  updatedAt: number
}
```

#### `polarSubscriptions` Table (TARGET FOR MIGRATION)
```typescript
{
  polarSubscriptionId: string,    // Polar's subscription ID
  polarCustomerId: string,        // Polar's customer ID  
  ownerId: string,               // OneClient user ID (clerkId)
  organizationId?: string,        // OneClient agency ID
  planType: 'freelancer' | 'team_small' | 'team_large',
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete',
  currentPeriodStart: number,
  currentPeriodEnd: number,
  trialEnd?: number,
  cancelAtPeriodEnd: boolean,
  createdAt: number,
  updatedAt: number
}
```

#### Agency Management Tables
```typescript
// agencies
{
  id?: string,              // Custom agency ID
  clerkOrgId?: string,      // Legacy Clerk org ID
  name: string,
  ownerId: string,          // Owner's Clerk user ID
  settings?: object,
  createdAt: number
}

// agencyMemberships
{
  agencyId: string,         // Custom agency ID
  userId: string,           // Clerk user ID
  role: 'owner' | 'member',
  invitedAt?: number,
  joinedAt: number,
  invitedBy?: string
}

// agencyInvitations
{
  agencyId: string,
  email: string,
  name?: string,
  inviterUserId: string,
  token: string,
  role: 'member',
  status: 'pending' | 'accepted' | 'expired' | 'cancelled',
  personalMessage?: string,
  expiresAt: number,
  createdAt: number,
  acceptedAt?: number
}
```

#### Client Management Tables
```typescript
// clients
{
  clerkId?: string,           // Client's Clerk ID (after invitation accepted)
  email?: string,             // For pending clients
  name?: string,
  phone?: string,
  assignedToId: string,       // Agency/Freelancer Clerk ID
  assignedMemberId?: string,  // Specific team member
  status: 'active' | 'inactive' | 'lead' | 'pending',
  invitationToken?: string,
  assignedAt: number
}

// clientInvitations
{
  name?: string,
  email: string,
  phone?: string,
  inviterUserId: string,      // Agency owner/freelancer
  inviterAgencyId?: string,   // Agency ID if from agency
  token: string,
  personalMessage?: string,
  status: 'pending' | 'accepted' | 'expired' | 'cancelled',
  expiresAt: number,
  createdAt: number,
  acceptedAt?: number
}
```

#### Project & Task Management
```typescript
// projects
{
  title: string,
  description?: string,
  clientId: string,           // Reference to users table
  agencyId?: string,          // Reference to agencies
  ownerId: string,            // Project owner
  status: 'planned' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled',
  priority?: 'low' | 'medium' | 'high' | 'urgent',
  startDate?: number,
  dueDate?: number,
  completedAt?: number,
  progress: number,           // 0-100
  budget?: number,
  createdAt: number,
  updatedAt: number
}

// tasks
{
  projectId: Id<"projects">,
  title: string,
  description?: string,
  assignedTo?: string,
  assignedBy?: string,
  status: 'todo' | 'in_progress' | 'completed' | 'blocked' | 'review',
  priority: 'low' | 'medium' | 'high',
  dueDate?: number,
  completedAt?: number,
  estimatedHours?: number,
  actualHours?: number,
  order: number,
  createdAt: number,
  updatedAt: number
}
```

#### Invoice Management
```typescript
// invoices
{
  number: string,             // Auto-generated: INV-YYYY-NNNN
  clientId: string,           // Reference to users (client)
  projectId?: Id<"projects">, // Optional project link
  createdBy: string,          // Creator user ID
  agencyId?: string,          // For agency invoices
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'canceled',
  issueDate: number,
  dueDate: number,
  paidDate?: number,
  subtotal: number,
  taxRate?: number,
  taxAmount?: number,
  discount?: number,
  total: number,
  currency: string,
  notes?: string,
  termsAndConditions?: string,
  createdAt: number,
  updatedAt: number
}

// invoicePayments
{
  invoiceId: Id<"invoices">,
  amount: number,
  paymentDate: number,
  paymentMethod: string,      // "stripe", "paypal", "bank_transfer", "check"
  transactionId?: string,
  status: 'pending' | 'completed' | 'failed' | 'refunded',
  stripePaymentIntentId?: string,  // External payment processor refs
  paypalOrderId?: string,
  createdAt: number,
  updatedAt: number
}
```

#### Messaging System
```typescript
// conversations
{
  type: 'direct' | 'project_group',
  participants: string[],     // Array of user IDs
  projectId?: Id<"projects">, // For project groups
  createdBy: string,
  lastMessage?: string,
  lastMessageAt?: number,
  createdAt: number,
  updatedAt: number
}

// messages
{
  conversationId: Id<"conversations">,
  senderId: string,
  content: string,
  timestamp: number,
  editedAt?: number,
  isDeleted: boolean
}
```

---

## 5. Authentication & Authorization System

### Clerk Integration

#### Configuration
```typescript
// Environment variables
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...
CLERK_JWT_ISSUER_DOMAIN=https://neat-hamster-66.clerk.accounts.dev
NEXT_PUBLIC_CLERK_JWT_TEMPLATE_NAME=convex

// JWT template name for Convex integration
```

#### Authentication Flow
1. **User Registration/Login** → Clerk handles auth flow
2. **JWT Token Generation** → Clerk creates JWT with `convex` template
3. **Convex Authentication** → JWT validated via `auth.config.ts`
4. **Role-based Access** → Routes protected by business role

#### User Synchronization
```typescript
// Webhook: /api/webhooks/clerk/route.ts
// Events: user.created, user.updated
// Sync to: convex/users table
// Logic: Handles invitations, role assignments
```

### Role-Based Authorization

#### Business Roles
- `freelancer`: Individual practitioners (up to 10 clients)
- `agency_owner`: Create/manage agencies, invite team members  
- `agency_member`: Work within agencies on assigned projects
- `client`: Access assigned projects and communicate

#### Access Control
```typescript
// Hook: useUserRole()
// Returns: { role, loading, hasRole, isPaid, hasAccess, hasAgency }
// Used in: Route protection, UI rendering, feature access
```

#### Route Protection
```typescript
// Middleware: src/middleware.ts
// Public routes: /, /sign-in, /sign-up, /api/webhooks, /invite/*
// Protected: All other routes require authentication
// Role routing: /dashboard → redirects based on businessRole
```

---

## 6. Current Payment Integration (Polar)

### Polar SDK Integration

#### Configuration
```typescript
// lib/polar.ts
import { Polar } from "@polar-sh/sdk";

const polar = new Polar({
  server: process.env.POLAR_ENVIRONMENT === 'sandbox' ? 'sandbox' : 'production',
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
});
```

#### Environment Variables
```bash
POLAR_ENVIRONMENT=sandbox
POLAR_ACCESS_TOKEN=polar_oat_R3orSMidmKt6Cvpqtg0VnKfo37rtR4XZXOE4T3Z2CPe
POLAR_WEBHOOK_SECRET=polar_whs_5pSSHcX2R45EiDPjwKYPNCEarQpAiApgS0ySi10M3Yy
POLAR_ORGANIZATION_ID=83a59c29-0fb1-4183-a48d-37b89405b269
NEXT_PUBLIC_POLAR_ORG_SLUG=oneclient
```

### Pricing Plans Configuration

#### Plan Structure
```typescript
// lib/polar-config.ts
export const POLAR_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyPriceId: "9f810ea5-30e6-4f96-9737-f1b2bcea59cd",
    yearlyPriceId: "15a23a55-8249-4f48-8b24-821b56328a90",
    clientLimit: 10,
    userLimit: 1,
    features: [...]
  },
  team_small: {
    name: "Team Small", 
    monthlyPrice: 79,
    yearlyPrice: 790,
    monthlyPriceId: "014f1b14-954a-4578-9c7d-7866f6e1d0f4",
    yearlyPriceId: "79bf3df6-4f90-48a7-9a1d-66851934b661",
    clientLimit: 75,
    userLimit: 5,
    features: [...]
  },
  team_large: {
    name: "Team Large",
    monthlyPrice: 149,
    yearlyPrice: 1490,
    monthlyPriceId: "55e39ced-9899-4bbb-ae4b-133378b77935",
    yearlyPriceId: "8986b4bc-1b8a-4df7-9dbd-491603919b0b",
    clientLimit: 150,
    userLimit: 10,
    features: [...]
  }
}
```

### Checkout Process

#### API Endpoint
```typescript
// /api/checkout/polar/route.ts
export async function POST(req: Request) {
  const { userId } = await auth();
  const { priceId, planType } = await req.json();

  const checkoutSession = await polar.checkouts.create({
    products: [priceId],
    successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success&setup=complete`,
    cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?checkout=cancelled`,
    metadata: {
      owner_id: userId,
      plan_type: planType,
    },
  });

  return NextResponse.json({ 
    checkoutUrl: checkoutSession.url,
    checkoutId: checkoutSession.id 
  });
}
```

#### Frontend Integration
```typescript
// components/landing/PricingSection.tsx
const handleCheckout = async (planType, billing) => {
  const priceId = getPriceId(planType, billing);
  
  const response = await fetch('/api/checkout/polar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ priceId, planType }),
  });

  const data = await response.json();
  if (data.checkoutUrl) {
    window.location.href = data.checkoutUrl; // Redirect to Polar
  }
};
```

---

## 7. Subscription & Billing Logic

### Webhook Processing

#### Polar Webhook Handler
```typescript
// /api/webhooks/polar/route.ts
export async function POST(req: Request) {
  // 1. Verify webhook signature using Polar SDK
  const event = validateEvent(body, headers, POLAR_WEBHOOK_SECRET);
  
  // 2. Process event via Convex
  const result = await callConvexMutation('polarWebhooks.processWebhookEvent', {
    eventType: event.type,
    eventId: `webhook_${Date.now()}`,
    eventData: event,
  });
  
  return NextResponse.json({ received: true, processed: true, result });
}
```

#### Convex Webhook Processor
```typescript
// convex/polarWebhooks.ts
export const processWebhookEvent = mutation({
  handler: async (ctx, args) => {
    switch (args.eventType) {
      case 'subscription.created':
        return await handleSubscriptionCreated(ctx, args.eventData);
      case 'subscription.active':
        return await handleSubscriptionActive(ctx, args.eventData);
      case 'subscription.updated':
        return await handleSubscriptionUpdated(ctx, args.eventData);
      case 'subscription.cancelled':
      case 'subscription.canceled':
        return await handleSubscriptionCancelled(ctx, args.eventData);
      // ... other events
    }
  },
});
```

### Subscription Creation Flow

#### Key Logic
```typescript
async function handleSubscriptionCreated(ctx: MutationCtx, data: any) {
  // 1. Extract customer information
  const customerId = data.customerId;
  const customerEmail = data.customer?.email;
  const priceId = data.prices?.[0]?.id || data.price_id || data.price?.id;
  
  // 2. Determine plan type from price ID mapping
  const planType = getPlanTypeFromPriceId(priceId);
  
  // 3. Find user by metadata owner_id or email lookup
  let ownerId = data.metadata?.owner_id || 'unknown';
  if (ownerId === 'unknown' && customerEmail) {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", customerEmail))
      .first();
    if (user) ownerId = user.clerkId;
  }
  
  // 4. Create subscription record
  const subscriptionId = await ctx.db.insert("polarSubscriptions", {
    polarSubscriptionId: data.id,
    polarCustomerId: data.customerId,
    ownerId: ownerId,
    planType: planType,
    status: data.status,
    currentPeriodStart: new Date(data.currentPeriodStart).getTime(),
    currentPeriodEnd: new Date(data.currentPeriodEnd).getTime(),
    cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });

  // 5. Assign business role to user
  if (ownerId !== 'unknown') {
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';
    await assignUserRole(ctx, ownerId, userRole, planType, subscriptionId);
  }

  return { status: 'processed', subscriptionId, action: 'created' };
}
```

### Role Assignment Logic

```typescript
async function assignUserRole(ctx, userId, role, planType, subscriptionId) {
  const existingUser = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
    .first();

  if (existingUser) {
    await ctx.db.patch(existingUser._id, {
      businessRole: role, // 'freelancer' | 'agency_owner'
      planType: planType, // 'freelancer' | 'team_small' | 'team_large'
      subscriptionId: subscriptionId,
      updatedAt: Date.now(),
    });
    return { success: true, userId: existingUser._id };
  } else {
    // User will be synced with role when they next sign in
    return { success: false, reason: 'User not found in database' };
  }
}
```

### Plan Type Mapping

```typescript
// Price ID to Plan Type mapping
const PRICE_TO_PLAN_MAP = {
  // Freelancer plans
  '9f810ea5-30e6-4f96-9737-f1b2bcea59cd': 'freelancer', // monthly (product ID)
  '15a23a55-8249-4f48-8b24-821b56328a90': 'freelancer', // yearly (product ID)
  'ae0415b6-6226-4b00-9de7-7707d2508545': 'freelancer', // monthly (actual price ID)
  
  // Team Small plans  
  '014f1b14-954a-4578-9c7d-7866f6e1d0f4': 'team_small', // monthly (product ID)
  'ee03e2ff-53a0-4d5c-954b-942f667cef56': 'team_small', // monthly (actual price ID)
  '79bf3df6-4f90-48a7-9a1d-66851934b661': 'team_small', // yearly
  
  // Team Large plans
  '55e39ced-9899-4bbb-ae4b-133378b77935': 'team_large', // monthly
  '8986b4bc-1b8a-4df7-9dbd-491603919b0b': 'team_large', // yearly
};

function getPlanTypeFromPriceId(priceId: string): string {
  return PRICE_TO_PLAN_MAP[priceId] || 'freelancer';
}
```

---

## 8. API Routes & Webhooks

### API Route Structure

```
src/app/api/
├── checkout/
│   └── polar/
│       └── route.ts          # Create Polar checkout sessions
├── sync-user/
│   └── route.ts              # Manual user synchronization
└── webhooks/
    ├── clerk/
    │   └── route.ts          # Clerk user events
    └── polar/
        └── route.ts          # Polar payment events
```

### Webhook Handlers

#### Clerk Webhooks (`/api/webhooks/clerk/route.ts`)
```typescript
// Handles: user.created, user.updated
// Purpose: Sync Clerk users to Convex database
// Logic:
//   1. Verify webhook signature (svix)
//   2. Check for existing user
//   3. Check for pending invitations (client/team)
//   4. Create/update user with appropriate role
//   5. Handle agency membership if team invitation
```

#### Polar Webhooks (`/api/webhooks/polar/route.ts`)
```typescript
// Handles: subscription.*, customer.*, order.*, checkout.*
// Purpose: Process payment events and manage subscriptions
// Logic:
//   1. Verify webhook signature (Polar SDK)
//   2. Route to Convex mutation handler
//   3. Process business logic based on event type
//   4. Update database and assign user roles
```

### User Synchronization

#### Manual Sync (`/api/sync-user/route.ts`)
```typescript
// Purpose: Force sync current user from Clerk to Convex
// Used: During development, troubleshooting
// Logic:
//   1. Get current user from Clerk
//   2. Check if exists in Convex
//   3. Create/update user record
//   4. Return sync status
```

### Convex HTTP Client Integration

```typescript
// Pattern used in API routes for calling Convex
const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

// Query example
const user = await convex.query(api.users.getUserByClerkId, { clerkId: userId });

// Mutation example  
const result = await convex.mutation(api.users.syncUserFromClerk, userdata);
```

---

## 9. Frontend Components & User Flows

### Component Architecture

#### Layout Components
```
src/components/
├── shared/layouts/
│   ├── dashboard-layout.tsx   # Main dashboard shell
│   └── sidebar.tsx           # Navigation sidebar
├── landing/
│   ├── PricingSection.tsx    # Subscription plans UI
│   ├── HeroSection.tsx       # Landing page hero
│   └── FeatureSection.tsx    # Feature showcase
└── ui/                       # shadcn/ui components
    ├── button.tsx
    ├── card.tsx
    ├── dialog.tsx
    └── [other-ui-components]
```

### User Flow Analysis

#### Registration & Subscription Flow
```
1. User visits landing page (/)
2. Clicks "Get Started" → /sign-up (Clerk)
3. Completes registration → Clerk webhook triggers
4. Redirected to /dashboard → No role, redirected to /subscribe  
5. Selects plan → PricingSection.tsx
6. handleCheckout() → /api/checkout/polar
7. Redirected to Polar checkout
8. Completes payment → Polar webhook triggers
9. Subscription created → Role assigned
10. Redirected to /dashboard?checkout=success
11. Role detected → Redirected to role-specific dashboard
```

#### Pricing Section Component
```typescript
// Key features:
// - Monthly/Yearly toggle with animated pricing
// - Dynamic team size selection (Small/Large)
// - Integrated checkout handling
// - Loading states during checkout process
// - Responsive design with Framer Motion animations

const handleCheckout = async (planType, billing) => {
  const priceId = getPriceId(planType, billing);
  setLoading(priceId);
  
  try {
    const response = await fetch('/api/checkout/polar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, planType }),
    });

    const data = await response.json();
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl; // External redirect
    }
  } catch (error) {
    // Error handling
  } finally {
    setLoading(null);
  }
};
```

### Role-Based Dashboard Routing

#### Dashboard Router (`/dashboard/page.tsx`)
```typescript
const DashboardContent = () => {
  const { role, loading, hasAgency } = useUserRole();
  
  useEffect(() => {
    if (loading) return;

    if (role === 'freelancer') {
      router.push('/freelancer/dashboard');
    } else if (role === 'agency_owner') {
      if (!hasAgency) {
        router.push('/create-agency');
      } else {
        router.push('/agency-owner/dashboard');
      }
    } else if (role === 'agency_member') {
      router.push('/agency-member/dashboard');
    } else if (role === 'client') {
      router.push('/client/dashboard');
    } else {
      // No role - redirect to subscription
      if (isPostCheckout && retryCount < 5) {
        // Wait for webhook processing after successful payment
        setTimeout(() => setRetryCount(prev => prev + 1), 3000);
        return;
      }
      router.push('/subscribe');
    }
  }, [role, loading, hasAgency]);
};
```

#### Post-Checkout Retry Logic
```typescript
// Handles delay between payment completion and webhook processing
// Retries role check up to 5 times with 3-second intervals
// Accounts for potential webhook processing delays
```

### User Role Hook (`useUserRole`)

```typescript
export function useUserRole() {
  const { user, isLoaded } = useUser(); // Clerk
  const convexUser = useQuery(api.users.getCurrentUser); // Convex
  
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  
  const loading = !isLoaded || convexUser === undefined;
  const role = convexUser?.businessRole || null;
  const hasRole = !!role;
  const hasAccess = role === 'freelancer' || role === 'agency_owner' || role === 'agency_member' || role === 'client';
  const isPaid = hasAccess;
  
  // For agency owners, check if they have an agency
  const hasAgency = role === 'agency_owner' ? !!userMembership?.agency : true;
  
  return { role, loading, hasRole, isPaid, hasAccess, hasAgency };
}
```

---

## 10. Environment Configuration

### Current Environment Variables

```bash
# Convex Backend
CONVEX_DEPLOYMENT=dev:canny-bird-772
NEXT_PUBLIC_CONVEX_URL=https://canny-bird-772.convex.cloud

# Clerk Authentication  
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_bmVhdC1oYW1zdGVyLTY2LmNsZXJrLmFjY291bnRzLmRldiQ
CLERK_SECRET_KEY=sk_test_39R668PQCe7qvMm0Y1zZc0Ffqj5jF6dPjI8TI2eswc
CLERK_WEBHOOK_SECRET=whsec_3i492glv3GMDzwXxtNXUtfS4x5T6qitA
CLERK_JWT_ISSUER_DOMAIN=https://neat-hamster-66.clerk.accounts.dev
NEXT_PUBLIC_CLERK_JWT_TEMPLATE_NAME=convex

# Clerk URLs
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# Email Service
RESEND_API_KEY=re_F2DwGHgK_Diu4poSof9X2E2DjdTVuwYcZ
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Polar Payments (CURRENT - TO BE REPLACED)
POLAR_ENVIRONMENT=sandbox
POLAR_ACCESS_TOKEN=polar_oat_R3orSMidmKt6Cvpqtg0VnKfo37rtR4XZXOE4T3Z2CPe
POLAR_WEBHOOK_SECRET=polar_whs_5pSSHcX2R45EiDPjwKYPNCEarQpAiApgS0ySi10M3Yy
POLAR_ORGANIZATION_ID=83a59c29-0fb1-4183-a48d-37b89405b269
NEXT_PUBLIC_POLAR_ORG_SLUG=oneclient

# Polar Price IDs (PUBLIC - NEED DODO EQUIVALENTS)
NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID=9f810ea5-30e6-4f96-9737-f1b2bcea59cd
NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID=15a23a55-8249-4f48-8b24-821b56328a90
NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID=014f1b14-954a-4578-9c7d-7866f6e1d0f4
NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID=79bf3df6-4f90-48a7-9a1d-66851934b661
NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID=55e39ced-9899-4bbb-ae4b-133378b77935
NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID=8986b4bc-1b8a-4df7-9dbd-491603919b0b
```

### Dependencies to Update

#### Package.json Dependencies
```json
{
  "@polar-sh/nextjs": "^0.4.4",      // REMOVE
  "@polar-sh/sdk": "^0.34.11",       // REMOVE
  // ADD DODO PAYMENTS DEPENDENCIES
}
```

---

## 11. Migration Impact Assessment

### High Impact Areas (Critical Changes Required)

#### 1. Payment Checkout Flow
- **File**: `/api/checkout/polar/route.ts`
- **Impact**: Complete replacement needed
- **Dependencies**: 
  - `@polar-sh/sdk` → Dodo SDK
  - Price ID mappings
  - Checkout session creation
  - Success/cancel URL handling

#### 2. Webhook Processing
- **File**: `/api/webhooks/polar/route.ts`
- **Impact**: Complete replacement needed
- **Dependencies**:
  - Webhook signature verification
  - Event type mapping
  - Payload structure differences

#### 3. Subscription Data Model
- **File**: `convex/schema.ts` (polarSubscriptions table)
- **Impact**: Schema migration required
- **Changes Needed**:
  - Rename `polarSubscriptions` → `dodoSubscriptions`
  - Update field names to match Dodo's structure
  - Migrate existing subscription data

#### 4. Webhook Event Handlers
- **File**: `convex/polarWebhooks.ts`
- **Impact**: Logic adaptation required
- **Changes Needed**:
  - Event type mapping (Polar → Dodo)
  - Payload field mapping
  - Error handling differences

### Medium Impact Areas (Moderate Changes Required)

#### 1. Price Configuration  
- **File**: `lib/polar-config.ts`
- **Impact**: Configuration update
- **Changes Needed**:
  - Replace Polar price IDs with Dodo equivalents
  - Update plan structure if needed
  - Environment variables updates

#### 2. Frontend Pricing Component
- **File**: `components/landing/PricingSection.tsx`
- **Impact**: Integration update
- **Changes Needed**:
  - Update API endpoint calls
  - Handle different checkout flow if needed
  - Update loading states and error handling

#### 3. User Role Hook Dependencies
- **File**: `hooks/useUserRole.ts`
- **Impact**: Indirect dependency updates
- **Changes Needed**:
  - Update subscription status checks
  - Handle new subscription data structure

### Low Impact Areas (Minimal Changes Required)

#### 1. Authentication System
- **Impact**: No changes needed
- **Reason**: Clerk integration independent of payment provider

#### 2. User Management
- **Impact**: Minimal changes needed
- **Reason**: Role assignment logic mostly independent of payment provider

#### 3. Project/Task Management
- **Impact**: No changes needed
- **Reason**: Business logic independent of payment system

#### 4. Client Communication
- **Impact**: No changes needed  
- **Reason**: Messaging system independent of payments

### Data Migration Requirements

#### 1. Subscription Data Migration
```sql
-- Need to migrate existing polarSubscriptions to dodoSubscriptions
-- Map Polar subscription IDs to Dodo equivalents
-- Preserve user roles and access permissions
-- Handle active subscriptions during migration
```

#### 2. User Role Preservation
```sql
-- Ensure no users lose access during migration
-- Maintain subscription status and billing periods
-- Preserve plan type mappings
```

---

## 12. Migration Strategy

### Phase 1: Environment Setup & Preparation

#### 1. Dodo Payments Setup
- [ ] Create Dodo Payments account
- [ ] Set up sandbox/test environment
- [ ] Generate API keys and webhook secrets
- [ ] Configure products and pricing plans
- [ ] Map price IDs to existing plan structure

#### 2. Development Environment Preparation
- [ ] Install Dodo Payments SDK/dependencies
- [ ] Update environment variables
- [ ] Create backup of current configuration
- [ ] Set up testing webhooks endpoint

### Phase 2: Backend Migration

#### 1. Database Schema Updates
- [ ] Create `dodoSubscriptions` table
- [ ] Update user references to new subscription table
- [ ] Create migration script for existing subscriptions
- [ ] Test schema changes in development

#### 2. Webhook Integration
- [ ] Create `/api/webhooks/dodo/route.ts`
- [ ] Implement webhook signature verification
- [ ] Create `convex/dodoWebhooks.ts` handlers
- [ ] Map Dodo events to existing business logic
- [ ] Test webhook processing with Dodo test events

#### 3. Checkout Integration
- [ ] Create `/api/checkout/dodo/route.ts`
- [ ] Implement checkout session creation
- [ ] Update success/cancel URL handling
- [ ] Test checkout flow in sandbox environment

### Phase 3: Frontend Updates

#### 1. Configuration Updates
- [ ] Update `lib/dodo-config.ts` (replace polar-config.ts)
- [ ] Update price ID mappings
- [ ] Update plan configurations

#### 2. Component Updates
- [ ] Update `PricingSection.tsx` checkout integration
- [ ] Update API endpoint calls
- [ ] Test user flow from pricing to completion
- [ ] Update loading states and error handling

### Phase 4: Testing & Validation

#### 1. Integration Testing
- [ ] Test complete user registration → payment → role assignment flow
- [ ] Test webhook processing with various scenarios
- [ ] Test subscription management (cancel, update, etc.)
- [ ] Validate user role assignments and permissions

#### 2. Data Migration Testing
- [ ] Test subscription data migration
- [ ] Validate user access preservation
- [ ] Test edge cases and error scenarios

### Phase 5: Production Migration

#### 1. Pre-Migration Preparation
- [ ] Schedule maintenance window
- [ ] Prepare rollback plan
- [ ] Set up monitoring for new system
- [ ] Notify users of temporary service interruption

#### 2. Migration Execution
- [ ] Deploy new code with feature flags
- [ ] Migrate subscription data
- [ ] Switch webhook endpoints
- [ ] Update DNS/routing if needed
- [ ] Monitor system health and user access

#### 3. Post-Migration Validation
- [ ] Verify all existing users retain access
- [ ] Test new subscriptions work correctly
- [ ] Monitor webhook processing
- [ ] Address any issues immediately

### Phase 6: Cleanup

#### 1. Code Cleanup
- [ ] Remove Polar dependencies
- [ ] Clean up old webhook handlers
- [ ] Remove unused environment variables
- [ ] Update documentation

#### 2. Monitoring & Optimization
- [ ] Monitor payment processing success rates
- [ ] Track user conversion and retention
- [ ] Optimize checkout flow based on data
- [ ] Plan for future feature enhancements

---

## Risk Assessment & Mitigation

### High Risk Items
1. **Payment Processing Interruption**: Deploy with feature flags, maintain parallel systems during migration
2. **Data Loss During Migration**: Comprehensive backup and rollback procedures
3. **User Access Loss**: Validate role assignments before and after migration
4. **Webhook Processing Failures**: Implement robust error handling and retry logic

### Mitigation Strategies
1. **Blue-Green Deployment**: Maintain both systems during migration
2. **Feature Flags**: Enable gradual rollout and quick rollback capability
3. **Comprehensive Testing**: Test all user flows in staging environment
4. **Monitoring & Alerting**: Real-time monitoring of payment success rates
5. **Customer Communication**: Clear communication about scheduled maintenance

---

## Conclusion

The OneClient project is a sophisticated client management platform with a well-structured architecture built on modern technologies. The current Polar payments integration is deeply integrated but follows clean separation patterns that will facilitate migration to Dodo Payments.

The main migration effort will focus on:
1. **Payment processing** (checkout API and webhook handling)
2. **Database schema** (subscription data model)
3. **Configuration updates** (price IDs and environment variables)

The authentication system, core business logic, and user interface will require minimal changes, making this migration primarily a payment provider swap rather than a complete system overhaul.

**Estimated Migration Timeline**: 2-3 weeks with proper testing and validation phases.

**Key Success Factors**:
- Comprehensive testing in sandbox environment
- Gradual rollout with feature flags
- Robust monitoring and rollback procedures
- Clear user communication throughout the process

This analysis provides the foundation for a detailed migration plan and implementation strategy for transitioning from Polar to Dodo Payments while maintaining system reliability and user experience.