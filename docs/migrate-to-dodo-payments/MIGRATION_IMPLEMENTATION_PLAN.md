# Dodo Payments Migration: Detailed Implementation Plan

**Date:** August 31, 2025  
**Project:** OneClient - Polar to Dodo Payments Migration  
**Approach:** Zero-downtime, parallel implementation with gradual rollout

## 📋 Overview & Risk Mitigation Strategy

This plan follows a **"parallel implementation"** approach where we build the Dodo integration alongside the existing Polar system, test thoroughly, then gradually migrate users. This ensures:

- ✅ **Zero service interruption**
- ✅ **Easy rollback at any stage**
- ✅ **Comprehensive testing before go-live**
- ✅ **Gradual user migration**
- ✅ **Data integrity preservation**

---

## 🎯 Success Criteria

- [ ] All existing paying users maintain access
- [ ] New subscriptions work via Dodo
- [ ] All user roles and permissions preserved
- [ ] Zero data loss during migration
- [ ] Complete removal of Polar dependencies

---

## Phase 1: Preparation & Research (Days 1-2)

### Step 1.1: Dodo Payments Account Setup
**Objective:** Get Dodo account ready with all necessary credentials

**Actions:**
```bash
# ✅ COMPLETED: Dodo account already set up
# ✅ API Key provided: HW1tkp2i83t3nMGx.NUdOZyCsQIVGDsbSdozk-WQsLWLVjgwCLiG_EPX1Wz2pGREE
# 📝 REMAINING:
# 1. Get webhook secret from Dodo dashboard
# 2. Create products in Dodo dashboard (6 subscription plans)
# 3. Configure webhook endpoint URL
```

**Deliverables:**
- [ ] Dodo sandbox account created
- [ ] API keys obtained
- [ ] Webhook endpoint configured in Dodo dashboard
- [ ] Test transactions verified in Dodo sandbox

**Verification:**
```bash
# Test basic API connection
curl -X GET "https://api.dodo.com/v1/health" \
  -H "Authorization: Bearer YOUR_TEST_SECRET_KEY"
```

### Step 1.2: Dodo SDK Research & Documentation
**Objective:** Understand Dodo's API structure and differences from Polar

**Actions:**
1. **Study Dodo documentation** for:
   - Subscription creation/management
   - Webhook event structure
   - Price/product management
   - Customer management
2. **Map Polar events to Dodo equivalents**:
   ```
   Polar → Dodo
   subscription.created → subscription.created
   subscription.active → subscription.activated
   subscription.cancelled → subscription.cancelled
   customer.created → customer.created
   ```

**Deliverables:**
- [ ] Dodo API documentation reviewed
- [ ] Event mapping document created
- [ ] Price structure comparison completed
- [ ] SDK integration approach defined

### Step 1.3: Create Migration Branch
**Objective:** Set up development environment for migration work

**Actions:**
```bash
git checkout main
git pull origin main
git checkout -b feature/dodo-payments-migration
git push -u origin feature/dodo-payments-migration
```

**Deliverables:**
- [ ] Migration branch created
- [ ] Development environment ready
- [ ] Backup of current state created

---

## Phase 2: Parallel Infrastructure (Days 3-4)

### Step 2.1: Environment Variables Setup
**Objective:** Add Dodo configuration alongside existing Polar config

**File:** `.env.local`
```bash
# Keep existing Polar variables (don't remove yet)
POLAR_ENVIRONMENT=sandbox
POLAR_ACCESS_TOKEN=polar_oat_R3orSMidmKt6Cvpqtg0VnKfo37rtR4XZXOE4T3Z2CPe
# ... existing Polar vars ...

# Add new Dodo variables  
DODO_ENVIRONMENT=test
DODO_API_KEY=HW1tkp2i83t3nMGx.NUdOZyCsQIVGDsbSdozk-WQsLWLVjgwCLiG_EPX1Wz2pGREE
DODO_WEBHOOK_SECRET=whsec_your_dodo_webhook_secret_here

# Dodo Product IDs (get these from Dodo dashboard after creating products)
# Note: Dodo uses product_id instead of price_id concept
NEXT_PUBLIC_DODO_FREELANCER_MONTHLY_PRODUCT_ID=prod_freelancer_monthly_test
NEXT_PUBLIC_DODO_FREELANCER_YEARLY_PRODUCT_ID=prod_freelancer_yearly_test
NEXT_PUBLIC_DODO_TEAM_SMALL_MONTHLY_PRODUCT_ID=prod_team_small_monthly_test
NEXT_PUBLIC_DODO_TEAM_SMALL_YEARLY_PRODUCT_ID=prod_team_small_yearly_test
NEXT_PUBLIC_DODO_TEAM_LARGE_MONTHLY_PRODUCT_ID=prod_team_large_monthly_test
NEXT_PUBLIC_DODO_TEAM_LARGE_YEARLY_PRODUCT_ID=prod_team_large_yearly_test

# Migration Control Feature Flag
ENABLE_DODO_PAYMENTS=false
```

**Verification:**
- [ ] All Dodo environment variables added
- [ ] Existing Polar variables preserved
- [ ] Feature flag for migration control added
- [ ] Environment loads without errors

### Step 2.2: Dodo SDK Installation & Configuration
**Objective:** Install Dodo SDK alongside existing Polar SDK

**Actions:**
1. **Install Dodo SDK**:
```bash
npm install @dodo-payments/sdk @dodo-payments/node
# or whatever the actual Dodo packages are
```

2. **Create Dodo client configuration**:
```typescript
// src/lib/dodo.ts
// Note: Dodo uses single API key, not separate pub/secret keys
import { DodoPayments } from "@dodo-payments/sdk";

const dodo = new DodoPayments({
  apiKey: process.env.DODO_API_KEY!,
  environment: process.env.DODO_ENVIRONMENT === 'test' ? 'test' : 'live',
});

export { dodo };
```

3. **Create Dodo configuration**:
```typescript
// src/lib/dodo-config.ts
export const DODO_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyProductId: process.env.NEXT_PUBLIC_DODO_FREELANCER_MONTHLY_PRODUCT_ID!,
    yearlyProductId: process.env.NEXT_PUBLIC_DODO_FREELANCER_YEARLY_PRODUCT_ID!,
    clientLimit: 10,
    userLimit: 1,
    features: [
      "Up to 1 user",
      "Up to 10 clients",
      "Project management",
      "Invoice generation",
      "Basic client portal",
      "Email support"
    ]
  },
  // ... other plans (copy from polar-config.ts)
} as const;

export type DodoPlanType = keyof typeof DODO_PLANS;
```

**Verification:**
- [ ] Dodo SDK installed successfully
- [ ] Dodo client initializes without errors
- [ ] Configuration files created
- [ ] No conflicts with existing Polar setup

### Step 2.3: Database Schema Extension
**Objective:** Add Dodo tables alongside existing Polar tables

**File:** `convex/schema.ts`
```typescript
// Add new table - keep polarSubscriptions for now
dodoSubscriptions: defineTable({
  dodoSubscriptionId: v.string(),
  dodoCustomerId: v.string(),
  ownerId: v.string(), // OneClient user ID (freelancer or agency owner)
  organizationId: v.optional(v.string()), // OneClient agency ID
  planType: v.union(v.literal("freelancer"), v.literal("team_small"), v.literal("team_large")),
  status: v.union(
    v.literal("active"),
    v.literal("cancelled"),
    v.literal("past_due"),
    v.literal("trialing"),
    v.literal("incomplete"),
    v.literal("paused")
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
```

**Also update users table:**
```typescript
users: defineTable({
  // ... existing fields ...
  
  // Add Dodo references alongside Polar (keep both for now)
  polarCustomerId: v.optional(v.string()),
  dodoCustomerId: v.optional(v.string()),
  subscriptionId: v.optional(v.id("polarSubscriptions")),
  dodoSubscriptionId: v.optional(v.id("dodoSubscriptions")),
  
  // ... rest of fields
})
  .index("by_clerk_id", ["clerkId"])
  .index("by_email", ["email"])
  // ... existing indexes ...
  .index("by_polar_customer", ["polarCustomerId"])
  .index("by_dodo_customer", ["dodoCustomerId"])  // Add new index
  .index("by_subscription", ["subscriptionId"])
  .index("by_dodo_subscription", ["dodoSubscriptionId"]), // Add new index
```

**Verification:**
- [ ] Database schema compiles successfully
- [ ] New tables and indexes created
- [ ] Existing data preserved
- [ ] No breaking changes to existing queries

---

## Phase 3: Backend Implementation (Days 5-7)

### Step 3.1: Dodo Webhook Handler
**Objective:** Create webhook processing parallel to existing Polar handler

**File:** `src/app/api/webhooks/dodo/route.ts`
```typescript
import { headers } from 'next/headers';
import { NextResponse } from 'next/response';
import { verifyWebhook } from '@dodo-payments/sdk'; // Adjust import as needed

async function callConvexMutation(functionName: string, args: any) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    throw new Error('NEXT_PUBLIC_CONVEX_URL is not set');
  }
  
  const url = `${convexUrl}/api/mutation`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Convex-Client': 'webhook-client-dodo-0.1.0',
    },
    body: JSON.stringify({
      path: functionName,
      args: args,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Convex API response:', response.status, errorText);
    throw new Error(`Convex mutation failed: ${response.status} ${errorText}`);
  }

  return await response.json();
}

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const headerPayload = await headers();
    
    // Convert headers for Dodo SDK
    const headersObj: Record<string, string> = {};
    headerPayload.forEach((value, key) => {
      headersObj[key] = value;
    });

    // Verify Dodo webhook signature
    let event;
    try {
      event = verifyWebhook(
        body,
        headersObj,
        process.env.DODO_WEBHOOK_SECRET!
      );
    } catch (error) {
      console.error('Dodo webhook signature verification failed:', error);
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    // Process the event using Convex
    const result = await callConvexMutation('dodoWebhooks.processWebhookEvent', {
      eventType: event.type || 'unknown',
      eventId: `dodo_webhook_${Date.now()}`,
      eventData: event,
    });

    return NextResponse.json({ 
      received: true, 
      processed: true,
      result: result
    });

  } catch (error) {
    console.error('Dodo webhook processing failed:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed', details: String(error) },
      { status: 500 }
    );
  }
}
```

**Verification:**
- [ ] Webhook endpoint created
- [ ] Signature verification implemented
- [ ] Error handling matches Polar implementation
- [ ] Convex integration working

### Step 3.2: Dodo Webhook Processing Logic
**Objective:** Create Convex functions to handle Dodo webhooks

**File:** `convex/dodoWebhooks.ts`
```typescript
import { v } from "convex/values";
import { mutation, QueryCtx, MutationCtx } from "./_generated/server";

// Price ID to Plan Type mapping for Dodo
const DODO_PRICE_TO_PLAN_MAP = {
  // Will be populated with actual Dodo price IDs
  [process.env.NEXT_PUBLIC_DODO_FREELANCER_MONTHLY_PRICE_ID || '']: 'freelancer',
  [process.env.NEXT_PUBLIC_DODO_FREELANCER_YEARLY_PRICE_ID || '']: 'freelancer',
  [process.env.NEXT_PUBLIC_DODO_TEAM_SMALL_MONTHLY_PRICE_ID || '']: 'team_small',
  [process.env.NEXT_PUBLIC_DODO_TEAM_SMALL_YEARLY_PRICE_ID || '']: 'team_small',
  [process.env.NEXT_PUBLIC_DODO_TEAM_LARGE_MONTHLY_PRICE_ID || '']: 'team_large',
  [process.env.NEXT_PUBLIC_DODO_TEAM_LARGE_YEARLY_PRICE_ID || '']: 'team_large',
} as const;

function getDodoPlanTypeFromPriceId(priceId: string): string {
  return DODO_PRICE_TO_PLAN_MAP[priceId as keyof typeof DODO_PRICE_TO_PLAN_MAP] || 'freelancer';
}

export const processWebhookEvent = mutation({
  args: {
    eventType: v.string(),
    eventId: v.string(),
    eventData: v.any(),
  },
  handler: async (ctx, args) => {
    console.log(`Processing Dodo webhook: ${args.eventType}`);
    
    switch (args.eventType) {
      case 'subscription.created':
        return await handleSubscriptionCreated(ctx, args.eventData);
      
      case 'subscription.activated':
      case 'subscription.active':
        return await handleSubscriptionActive(ctx, args.eventData);
      
      case 'subscription.cancelled':
      case 'subscription.canceled':
        return await handleSubscriptionCancelled(ctx, args.eventData);
      
      // Add other cases as needed based on Dodo's event types
      
      default:
        console.log(`Unhandled Dodo webhook event type: ${args.eventType}`);
        return { status: 'ignored', eventType: args.eventType };
    }
  },
});

async function handleSubscriptionCreated(ctx: MutationCtx, data: any) {
  console.log('Handling Dodo subscription created:', JSON.stringify(data, null, 2));
  
  try {
    // Extract data (adjust based on Dodo's webhook structure)
    const customerId = data.customer?.id || data.customerId;
    const customerEmail = data.customer?.email;
    const priceId = data.price?.id || data.priceId;
    
    console.log('Dodo Customer ID:', customerId);
    console.log('Dodo Customer Email:', customerEmail);
    console.log('Dodo Price ID:', priceId);
    
    // Get user ID from metadata or email lookup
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
    
    const planType = getDodoPlanTypeFromPriceId(priceId);
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';
    
    // Create Dodo subscription record
    const subscriptionId = await ctx.db.insert("dodoSubscriptions", {
      dodoSubscriptionId: data.id,
      dodoCustomerId: customerId,
      ownerId: ownerId,
      organizationId: planType !== 'freelancer' ? data.metadata?.organization_id : undefined,
      planType: planType as "freelancer" | "team_small" | "team_large",
      status: data.status,
      currentPeriodStart: new Date(data.currentPeriodStart).getTime(),
      currentPeriodEnd: new Date(data.currentPeriodEnd).getTime(),
      trialEnd: data.trialEnd ? new Date(data.trialEnd).getTime() : undefined,
      cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Update user with Dodo subscription info
    if (ownerId !== 'unknown') {
      const user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", ownerId))
        .first();
        
      if (user) {
        await ctx.db.patch(user._id, {
          businessRole: userRole as any,
          planType: planType as "freelancer" | "team_small" | "team_large",
          dodoCustomerId: customerId,
          dodoSubscriptionId: subscriptionId,
          updatedAt: Date.now(),
        });
      }
    }

    return { status: 'processed', subscriptionId, action: 'created', userRole };
  } catch (error) {
    console.error('Error handling Dodo subscription created:', error);
    return { status: 'error', error: String(error) };
  }
}

// Add other handler functions (handleSubscriptionActive, etc.)
// Copy structure from polarWebhooks.ts but adapt for Dodo data structure

// ... additional handlers ...
```

**Verification:**
- [ ] Webhook processing functions created
- [ ] Price ID mapping working
- [ ] User role assignment functional
- [ ] Database records created correctly

### Step 3.3: Dodo Checkout API
**Objective:** Create checkout endpoint parallel to existing Polar endpoint

**File:** `src/app/api/checkout/dodo/route.ts`
```typescript
import { NextResponse } from 'next/server';
import { dodo } from '../../../../lib/dodo';
import { auth } from '@clerk/nextjs/server';

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { priceId, planType } = await req.json();

    if (!priceId || !planType) {
      return NextResponse.json({ error: 'Missing priceId or planType' }, { status: 400 });
    }

    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    // Create checkout session with Dodo (adjust based on Dodo's API)
    const checkoutSession = await dodo.checkout.create({
      priceId: priceId,
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success&setup=complete&provider=dodo`,
      cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?checkout=cancelled`,
      metadata: {
        owner_id: userId,
        plan_type: planType,
        provider: 'dodo',
      },
    });

    return NextResponse.json({ 
      checkoutUrl: checkoutSession.url,
      checkoutId: checkoutSession.id 
    });

  } catch (error) {
    console.error('Dodo checkout creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
```

**Verification:**
- [ ] Checkout endpoint created
- [ ] Dodo integration working
- [ ] Success/cancel URLs include provider parameter
- [ ] Metadata properly set for tracking

### Step 3.4: Create Dodo Subscription Query Functions
**Objective:** Create Convex queries for Dodo subscriptions

**File:** `convex/dodoSubscriptions.ts`
```typescript
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const createSubscription = mutation({
  args: {
    dodoSubscriptionId: v.string(),
    dodoCustomerId: v.string(),
    ownerId: v.string(),
    organizationId: v.optional(v.string()),
    planType: v.union(v.literal("freelancer"), v.literal("team_small"), v.literal("team_large")),
    status: v.string(),
    currentPeriodStart: v.number(),
    currentPeriodEnd: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("dodoSubscriptions", {
      dodoSubscriptionId: args.dodoSubscriptionId,
      dodoCustomerId: args.dodoCustomerId,
      ownerId: args.ownerId,
      organizationId: args.organizationId,
      planType: args.planType,
      status: args.status as any,
      currentPeriodStart: args.currentPeriodStart,
      currentPeriodEnd: args.currentPeriodEnd,
      cancelAtPeriodEnd: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const getSubscriptionByOwner = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("dodoSubscriptions")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .first();
  },
});

export const getSubscriptionByDodoId = query({
  args: { dodoSubscriptionId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("dodoSubscriptions")
      .withIndex("by_dodo_subscription", (q) => q.eq("dodoSubscriptionId", args.dodoSubscriptionId))
      .first();
  },
});

export const getAllDodoSubscriptions = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("dodoSubscriptions").collect();
  },
});
```

**Verification:**
- [ ] Query functions created
- [ ] Database operations working
- [ ] Proper indexing utilized

---

## Phase 4: Frontend Integration (Day 8)

### Step 4.1: Feature Flag Implementation
**Objective:** Add feature flag to control which payment system to use

**File:** `src/lib/feature-flags.ts` (new file)
```typescript
// Feature flag system
export const useFeatureFlag = (flag: string): boolean => {
  switch (flag) {
    case 'ENABLE_DODO_PAYMENTS':
      return process.env.ENABLE_DODO_PAYMENTS === 'true';
    default:
      return false;
  }
};

export const getPaymentProvider = (): 'polar' | 'dodo' => {
  return useFeatureFlag('ENABLE_DODO_PAYMENTS') ? 'dodo' : 'polar';
};
```

### Step 4.2: Update PricingSection Component
**Objective:** Modify component to use either Polar or Dodo based on feature flag

**File:** `src/components/landing/PricingSection.tsx` (modify existing)
```typescript
// Add imports
import { DODO_PLANS } from "../../lib/dodo-config"
import { getPaymentProvider } from "../../lib/feature-flags"

// Update handleCheckout function
const handleCheckout = async (planType: 'freelancer' | 'team_small' | 'team_large', billing: 'monthly' | 'yearly') => {
  if (!user) {
    return;
  }

  const paymentProvider = getPaymentProvider();
  const plans = paymentProvider === 'dodo' ? DODO_PLANS : POLAR_PLANS;
  
  let priceId: string;
  if (planType === 'freelancer') {
    priceId = billing === 'yearly' ? plans.freelancer.yearlyPriceId : plans.freelancer.monthlyPriceId;
  } else if (planType === 'team_small') {
    priceId = billing === 'yearly' ? plans.team_small.yearlyPriceId : plans.team_small.monthlyPriceId;
  } else {
    priceId = billing === 'yearly' ? plans.team_large.yearlyPriceId : plans.team_large.monthlyPriceId;
  }

  setLoading(priceId);
  
  try {
    const endpoint = paymentProvider === 'dodo' ? '/api/checkout/dodo' : '/api/checkout/polar';
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, planType }),
    });

    const data = await response.json();
    
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
    }
  } catch (error) {
    console.error(`${paymentProvider} checkout error:`, error);
  } finally {
    setLoading(null);
  }
};
```

**Verification:**
- [ ] Feature flag system working
- [ ] Component switches between providers
- [ ] Both Polar and Dodo checkouts functional

### Step 4.3: Update Dashboard Role Detection
**Objective:** Modify dashboard to handle both Polar and Dodo subscriptions

**File:** `src/app/dashboard/page.tsx` (modify existing)
```typescript
// Add check for provider in success URL
const DashboardContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { role, loading, hasAgency } = useUserRole();
  const [retryCount, setRetryCount] = useState(0);
  
  const isPostCheckout = searchParams.get('checkout') === 'success';
  const provider = searchParams.get('provider'); // 'dodo' or 'polar' or null

  // ... rest of component logic remains the same
  // The useUserRole hook will handle detecting roles from either subscription type
};
```

**Verification:**
- [ ] Dashboard detects successful checkouts from both providers
- [ ] Role-based routing works for both subscription types

---

## Phase 5: Testing Phase (Days 9-10)

### Step 5.1: Unit Testing
**Objective:** Test all new functions in isolation

**Test Cases:**
```typescript
// Test Dodo webhook processing
describe('Dodo Webhook Processing', () => {
  test('should create subscription from webhook', async () => {
    // Mock Dodo webhook payload
    // Test subscription creation
    // Verify user role assignment
  });
  
  test('should handle subscription activation', async () => {
    // Test activation webhook
  });
  
  test('should handle subscription cancellation', async () => {
    // Test cancellation webhook
  });
});

// Test checkout creation
describe('Dodo Checkout', () => {
  test('should create valid checkout session', async () => {
    // Test checkout creation
    // Verify metadata
  });
});

// Test feature flags
describe('Feature Flags', () => {
  test('should return correct payment provider', () => {
    // Test feature flag logic
  });
});
```

**Actions:**
1. **Create test files** in `__tests__/` directory
2. **Write comprehensive tests** for all new functions
3. **Run tests** and ensure 100% pass rate
4. **Test error scenarios** and edge cases

**Verification:**
- [ ] All unit tests pass
- [ ] Edge cases covered
- [ ] Error handling tested

### Step 5.2: Integration Testing
**Objective:** Test complete flow from frontend to backend

**Test Scenarios:**
1. **Complete subscription flow**:
   - User clicks checkout → Dodo session created → Payment completed → Webhook processed → User gets role
   
2. **Feature flag switching**:
   - Toggle feature flag → Frontend uses correct provider → Correct checkout created
   
3. **Webhook processing**:
   - Send test webhooks → Verify subscription creation → Check user role assignment
   
4. **Error scenarios**:
   - Invalid webhooks → Proper error handling
   - Missing data → Graceful failures

**Actions:**
```bash
# Run integration tests
npm run test:integration

# Test with actual Dodo sandbox
# Create test subscription via UI
# Verify webhook processing
# Check database records
```

**Verification:**
- [ ] End-to-end flow working
- [ ] Feature flag toggling works
- [ ] Database records created correctly
- [ ] Error handling functional

### Step 5.3: User Acceptance Testing
**Objective:** Verify user experience is unchanged

**Test Cases:**
1. **Existing user experience**:
   - Feature flag OFF → Uses Polar (existing experience)
   
2. **New user experience**:
   - Feature flag ON → Uses Dodo (same UI, different backend)
   
3. **Dashboard experience**:
   - Both provider users see same dashboard
   - Role-based routing works for both

**Actions:**
1. **Create test users** for both providers
2. **Verify UI consistency** between providers
3. **Test all user flows** (signup → subscribe → dashboard → features)

**Verification:**
- [ ] User experience identical between providers
- [ ] All features accessible for both subscription types
- [ ] No UI differences visible to users

---

## Phase 6: Staged Migration (Days 11-12)

### Step 6.1: Enable Dodo for New Users
**Objective:** Start directing new users to Dodo while keeping existing users on Polar

**Actions:**
1. **Update environment variable**:
```bash
ENABLE_DODO_PAYMENTS=true
```

2. **Deploy to staging first**:
```bash
git add .
git commit -m "Enable Dodo payments for new users"
git push origin feature/dodo-payments-migration

# Deploy to staging environment
# Test with staging Dodo credentials
```

3. **Monitor new signups**:
   - Watch logs for Dodo webhook processing
   - Verify new users get proper roles
   - Check subscription records creation

**Verification:**
- [ ] New users use Dodo checkout
- [ ] Dodo webhooks processing correctly
- [ ] New users get proper access
- [ ] Existing Polar users unaffected

### Step 6.2: Create User Migration Script
**Objective:** Prepare script to migrate existing Polar users to Dodo

⚠️ **CRITICAL:** This step requires careful planning and should NOT be run until thoroughly tested.

**File:** `scripts/migrate-users-to-dodo.ts` (for reference only)
```typescript
// WARNING: This is a DANGEROUS operation
// Only run after extensive testing and with full backups

import { ConvexHttpClient } from "convex/browser";

interface PolarSubscription {
  _id: string;
  polarSubscriptionId: string;
  polarCustomerId: string;
  ownerId: string;
  planType: string;
  status: string;
  // ... other fields
}

async function migrateUserToDodo(polarSub: PolarSubscription) {
  // 1. Get user details from Polar
  // 2. Create equivalent customer in Dodo
  // 3. Create equivalent subscription in Dodo
  // 4. Update user record to reference Dodo
  // 5. Keep Polar record for rollback
  
  console.log(`Migrating user ${polarSub.ownerId} to Dodo...`);
  
  // Implementation would go here
  // This is just a skeleton
}

// THIS SCRIPT SHOULD ONLY BE RUN MANUALLY
// WITH EXTENSIVE BACKUPS AND TESTING
```

**Important Notes:**
- 🚨 **DO NOT implement or run this script yet**
- 🚨 **This requires extensive planning and testing**
- 🚨 **Must have rollback procedures**
- 🚨 **Consider gradual migration (10% at a time)**

### Step 6.3: Monitor New User Success Rate
**Objective:** Ensure Dodo integration is stable before considering existing user migration

**Monitoring Checklist:**
- [ ] Dodo checkout success rate > 95%
- [ ] Webhook processing success rate > 99%
- [ ] User role assignment working 100%
- [ ] No user access issues reported
- [ ] Dashboard experience consistent

**Metrics to Track:**
```bash
# Track these metrics for 48+ hours
- Dodo checkout attempts vs completions
- Webhook processing failures
- User access issues
- Support tickets related to payments
```

**Success Criteria for Phase 7:**
- [ ] No payment-related issues for 48+ hours
- [ ] All new Dodo users have proper access
- [ ] No support tickets about payment problems
- [ ] System performance unchanged

---

## Phase 7: Complete Migration (Days 13-14)

⚠️ **ONLY proceed if Phase 6 shows 100% success for 48+ hours**

### Step 7.1: Existing User Communication
**Objective:** Notify existing users about the transition

**Actions:**
1. **Prepare communication**:
   - Email template about payment provider transition
   - FAQ about what changes (nothing for users)
   - Support contact information

2. **Send notifications**:
   - 48 hours before migration
   - During migration (if any downtime)
   - Confirmation after migration

**Verification:**
- [ ] User communications prepared
- [ ] Support team briefed
- [ ] Rollback procedures ready

### Step 7.2: Production Deployment
**Objective:** Deploy Dodo integration to production

**Actions:**
```bash
# Final pre-deployment checklist
- [ ] All tests passing
- [ ] Staging environment stable
- [ ] Backups completed
- [ ] Rollback plan ready
- [ ] Support team standing by

# Deploy
git checkout main
git merge feature/dodo-payments-migration
git push origin main

# Update production environment variables
ENABLE_DODO_PAYMENTS=true

# Deploy application
# Monitor deployment
```

**Verification:**
- [ ] Production deployment successful
- [ ] No errors in logs
- [ ] New users using Dodo
- [ ] Existing users unaffected

---

## Phase 8: Data Migration (Days 15-16)

⚠️ **EXTREME CAUTION REQUIRED**

### Step 8.1: Backup Everything
**Objective:** Create comprehensive backups before any data migration

**Actions:**
```bash
# Database backup
convex export --table users backup-users-$(date +%Y%m%d).json
convex export --table polarSubscriptions backup-polar-subs-$(date +%Y%m%d).json

# Environment backup
cp .env.local .env.local.backup-$(date +%Y%m%d)

# Code backup
git tag pre-migration-$(date +%Y%m%d)
git push origin --tags
```

**Verification:**
- [ ] All data backed up
- [ ] Backups verified and accessible
- [ ] Rollback procedures tested

### Step 8.2: Gradual User Migration
**Objective:** Migrate existing users in small batches

**Approach:**
1. **Start with test users** (internal accounts)
2. **Migrate 10% of users** daily
3. **Monitor each batch** for 24 hours
4. **Pause if any issues** detected

**Process:**
```bash
# Day 1: Internal test accounts (5-10 users)
# Day 2: 10% of real users (monitor 24h)
# Day 3: Another 20% of users (monitor 24h)  
# Day 4: Another 30% of users (monitor 24h)
# Day 5: Remaining 40% of users (monitor 48h)
```

**Per-Batch Checklist:**
- [ ] Batch migration script ready
- [ ] Users selected for batch
- [ ] Migration executed
- [ ] Success rate verified
- [ ] User access verified
- [ ] No support tickets
- [ ] 24h monitoring passed

---

## Phase 9: Cleanup (Days 17-18)

⚠️ **ONLY after 100% successful migration with 7+ days of stability**

### Step 9.1: Remove Polar Dependencies
**Objective:** Clean up Polar integration code

**Actions:**
1. **Remove Polar environment variables**:
```bash
# .env.local - remove these after migration confirmed successful
# POLAR_ENVIRONMENT=sandbox
# POLAR_ACCESS_TOKEN=...
# POLAR_WEBHOOK_SECRET=...
# NEXT_PUBLIC_POLAR_*_PRICE_ID=...
```

2. **Remove Polar files**:
```bash
# Only after 100% confirmed successful migration
rm src/lib/polar.ts
rm src/lib/polar-config.ts
rm src/app/api/checkout/polar/route.ts
rm src/app/api/webhooks/polar/route.ts
rm convex/polarWebhooks.ts
rm convex/polarSubscriptions.ts
```

3. **Update database schema**:
```typescript
// convex/schema.ts - remove polarSubscriptions table
// and polar-related fields from users table
// ONLY after confirming no rollback needed
```

4. **Remove Polar SDK**:
```bash
npm uninstall @polar-sh/sdk @polar-sh/nextjs
```

**Verification:**
- [ ] Application works without Polar code
- [ ] All tests pass
- [ ] No Polar references remain
- [ ] Database cleaned of Polar data

### Step 9.2: Update Documentation
**Objective:** Update all documentation to reflect Dodo integration

**Files to Update:**
- [ ] README.md
- [ ] Environment variable documentation
- [ ] API documentation
- [ ] Deployment guides

### Step 9.3: Final Verification
**Objective:** Confirm migration is 100% complete and successful

**Checklist:**
- [ ] All users have access to their accounts
- [ ] All subscriptions are active in Dodo
- [ ] No payment-related support tickets
- [ ] All features working normally
- [ ] Performance metrics normal
- [ ] No Polar code remaining
- [ ] Documentation updated

---

## 🚨 Rollback Procedures

### Emergency Rollback (any phase)
**If anything goes wrong:**

1. **Immediate action**:
```bash
# Disable Dodo payments immediately
ENABLE_DODO_PAYMENTS=false

# Deploy immediately
git revert [problematic-commit]
git push origin main
```

2. **Restore user access**:
   - All existing Polar users continue working normally
   - New users fall back to Polar
   - Investigate Dodo issues offline

3. **Communication**:
   - Notify affected users
   - Update status page
   - Brief support team

### Full Rollback (if migration fails)
**If data migration goes wrong:**

1. **Restore backups**:
```bash
# Restore database
convex import backup-users-[date].json
convex import backup-polar-subs-[date].json

# Restore environment
cp .env.local.backup-[date] .env.local
```

2. **Revert code**:
```bash
git reset --hard pre-migration-[date]
git push origin main --force
```

3. **User communication**:
   - Apologize for disruption
   - Explain what happened
   - Provide timeline for retry

---

## 📊 Success Metrics

### Phase Completion Criteria
- **Phase 1-2**: Environment and infrastructure ready ✅
- **Phase 3**: Backend integration working in dev ✅
- **Phase 4**: Frontend integration working ✅
- **Phase 5**: All tests passing ✅
- **Phase 6**: New users successfully using Dodo ✅
- **Phase 7**: Production deployment stable ✅
- **Phase 8**: All users migrated successfully ✅
- **Phase 9**: Cleanup completed ✅

### Overall Success Criteria
- [ ] 100% of users retain access to their accounts
- [ ] 0 payment-related support tickets
- [ ] Checkout success rate ≥ 95%
- [ ] Webhook processing success rate ≥ 99%
- [ ] Page load times unchanged
- [ ] All features working normally

---

## 👥 Team Responsibilities

### Developer
- [ ] Implement all code changes
- [ ] Write and run tests
- [ ] Monitor deployments
- [ ] Handle rollbacks if needed

### QA/Testing
- [ ] Test all user flows
- [ ] Verify data integrity
- [ ] Test error scenarios
- [ ] Sign off on each phase

### Support Team
- [ ] Monitor support tickets
- [ ] Handle user questions
- [ ] Escalate issues immediately
- [ ] Communicate with users

### Product Owner
- [ ] Approve each phase
- [ ] Make go/no-go decisions
- [ ] Handle user communications
- [ ] Approve final migration

---

## ⏰ Timeline Summary

| Phase | Days | Description | Risk Level |
|-------|------|-------------|------------|
| 1-2 | 1-4 | Preparation & Setup | 🟢 Low |
| 3 | 5-7 | Backend Implementation | 🟡 Medium |
| 4 | 8 | Frontend Integration | 🟡 Medium |
| 5 | 9-10 | Testing Phase | 🟢 Low |
| 6 | 11-12 | New Users to Dodo | 🟡 Medium |
| 7 | 13-14 | Production Deployment | 🔴 High |
| 8 | 15-16 | User Migration | 🔴 Critical |
| 9 | 17-18 | Cleanup | 🟢 Low |

**Total Estimated Time:** 18 days with careful, methodical approach

---

## 🔑 Critical Success Factors

1. **Never rush any phase** - Each phase must be 100% successful before proceeding
2. **Test extensively** - Better to over-test than have production issues
3. **Monitor constantly** - Watch metrics and logs at every step
4. **Communicate clearly** - Keep all stakeholders informed
5. **Have rollback ready** - Always be able to revert quickly
6. **Start small** - Gradual rollout reduces risk
7. **Keep backups** - Multiple backup strategies
8. **Document everything** - Record decisions and changes

**Remember:** It's better to take 30 days and do it perfectly than to rush and break user access. User experience and data integrity are paramount.