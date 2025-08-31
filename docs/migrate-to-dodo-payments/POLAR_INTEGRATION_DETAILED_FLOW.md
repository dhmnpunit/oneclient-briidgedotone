# Polar Integration: Complete Flow Analysis

**Date:** August 31, 2025  
**Purpose:** Extremely detailed documentation of the entire user journey from signup to dashboard access through Polar payment integration

## Table of Contents

1. [Flow Overview](#flow-overview)
2. [Phase 1: User Registration](#phase-1-user-registration)
3. [Phase 2: Initial User Sync](#phase-2-initial-user-sync)
4. [Phase 3: Subscription Selection](#phase-3-subscription-selection)
5. [Phase 4: Checkout Process](#phase-4-checkout-process)
6. [Phase 5: Payment Processing](#phase-5-payment-processing)
7. [Phase 6: Webhook Processing](#phase-6-webhook-processing)
8. [Phase 7: Role Assignment](#phase-7-role-assignment)
9. [Phase 8: Dashboard Access](#phase-8-dashboard-access)
10. [Error Handling & Edge Cases](#error-handling--edge-cases)
11. [Data Flow Diagrams](#data-flow-diagrams)
12. [Technical Implementation Details](#technical-implementation-details)

---

## Flow Overview

```mermaid
graph TD
    A[User Visits Site] --> B[Signs Up via Clerk]
    B --> C[Clerk Webhook Triggered]
    C --> D[User Created in Convex]
    D --> E[User Redirected to Dashboard]
    E --> F{Has Role?}
    F -->|No| G[Redirected to /subscribe]
    F -->|Yes| H[Role-based Dashboard]
    G --> I[Selects Plan]
    I --> J[Checkout via Polar]
    J --> K[Payment Completed]
    K --> L[Polar Webhook Triggered]
    L --> M[Subscription Created]
    M --> N[Role Assigned]
    N --> O[Access Granted]
    O --> P[Final Dashboard]
```

---

## Phase 1: User Registration

### Step 1.1: Landing Page Visit
**URL:** `/`  
**Component:** `src/app/page.tsx`

```typescript
// User lands on marketing page with CTA buttons
<Link href="/sign-up">Get Started</Link>
```

### Step 1.2: Registration Initiation
**URL:** `/sign-up`  
**Component:** `src/app/sign-up/[[...sign-up]]/page.tsx`  
**Provider:** Clerk

```typescript
import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return <SignUp />;
}
```

### Step 1.3: Clerk Registration Process
**Actions performed by Clerk:**
1. Collects user information (email, password, name)
2. Sends verification email
3. User verifies email
4. Creates Clerk user account
5. Generates unique `clerkId` (e.g., `user_2abc123def456`)
6. Issues JWT token with `convex` template
7. Sets session cookies

**Data collected:**
```json
{
  "id": "user_2abc123def456",
  "email_addresses": [
    {
      "email_address": "user@example.com",
      "verification": { "status": "verified" }
    }
  ],
  "first_name": "John",
  "last_name": "Doe",
  "image_url": "https://img.clerk.com/...",
  "created_at": 1693526400000,
  "updated_at": 1693526400000
}
```

### Step 1.4: Clerk Webhook Trigger
**Webhook Event:** `user.created`  
**Endpoint:** POST `/api/webhooks/clerk`  
**Headers:**
```
svix-id: msg_123abc
svix-timestamp: 1693526400
svix-signature: v1,signature_hash_here
```

---

## Phase 2: Initial User Sync

### Step 2.1: Webhook Receipt & Verification
**File:** `src/app/api/webhooks/clerk/route.ts`

```typescript
export async function POST(req: NextRequest) {
  // 1. Extract headers for verification
  const headerPayload = await headers();
  const svixId = headerPayload.get('svix-id');
  const svixTimestamp = headerPayload.get('svix-timestamp');
  const svixSignature = headerPayload.get('svix-signature');

  // 2. Verify webhook authenticity
  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);
  const evt = wh.verify(body, {
    'svix-id': svixId,
    'svix-timestamp': svixTimestamp,
    'svix-signature': svixSignature,
  });

  // 3. Process user.created event
  if (evt.type === 'user.created') {
    await handleUserEvent(evt.data);
  }
}
```

### Step 2.2: User Creation in Convex
**Function:** `handleUserEvent()`

```typescript
async function handleUserEvent(userData: any) {
  const userEmail = userData.email_addresses?.[0]?.email_address || '';
  const userName = `${userData.first_name || ''} ${userData.last_name || ''}`.trim();
  
  console.log(`=== PROCESSING USER EVENT ===`);
  console.log(`Clerk ID: ${userData.id}`);
  console.log(`Email: ${userEmail}`);
  console.log(`Name: ${userName}`);

  // Check if user exists
  const existingUser = await convex.query(api.users.getUserByClerkId, {
    clerkId: userData.id
  });

  if (!existingUser) {
    // Create new user with NO ROLE
    const result = await convex.mutation(api.users.syncUserFromClerk, {
      clerkId: userData.id,
      email: userEmail,
      name: userName,
      avatar: userData.image_url,
      // NO businessRole - user must subscribe
    });
    
    console.log(`User ${userData.id} created successfully with ID: ${result} - NO role assigned`);
  }
}
```

### Step 2.3: Convex User Record Creation
**File:** `convex/users.ts`  
**Function:** `syncUserFromClerk`

```typescript
export const syncUserFromClerk = mutation({
  handler: async (ctx, args) => {
    const userData = {
      clerkId: args.clerkId,
      email: args.email || '',
      name: args.name,
      avatar: args.avatar,
      // NO businessRole yet
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const newUserId = await ctx.db.insert("users", userData);
    return newUserId;
  }
});
```

**Database Record Created:**
```json
{
  "_id": "jx7f3kl92...",
  "clerkId": "user_2abc123def456",
  "email": "user@example.com",
  "name": "John Doe",
  "avatar": "https://img.clerk.com/...",
  "businessRole": undefined,  // NO ROLE YET
  "createdAt": 1693526400000,
  "updatedAt": 1693526400000
}
```

### Step 2.4: Post-Registration Redirect
**Clerk Configuration:**
```typescript
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
```

User is automatically redirected to `/dashboard` after successful registration.

---

## Phase 3: Subscription Selection

### Step 3.1: Dashboard Role Check
**URL:** `/dashboard`  
**Component:** `src/app/dashboard/page.tsx`

```typescript
function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
      // NO ROLE FOUND - REDIRECT TO SUBSCRIBE
      router.push('/subscribe');
    }
  }, [role, loading, hasAgency, router]);
}
```

### Step 3.2: Role Detection Hook
**File:** `src/hooks/useUserRole.ts`

```typescript
export function useUserRole() {
  const { user, isLoaded } = useUser(); // Clerk user
  const convexUser = useQuery(api.users.getCurrentUser); // Convex query
  
  const loading = !isLoaded || convexUser === undefined;
  const role = convexUser?.businessRole || null; // Will be null for new users
  const hasRole = !!role; // false for new users
  const hasAccess = role === 'freelancer' || role === 'agency_owner' || role === 'agency_member' || role === 'client';
  const isPaid = hasAccess; // false for new users
  
  return {
    role,      // null
    loading,   // false
    hasRole,   // false
    isPaid,    // false
    hasAccess, // false
    hasAgency  // true (default)
  };
}
```

### Step 3.3: Convex User Query
**File:** `convex/users.ts`

```typescript
export const getCurrentUser = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});
```

**Returns:**
```json
{
  "_id": "jx7f3kl92...",
  "clerkId": "user_2abc123def456",
  "email": "user@example.com",
  "name": "John Doe",
  "businessRole": null,  // NO ROLE
  "planType": null,      // NO PLAN
  "subscriptionId": null // NO SUBSCRIPTION
}
```

### Step 3.4: Subscribe Page Render
**URL:** `/subscribe`  
**Component:** `src/app/subscribe/page.tsx`

```typescript
export default function SubscribePage() {
  const router = useRouter();
  const { isPaid, loading } = useUserRole();

  useEffect(() => {
    if (!loading && isPaid) {
      router.push('/dashboard'); // Won't happen for new users
    }
  }, [isPaid, loading, router]);

  return (
    <div className="min-h-screen bg-white">
      <PricingSection />
    </div>
  );
}
```

---

## Phase 4: Checkout Process

### Step 4.1: Pricing Component Render
**Component:** `src/components/landing/PricingSection.tsx`

```typescript
const PricingSection = () => {
  const [isYearly, setIsYearly] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [selectedTeamSize, setSelectedTeamSize] = useState<'team_small' | 'team_large'>('team_small');
  const { user } = useUser(); // Clerk user context

  // Renders three pricing tiers
  // 1. Freelancer ($25/mo or $240/yr)
  // 2. Agency (Team Small: $79/mo or Team Large: $149/mo)
  // 3. Enterprise (Custom pricing)
};
```

### Step 4.2: Plan Selection & Checkout Initiation
**User Action:** Clicks "Get Started" button on a plan

```typescript
const handleCheckout = async (planType: 'freelancer' | 'team_small' | 'team_large', billing: 'monthly' | 'yearly') => {
  if (!user) {
    // User must be logged in
    return;
  }

  // Determine price ID based on plan and billing
  let priceId: string;
  if (planType === 'freelancer') {
    priceId = billing === 'yearly' 
      ? POLAR_PLANS.freelancer.yearlyPriceId  // "15a23a55-8249-4f48-8b24-821b56328a90"
      : POLAR_PLANS.freelancer.monthlyPriceId; // "9f810ea5-30e6-4f96-9737-f1b2bcea59cd"
  } else if (planType === 'team_small') {
    priceId = billing === 'yearly'
      ? POLAR_PLANS.team_small.yearlyPriceId  // "79bf3df6-4f90-48a7-9a1d-66851934b661"
      : POLAR_PLANS.team_small.monthlyPriceId; // "014f1b14-954a-4578-9c7d-7866f6e1d0f4"
  } else {
    priceId = billing === 'yearly'
      ? POLAR_PLANS.team_large.yearlyPriceId  // "8986b4bc-1b8a-4df7-9dbd-491603919b0b"
      : POLAR_PLANS.team_large.monthlyPriceId; // "55e39ced-9899-4bbb-ae4b-133378b77935"
  }

  setLoading(priceId); // Show loading state
  
  try {
    const response = await fetch('/api/checkout/polar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, planType }),
    });

    const data = await response.json();
    
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl; // Redirect to Polar
    }
  } catch (error) {
    // Error handling
  } finally {
    setLoading(null);
  }
};
```

### Step 4.3: API Checkout Session Creation
**Endpoint:** POST `/api/checkout/polar/route.ts`

```typescript
export async function POST(req: Request) {
  try {
    // 1. Verify user authentication
    const { userId } = await auth(); // Clerk auth
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Extract request data
    const { priceId, planType } = await req.json();
    // Example: priceId = "9f810ea5-30e6-4f96-9737-f1b2bcea59cd"
    // Example: planType = "freelancer"

    // 3. Validate plan type
    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    // 4. Create Polar checkout session
    const checkoutSession = await polar.checkouts.create({
      products: [priceId],
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success&setup=complete`,
      cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?checkout=cancelled`,
      metadata: {
        owner_id: userId,     // "user_2abc123def456"
        plan_type: planType,  // "freelancer"
      },
    });

    // 5. Return checkout URL
    return NextResponse.json({ 
      checkoutUrl: checkoutSession.url, // "https://polar.sh/checkout/session_xyz123"
      checkoutId: checkoutSession.id    // "session_xyz123"
    });

  } catch (error) {
    console.error('Checkout creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
```

### Step 4.4: Polar SDK Interaction
**File:** `src/lib/polar.ts`

```typescript
import { Polar } from "@polar-sh/sdk";

const polar = new Polar({
  server: process.env.POLAR_ENVIRONMENT === 'sandbox' ? 'sandbox' : 'production',
  accessToken: process.env.POLAR_ACCESS_TOKEN!, // "polar_oat_R3orSMidmKt6..."
});

// The checkout.create call sends:
POST https://sandbox.polar.sh/api/v1/checkouts
Headers:
  Authorization: Bearer polar_oat_R3orSMidmKt6...
  Content-Type: application/json
Body:
{
  "products": ["9f810ea5-30e6-4f96-9737-f1b2bcea59cd"],
  "success_url": "http://localhost:3000/dashboard?checkout=success&setup=complete",
  "cancel_url": "http://localhost:3000/subscribe?checkout=cancelled",
  "metadata": {
    "owner_id": "user_2abc123def456",
    "plan_type": "freelancer"
  }
}

// Response:
{
  "id": "checkout_session_abc123",
  "url": "https://sandbox.polar.sh/checkout/session_abc123",
  "expires_at": "2024-01-01T12:00:00Z"
}
```

### Step 4.5: User Redirected to Polar
**Browser redirect to:** `https://sandbox.polar.sh/checkout/session_abc123`

**Polar Checkout Page:**
1. User sees selected plan details
2. Enters payment information (card details)
3. Confirms subscription terms
4. Clicks "Subscribe" button

---

## Phase 5: Payment Processing

### Step 5.1: Polar Payment Processing
**Actions on Polar's side:**
1. Validates payment information
2. Creates customer record
3. Processes payment via Stripe (Polar uses Stripe)
4. Creates subscription record
5. Generates subscription and customer IDs

**Polar Data Created:**
```json
{
  "subscription": {
    "id": "sub_polar_xyz789",
    "customer_id": "cus_polar_abc456",
    "product_id": "prod_freelancer",
    "price_id": "9f810ea5-30e6-4f96-9737-f1b2bcea59cd",
    "status": "active",
    "current_period_start": "2024-01-01T00:00:00Z",
    "current_period_end": "2024-02-01T00:00:00Z",
    "metadata": {
      "owner_id": "user_2abc123def456",
      "plan_type": "freelancer"
    }
  },
  "customer": {
    "id": "cus_polar_abc456",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

### Step 5.2: Success Redirect
**User redirected to:** `http://localhost:3000/dashboard?checkout=success&setup=complete`

### Step 5.3: Polar Webhook Trigger
**Webhook Events Sent (in order):**
1. `customer.created`
2. `checkout.created`
3. `order.created`
4. `subscription.created`
5. `subscription.active`

---

## Phase 6: Webhook Processing

### Step 6.1: Webhook Receipt
**Endpoint:** POST `/api/webhooks/polar/route.ts`  
**Headers:**
```
webhook-id: evt_123abc
webhook-timestamp: 1693526500
webhook-signature: polar_sig_xyz789
```

### Step 6.2: Webhook Verification & Processing
**File:** `src/app/api/webhooks/polar/route.ts`

```typescript
export async function POST(req: Request) {
  try {
    // 1. Get request body and headers
    const body = await req.text();
    const headerPayload = await headers();
    
    // 2. Convert headers for Polar SDK
    const headersObj: Record<string, string> = {};
    headerPayload.forEach((value, key) => {
      headersObj[key] = value;
    });

    // 3. Verify webhook signature
    let event;
    try {
      event = validateEvent(
        body,
        headersObj,
        process.env.POLAR_WEBHOOK_SECRET! // "polar_whs_5pSSHcX2R45E..."
      );
    } catch (error) {
      if (error instanceof WebhookVerificationError) {
        console.error('Polar webhook signature verification failed:', error.message);
        return NextResponse.json(
          { error: 'Invalid webhook signature' },
          { status: 401 }
        );
      }
    }

    // 4. Process event via Convex HTTP
    try {
      const result = await callConvexMutation('polarWebhooks.processWebhookEvent', {
        eventType: event.type,        // "subscription.created"
        eventId: `webhook_${Date.now()}`,
        eventData: event,
      });

      return NextResponse.json({ 
        received: true, 
        processed: true,
        result: result
      });
    } catch (convexError) {
      console.error('Convex mutation failed:', convexError);
      return NextResponse.json(
        { error: 'Event processing failed', details: String(convexError) },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('General webhook processing failed:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed', details: String(error) },
      { status: 500 }
    );
  }
}
```

### Step 6.3: Convex HTTP Mutation Call
**Function:** `callConvexMutation()`

```typescript
async function callConvexMutation(functionName: string, args: any) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL; // "https://canny-bird-772.convex.cloud"
  
  const url = `${convexUrl}/api/mutation`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Convex-Client': 'webhook-client-0.1.0',
    },
    body: JSON.stringify({
      path: functionName,     // "polarWebhooks.processWebhookEvent"
      args: args,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Convex mutation failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  return result;
}
```

### Step 6.4: Convex Webhook Event Processing
**File:** `convex/polarWebhooks.ts`

```typescript
export const processWebhookEvent = mutation({
  args: {
    eventType: v.string(),
    eventId: v.string(),
    eventData: v.any(),
  },
  handler: async (ctx, args) => {
    console.log(`Processing Polar webhook: ${args.eventType}`);
    
    switch (args.eventType) {
      case 'subscription.created':
        return await handleSubscriptionCreated(ctx, args.eventData);
      
      case 'subscription.active':
        return await handleSubscriptionActive(ctx, args.eventData);
      
      // Other event handlers...
    }
  },
});
```

---

## Phase 7: Role Assignment

### Step 7.1: Subscription Created Handler
**File:** `convex/polarWebhooks.ts`

```typescript
async function handleSubscriptionCreated(ctx: MutationCtx, data: any) {
  console.log('Handling subscription created:', JSON.stringify(data, null, 2));
  
  try {
    // 1. Extract customer information
    const customerId = data.customerId;        // "cus_polar_abc456"
    const customerEmail = data.customer?.email; // "user@example.com"
    
    // 2. Extract price ID (multiple possible locations)
    const priceId = data.prices?.[0]?.id || data.price_id || data.price?.id;
    // "9f810ea5-30e6-4f96-9737-f1b2bcea59cd"
    
    console.log('Customer ID:', customerId);
    console.log('Customer Email:', customerEmail);
    console.log('Price ID:', priceId);
    
    // 3. Validate required data
    if (!customerEmail) {
      console.error('No customer email found in webhook data');
      return { status: 'error', error: 'Missing customer email' };
    }
    
    // 4. Get user ID from metadata or email lookup
    let ownerId = data.metadata?.owner_id || 'unknown'; // "user_2abc123def456"
    
    if (ownerId === 'unknown' && customerEmail) {
      // Fallback: lookup user by email
      const user = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", customerEmail))
        .first();
      
      if (user) {
        ownerId = user.clerkId;
        console.log('Found user by email:', ownerId);
      }
    }
    
    console.log('Final ownerId:', ownerId);
    
    // 5. Determine plan type from price ID
    const planType = priceId ? getPlanTypeFromPriceId(priceId) : 'freelancer';
    // "freelancer"
    
    console.log('MAPPED PLAN TYPE:', planType, 'from price ID:', priceId);
    
    // 6. Validate plan type
    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      console.log(`Ignoring unsupported subscription: ${planType}`);
      return { status: 'ignored', reason: 'Unsupported plan type' };
    }
    
    // 7. Determine user role based on plan
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';
    // "freelancer"

    // 8. Create subscription record
    const subscriptionId = await ctx.db.insert("polarSubscriptions", {
      polarSubscriptionId: data.id,           // "sub_polar_xyz789"
      polarCustomerId: data.customerId,       // "cus_polar_abc456"
      ownerId: ownerId,                       // "user_2abc123def456"
      organizationId: planType !== 'freelancer' ? data.metadata?.organization_id : undefined,
      planType: planType as "freelancer" | "team_small" | "team_large",
      status: data.status,                    // "active"
      currentPeriodStart: new Date(data.currentPeriodStart).getTime(),
      currentPeriodEnd: new Date(data.currentPeriodEnd).getTime(),
      trialEnd: data.endsAt ? new Date(data.endsAt).getTime() : undefined,
      cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // 9. Assign role to user
    if (ownerId !== 'unknown') {
      await assignUserRole(ctx, ownerId, userRole, planType, subscriptionId);
    }

    return { status: 'processed', subscriptionId, action: 'created', userRole };
  } catch (error) {
    console.error('Error handling subscription created:', error);
    return { status: 'error', error: String(error) };
  }
}
```

### Step 7.2: Price ID to Plan Mapping
**File:** `convex/polarWebhooks.ts`

```typescript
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
} as const;

function getPlanTypeFromPriceId(priceId: string): string {
  return PRICE_TO_PLAN_MAP[priceId as keyof typeof PRICE_TO_PLAN_MAP] || 'freelancer';
}
```

### Step 7.3: User Role Assignment
**Function:** `assignUserRole()`

```typescript
async function assignUserRole(ctx: MutationCtx, userId: string, role: string, planType: string, subscriptionId: any) {
  console.log(`Assigning role ${role} and plan ${planType} to user ${userId}`);
  
  try {
    // 1. Find user in Convex
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (existingUser) {
      // 2. Update user with role and plan info
      const updateData: any = {
        businessRole: role as any,        // "freelancer"
        planType: planType as "freelancer" | "team_small" | "team_large",
        subscriptionId: subscriptionId,
        updatedAt: Date.now(),
      };

      await ctx.db.patch(existingUser._id, updateData);
      console.log(`Updated existing user ${userId} with role ${role} and plan type ${planType}`);
      
      return { success: true, userId: existingUser._id };
    } else {
      console.log(`User ${userId} not found in Convex database - will be synced on next login`);
      return { success: false, reason: 'User not found in database' };
    }
  } catch (error) {
    console.error('Error assigning user role:', error);
    throw error;
  }
}
```

### Step 7.4: Database Updates
**Before Role Assignment:**
```json
{
  "_id": "jx7f3kl92...",
  "clerkId": "user_2abc123def456",
  "email": "user@example.com",
  "name": "John Doe",
  "businessRole": null,
  "planType": null,
  "subscriptionId": null
}
```

**After Role Assignment:**
```json
{
  "_id": "jx7f3kl92...",
  "clerkId": "user_2abc123def456",
  "email": "user@example.com",
  "name": "John Doe",
  "businessRole": "freelancer",
  "planType": "freelancer",
  "subscriptionId": "kn8g4ml03...",
  "updatedAt": 1693526500000
}
```

**Subscription Record Created:**
```json
{
  "_id": "kn8g4ml03...",
  "polarSubscriptionId": "sub_polar_xyz789",
  "polarCustomerId": "cus_polar_abc456",
  "ownerId": "user_2abc123def456",
  "organizationId": null,
  "planType": "freelancer",
  "status": "active",
  "currentPeriodStart": 1693526400000,
  "currentPeriodEnd": 1696118400000,
  "trialEnd": null,
  "cancelAtPeriodEnd": false,
  "createdAt": 1693526500000,
  "updatedAt": 1693526500000
}
```

---

## Phase 8: Dashboard Access

### Step 8.1: User Returns to Dashboard
**URL:** `/dashboard?checkout=success&setup=complete`  
**Component:** `src/app/dashboard/page.tsx`

```typescript
function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { role, loading, hasAgency } = useUserRole();
  const [retryCount, setRetryCount] = useState(0);
  
  const isPostCheckout = searchParams.get('checkout') === 'success'; // true

  useEffect(() => {
    if (loading) return;

    if (role === 'freelancer') {
      router.push('/freelancer/dashboard'); // WILL REDIRECT HERE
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
      // Handle webhook processing delay
      if (isPostCheckout && retryCount < 5) {
        // Webhook may not have processed yet
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
        }, 3000); // Retry every 3 seconds
        return;
      }
      router.push('/subscribe');
    }
  }, [role, loading, hasAgency, router, isPostCheckout, retryCount]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">
          {isPostCheckout && retryCount > 0 
            ? `Processing payment... (${retryCount}/5)` // Shows during retries
            : 'Redirecting to your dashboard...'
          }
        </p>
      </div>
    </div>
  );
}
```

### Step 8.2: Role Re-check with Retry Logic
**Scenario 1: Webhook Already Processed**
- `useUserRole()` returns `{ role: 'freelancer', ... }`
- Immediately redirects to `/freelancer/dashboard`

**Scenario 2: Webhook Still Processing**
- `useUserRole()` returns `{ role: null, ... }`
- `isPostCheckout` is `true`
- Starts retry counter
- Waits 3 seconds, increments counter
- Re-runs effect, queries Convex again
- Repeats up to 5 times (15 seconds total)
- If still no role after 5 retries, redirects to `/subscribe`

### Step 8.3: Successful Role Detection
**After webhook processes (usually within 1-2 retries):**

```typescript
// useUserRole() now returns:
{
  role: 'freelancer',
  loading: false,
  hasRole: true,
  isPaid: true,
  hasAccess: true,
  hasAgency: true
}
```

### Step 8.4: Final Redirect to Role Dashboard
**URL:** `/freelancer/dashboard`  
**Component:** `src/app/freelancer/dashboard/page.tsx`

User now has full access to their freelancer dashboard with:
- Project management capabilities
- Client management (up to 10 clients)
- Invoice generation
- Task tracking
- Messaging system
- Document storage

---

## Error Handling & Edge Cases

### Case 1: Webhook Processing Delay
**Problem:** User completes payment but webhook hasn't processed yet  
**Solution:** Retry mechanism in dashboard (up to 5 attempts, 3-second intervals)

```typescript
if (isPostCheckout && retryCount < 5) {
  setTimeout(() => {
    setRetryCount(prev => prev + 1);
  }, 3000);
  return;
}
```

### Case 2: Duplicate Webhook Events
**Problem:** Polar may send duplicate webhook events  
**Solution:** Check for existing subscription before creating

```typescript
async function handleSubscriptionActive(ctx: MutationCtx, data: any) {
  // Check if subscription exists
  const existing = await ctx.db
    .query("polarSubscriptions")
    .withIndex("by_polar_subscription", (q) => q.eq("polarSubscriptionId", data.id))
    .first();

  if (!existing) {
    // Create new subscription
    return await handleSubscriptionCreated(ctx, data);
  }

  // Update existing subscription
  await ctx.db.patch(existing._id, {
    status: 'active',
    updatedAt: Date.now(),
  });
}
```

### Case 3: Missing Metadata in Webhook
**Problem:** Webhook doesn't contain owner_id in metadata  
**Solution:** Fallback to email lookup

```typescript
let ownerId = data.metadata?.owner_id || 'unknown';

if (ownerId === 'unknown' && customerEmail) {
  const user = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", customerEmail))
    .first();
  
  if (user) {
    ownerId = user.clerkId;
  }
}
```

### Case 4: User Exists Check
**Problem:** User signs up but already has account  
**Solution:** Update existing user instead of creating new

```typescript
const existingUser = await ctx.db
  .query("users")
  .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
  .first();

if (existingUser) {
  // Update existing user
  await ctx.db.patch(existingUser._id, updateData);
} else {
  // Create new user
  await ctx.db.insert("users", userData);
}
```

### Case 5: Payment Failure
**Problem:** Payment fails at Polar  
**Solution:** User redirected to cancel URL

```typescript
cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?checkout=cancelled`
```

User sees subscription page again with optional error message.

### Case 6: Invalid Price ID
**Problem:** Price ID not found in mapping  
**Solution:** Default to freelancer plan

```typescript
function getPlanTypeFromPriceId(priceId: string): string {
  return PRICE_TO_PLAN_MAP[priceId as keyof typeof PRICE_TO_PLAN_MAP] || 'freelancer';
}
```

### Case 7: Webhook Signature Verification Failure
**Problem:** Invalid webhook signature  
**Solution:** Return 401 error

```typescript
try {
  event = validateEvent(body, headersObj, process.env.POLAR_WEBHOOK_SECRET!);
} catch (error) {
  if (error instanceof WebhookVerificationError) {
    return NextResponse.json(
      { error: 'Invalid webhook signature' },
      { status: 401 }
    );
  }
}
```

---

## Data Flow Diagrams

### Complete Flow Sequence

```
1. USER REGISTRATION
   Browser → Clerk → Webhook → Convex DB
   
2. ROLE CHECK
   Browser → Convex Query → No Role → Redirect
   
3. SUBSCRIPTION SELECTION
   Browser → Pricing UI → Select Plan
   
4. CHECKOUT INITIATION
   Browser → API Route → Polar SDK → Checkout URL
   
5. PAYMENT PROCESSING
   Browser → Polar → Stripe → Success
   
6. WEBHOOK PROCESSING
   Polar → Webhook API → Convex Mutation → DB Update
   
7. ROLE ASSIGNMENT
   Convex → Update User → Assign Role → Create Subscription
   
8. DASHBOARD ACCESS
   Browser → Role Check → Has Role → Role Dashboard
```

### Database State Transitions

```
INITIAL STATE (After Registration):
users: { clerkId, email, name, businessRole: null }
polarSubscriptions: (empty)

AFTER PAYMENT:
users: { clerkId, email, name, businessRole: "freelancer", planType: "freelancer", subscriptionId }
polarSubscriptions: { polarSubscriptionId, ownerId, planType: "freelancer", status: "active" }
```

### Webhook Event Flow

```
Polar Events → API Route → Verify Signature → Process Event
                              ↓ Failed
                          Return 401
                              ↓ Success
                          Call Convex
                              ↓
                          Process Business Logic
                              ↓
                          Update Database
                              ↓
                          Return Success
```

---

## Technical Implementation Details

### Environment Variables Used

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
CLERK_SECRET_KEY
CLERK_WEBHOOK_SECRET
CLERK_JWT_ISSUER_DOMAIN
NEXT_PUBLIC_CLERK_JWT_TEMPLATE_NAME

# Convex
CONVEX_DEPLOYMENT
NEXT_PUBLIC_CONVEX_URL

# Polar
POLAR_ENVIRONMENT=sandbox
POLAR_ACCESS_TOKEN
POLAR_WEBHOOK_SECRET
POLAR_ORGANIZATION_ID
NEXT_PUBLIC_POLAR_ORG_SLUG

# Price IDs
NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID
NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID
NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID
NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID
NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID
NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID

# Site
NEXT_PUBLIC_SITE_URL
```

### Key Dependencies

```json
{
  "@clerk/nextjs": "^6.27.1",
  "@polar-sh/nextjs": "^0.4.4",
  "@polar-sh/sdk": "^0.34.11",
  "convex": "^1.25.2",
  "svix": "^1.69.0"
}
```

### Database Indexes Used

```typescript
// users table indexes
.index("by_clerk_id", ["clerkId"])
.index("by_email", ["email"])
.index("by_subscription", ["subscriptionId"])
.index("by_polar_customer", ["polarCustomerId"])

// polarSubscriptions table indexes
.index("by_polar_subscription", ["polarSubscriptionId"])
.index("by_polar_customer", ["polarCustomerId"])
.index("by_owner", ["ownerId"])
.index("by_status", ["status"])
```

### API Response Formats

**Checkout Creation Response:**
```json
{
  "checkoutUrl": "https://sandbox.polar.sh/checkout/session_abc123",
  "checkoutId": "checkout_session_abc123"
}
```

**Webhook Processing Response:**
```json
{
  "received": true,
  "processed": true,
  "result": {
    "status": "processed",
    "subscriptionId": "kn8g4ml03...",
    "action": "created",
    "userRole": "freelancer"
  }
}
```

### Critical Functions Map

```
User Registration:
- Clerk: SignUp component
- Webhook: handleUserEvent()
- Convex: syncUserFromClerk()

Subscription:
- Frontend: handleCheckout()
- API: POST /api/checkout/polar
- Polar: polar.checkouts.create()

Webhook Processing:
- API: POST /api/webhooks/polar
- Verify: validateEvent()
- Process: processWebhookEvent()
- Handle: handleSubscriptionCreated()

Role Assignment:
- Map: getPlanTypeFromPriceId()
- Assign: assignUserRole()
- Update: ctx.db.patch()

Dashboard Access:
- Hook: useUserRole()
- Query: getCurrentUser()
- Route: DashboardContent()
```

---

## Summary

The Polar integration flow is a sophisticated multi-step process involving:

1. **Three external services**: Clerk (auth), Polar (payments), Convex (database)
2. **Two webhook endpoints**: Clerk user sync, Polar subscription events
3. **Retry mechanism**: Handles webhook processing delays
4. **Role-based routing**: Automatic dashboard assignment based on subscription
5. **Multiple fallbacks**: Email lookup, default plan types, retry logic
6. **Comprehensive error handling**: Invalid signatures, missing data, duplicates

The entire flow from signup to dashboard access typically takes:
- **Best case**: 10-15 seconds (immediate webhook processing)
- **Average case**: 15-20 seconds (1-2 retry attempts)
- **Worst case**: 30 seconds (max retries or manual intervention)

The system is designed to be resilient with multiple fallback mechanisms and retry logic to ensure users always get access to their purchased subscriptions, even if there are temporary delays or issues with webhook processing.