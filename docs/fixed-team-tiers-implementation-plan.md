# Fixed Team Tiers Implementation Plan

## Overview
Implement team billing using fixed-price tiers instead of per-seat billing, reusing the proven freelancer payment architecture for maximum simplicity and speed.

## Pricing Structure
```
Freelancer: $25/month (1 user, 10 clients) ✅ Already implemented
Team Small: $79/month (up to 5 users, 75 clients) 
Team Large: $149/month (up to 10 users, 150 clients)
```

---

## Phase 1: Polar Dashboard Setup (Day 1)

### 1.1 Create New Products in Polar Dashboard
**Estimated Time: 30 minutes**

1. **Login to Polar Dashboard**
   - Navigate to Products section
   - Create new products

2. **Team Small Product**
   ```
   Name: "Team Small"
   Description: "Perfect for small agencies up to 5 members"
   Monthly Price: $79
   Yearly Price: $790 (17% discount = ~$66/month)
   ```

3. **Team Large Product**
   ```
   Name: "Team Large" 
   Description: "Ideal for growing agencies up to 10 members"
   Monthly Price: $149
   Yearly Price: $1490 (17% discount = ~$124/month)
   ```

4. **Copy Product IDs**
   - Note down the monthly and yearly price IDs for both products
   - These will be needed for environment variables

### 1.2 Update Environment Variables
**File: `.env.local`**

```bash
# Existing freelancer (keep unchanged)
NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID=9f810ea5-30e6-4f96-9737-f1b2bcea59cd
NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID=15a23a55-8249-4f48-8b24-821b56328a90

# New team tiers
NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID=your-team-small-monthly-id
NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID=your-team-small-yearly-id
NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID=your-team-large-monthly-id
NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID=your-team-large-yearly-id
```

---

## Phase 2: Configuration Updates (Day 1)

### 2.1 Update Polar Configuration
**File: `src/lib/polar-config.ts`**

```typescript
// Polar product configuration
export const POLAR_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID!,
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
  team_small: {
    name: "Team Small",
    monthlyPrice: 79,
    yearlyPrice: 790,
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID!,
    clientLimit: 75,
    userLimit: 5,
    features: [
      "Up to 5 team members",
      "Up to 75 clients total",
      "Team workspace",
      "Advanced client portal",
      "Project templates",
      "Priority support",
      "Team collaboration tools"
    ]
  },
  team_large: {
    name: "Team Large", 
    monthlyPrice: 149,
    yearlyPrice: 1490,
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID!,
    clientLimit: 150,
    userLimit: 10,
    features: [
      "Up to 10 team members",
      "Up to 150 clients total", 
      "Advanced team workspace",
      "Premium client portal",
      "Custom project templates",
      "Priority support",
      "Advanced analytics",
      "Team performance tracking"
    ]
  }
} as const;

export type PlanType = keyof typeof POLAR_PLANS;
```

### 2.2 Update TypeScript Types
**File: `src/hooks/useSubscription.ts`**

```typescript
export interface SubscriptionStatus {
  hasSubscription: boolean;
  isActive: boolean;
  planType: 'freelancer' | 'team_small' | 'team_large' | null;
  subscription: any;
  requiresSubscription: boolean;
  loading: boolean;
}

// Update requiresSubscription logic
const requiresSubscription = userBusinessRole === 'freelancer' || userBusinessRole === 'agency_owner';
```

---

## Phase 3: Checkout API Updates (Day 1)

### 3.1 Update Checkout Route
**File: `src/app/api/checkout/polar/route.ts`**

```typescript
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

    // Support all plan types now
    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    // Determine user role based on plan type
    let userRole: string;
    switch (planType) {
      case 'freelancer':
        userRole = 'freelancer';
        break;
      case 'team_small':
      case 'team_large':
        userRole = 'agency_owner';
        break;
      default:
        return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    // Create checkout session with Polar
    const checkoutSession = await polar.checkouts.create({
      products: [priceId],
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success&setup=complete`,
      cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?checkout=cancelled`,
      metadata: {
        owner_id: userId,
        plan_type: planType,
        user_role: userRole,
      },
    });

    return NextResponse.json({ 
      checkoutUrl: checkoutSession.url,
      checkoutId: checkoutSession.id 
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

---

## Phase 4: Webhook Processing Updates (Day 1)

### 4.1 Update Polar Webhooks
**File: `convex/polarWebhooks.ts`**

```typescript
async function handleSubscriptionCreated(ctx: MutationCtx, data: any) {
  console.log('Handling subscription created:', data);
  
  try {
    const ownerId = data.metadata?.owner_id || 'unknown';
    const planType = data.metadata?.plan_type || 'freelancer';
    
    // Support all plan types
    const validPlanTypes = ['freelancer', 'team_small', 'team_large'];
    if (!validPlanTypes.includes(planType)) {
      console.log(`Ignoring unsupported subscription: ${planType}`);
      return { status: 'ignored', reason: 'Unsupported plan type' };
    }
    
    // Determine user role
    const userRole = planType === 'freelancer' ? 'freelancer' : 'agency_owner';

    // Create subscription record in our database
    const subscriptionId = await ctx.db.insert("polarSubscriptions", {
      polarSubscriptionId: data.id,
      polarCustomerId: data.customer_id,
      ownerId: ownerId,
      organizationId: planType !== 'freelancer' ? data.metadata?.organization_id : undefined,
      planType: planType,
      status: data.status,
      currentPeriodStart: new Date(data.current_period_start).getTime(),
      currentPeriodEnd: new Date(data.current_period_end).getTime(),
      trialEnd: data.trial_end ? new Date(data.trial_end).getTime() : undefined,
      cancelAtPeriodEnd: data.cancel_at_period_end || false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Assign role to user in Convex
    if (ownerId !== 'unknown') {
      await assignUserRole(ctx, ownerId, userRole, planType);
    }

    return { status: 'processed', subscriptionId, action: 'created', userRole };
  } catch (error) {
    console.error('Error handling subscription created:', error);
    return { status: 'error', error: String(error) };
  }
}
```

---

## Phase 5: UI Updates (Day 2)

### 5.1 Update Pricing Section
**File: `src/components/landing/PricingSection.tsx`**

```typescript
// Update handleCheckout function signature
const handleCheckout = async (planType: 'freelancer' | 'team_small' | 'team_large', billing: 'monthly' | 'yearly') => {
  if (!user) {
    alert('Please sign in to continue')
    return
  }

  let priceId: string;
  switch (planType) {
    case 'freelancer':
      priceId = billing === 'yearly' 
        ? POLAR_PLANS.freelancer.yearlyPriceId 
        : POLAR_PLANS.freelancer.monthlyPriceId;
      break;
    case 'team_small':
      priceId = billing === 'yearly' 
        ? POLAR_PLANS.team_small.yearlyPriceId 
        : POLAR_PLANS.team_small.monthlyPriceId;
      break;
    case 'team_large':
      priceId = billing === 'yearly' 
        ? POLAR_PLANS.team_large.yearlyPriceId 
        : POLAR_PLANS.team_large.monthlyPriceId;
      break;
    default:
      alert('Invalid plan type');
      return;
  }

  setLoading(priceId);
  
  try {
    const response = await fetch('/api/checkout/polar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, planType }),
    });

    const data = await response.json();
    
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
    } else {
      alert('Failed to create checkout session');
    }
  } catch (error) {
    console.error('Checkout error:', error);
    alert('Failed to start checkout');
  } finally {
    setLoading(null);
  }
};
```

### 5.2 Update Default Tiers Array
**File: `src/components/landing/PricingSection.tsx`**

```typescript
const defaultTiers: PricingTier[] = [
  {
    name: "Freelancer",
    price: {
      monthly: 25,
      yearly: 240,
    },
    description: "For independent freelancers managing their own clients",
    color: "amber",
    icon: <Zap className="w-7 h-7" />,
    features: [
      {
        name: "Up to 1 user",
        description: "Perfect for solo practitioners",
        included: true,
      },
      {
        name: "Manage up to 10 clients",
        description: "Ideal client capacity for freelancers",
        included: true,
      },
      // ... existing freelancer features
    ],
  },
  {
    name: "Team Small",
    price: {
      monthly: 79,
      yearly: 790,
    },
    description: "Perfect for small agencies up to 5 members",
    highlight: true,
    color: "blue",
    icon: <Sparkles className="w-7 h-7" />,
    features: [
      {
        name: "Up to 5 team members",
        description: "Small team collaboration",
        included: true,
      },
      {
        name: "Up to 75 clients total",
        description: "15 clients per team member",
        included: true,
      },
      {
        name: "Team workspace",
        description: "Collaborate with your team",
        included: true,
      },
      {
        name: "Advanced client portal",
        description: "Enhanced client experience",
        included: true,
      },
      {
        name: "Project templates",
        description: "Streamline your workflow", 
        included: true,
      },
      {
        name: "Priority support",
        description: "Get faster responses",
        included: true,
      },
    ],
  },
  {
    name: "Team Large",
    price: {
      monthly: 149,
      yearly: 1490,
    },
    description: "Ideal for growing agencies up to 10 members",
    color: "purple",
    icon: <Sparkles className="w-7 h-7" />,
    features: [
      {
        name: "Up to 10 team members",
        description: "Large team collaboration",
        included: true,
      },
      {
        name: "Up to 150 clients total", 
        description: "15 clients per team member",
        included: true,
      },
      {
        name: "Advanced team workspace",
        description: "Full team collaboration suite",
        included: true,
      },
      {
        name: "Premium client portal",
        description: "Best-in-class client experience",
        included: true,
      },
      {
        name: "Custom project templates",
        description: "Tailor workflows to your needs",
        included: true,
      },
      {
        name: "Advanced analytics",
        description: "Deep insights into your business",
        included: true,
      },
      {
        name: "Priority support",
        description: "Fastest response times",
        included: true,
      },
    ],
  },
  {
    name: "Enterprise",
    price: {
      monthly: 0,
      yearly: 0,
    },
    description: "For large teams with advanced needs",
    color: "gray",
    icon: <Sparkles className="w-7 h-7" />,
    features: [
      // ... existing enterprise features
    ],
  },
];
```

### 5.3 Update Button Logic
```typescript
// Update button onClick handlers
{tier.name === "Enterprise" ? (
  <button className="w-full py-3 px-4 bg-black text-white rounded-full font-semibold hover:bg-gray-800 transition-colors">
    Contact Sales
  </button>
) : (
  <button
    onClick={() => {
      let planType: 'freelancer' | 'team_small' | 'team_large';
      if (tier.name === 'Freelancer') planType = 'freelancer';
      else if (tier.name === 'Team Small') planType = 'team_small'; 
      else if (tier.name === 'Team Large') planType = 'team_large';
      else return;
      
      handleCheckout(planType, isYearly ? 'yearly' : 'monthly');
    }}
    disabled={loading !== null}
    className="w-full py-3 px-4 bg-black text-white rounded-full font-semibold hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {loading ? 'Loading...' : 'Get Started'}
  </button>
)}
```

---

## Phase 6: Team Size Validation (Day 2)

### 6.1 Add Team Size Limits to Database Schema
**File: `convex/schema.ts`** (if needed)

```typescript
// Add to polarSubscriptions table if not exists
maxUsers: v.optional(v.number()), // 1, 5, or 10 based on plan
```

### 6.2 Create Team Size Validation Utility
**File: `src/lib/team-limits.ts`**

```typescript
import { POLAR_PLANS } from './polar-config';

export function getTeamLimit(planType: string): number {
  switch (planType) {
    case 'freelancer':
      return POLAR_PLANS.freelancer.userLimit;
    case 'team_small':
      return POLAR_PLANS.team_small.userLimit;
    case 'team_large':
      return POLAR_PLANS.team_large.userLimit;
    default:
      return 1;
  }
}

export function canAddTeamMember(currentMemberCount: number, planType: string): boolean {
  const limit = getTeamLimit(planType);
  return currentMemberCount < limit;
}

export function getUpgradeRecommendation(currentMemberCount: number, planType: string): string | null {
  const limit = getTeamLimit(planType);
  
  if (currentMemberCount >= limit) {
    if (planType === 'freelancer') return 'team_small';
    if (planType === 'team_small') return 'team_large';
    if (planType === 'team_large') return 'enterprise';
  }
  
  return null;
}
```

---

## Phase 7: Dashboard Updates (Day 3)

### 7.1 Update Subscription Page
**File: `src/app/subscription/page.tsx`**

```typescript
// Update plan resolution logic
const plan = subscription.planType === 'freelancer' ? POLAR_PLANS.freelancer :
             subscription.planType === 'team_small' ? POLAR_PLANS.team_small :
             subscription.planType === 'team_large' ? POLAR_PLANS.team_large :
             POLAR_PLANS.freelancer; // fallback

// Add upgrade/downgrade suggestions
{subscription.planType === 'freelancer' && (
  <button
    onClick={() => window.location.href = '/subscribe'}
    className="bg-blue-600 text-white py-2 px-6 rounded hover:bg-blue-700"
  >
    Upgrade to Team Plan
  </button>
)}

{subscription.planType === 'team_small' && (
  <div className="flex gap-4">
    <button
      onClick={() => window.location.href = '/subscribe'}
      className="bg-blue-600 text-white py-2 px-6 rounded hover:bg-blue-700"
    >
      Upgrade to Team Large
    </button>
    <button
      onClick={() => window.location.href = '/subscribe'}
      className="bg-gray-600 text-white py-2 px-6 rounded hover:bg-gray-700"
    >
      Downgrade to Freelancer
    </button>
  </div>
)}
```

### 7.2 Update Team Management Pages
**File: `src/app/agency-owner/team/page.tsx`** (if exists)

```typescript
// Add team size limit display
const { subscription } = useSubscription();
const teamLimit = subscription?.planType ? getTeamLimit(subscription.planType) : 1;
const currentTeamSize = 5; // Get from actual team query

<div className="mb-4 p-4 bg-blue-50 rounded-lg">
  <h3 className="font-semibold">Team Usage</h3>
  <p>{currentTeamSize} of {teamLimit} members used</p>
  {currentTeamSize >= teamLimit && (
    <p className="text-red-600 mt-2">
      Team limit reached. 
      <button className="text-blue-600 underline ml-1">
        Upgrade plan
      </button> to add more members.
    </p>
  )}
</div>
```

---

## Phase 8: Testing & Validation (Day 3)

### 8.1 Test Environment Updates
**File: `src/app/test-env/page.tsx`**

```typescript
<div className="space-y-4">
  <div>
    <h2 className="font-semibold">Freelancer Monthly Price ID:</h2>
    <p className="text-sm font-mono bg-gray-100 p-2 rounded">
      {POLAR_PLANS.freelancer.monthlyPriceId || 'undefined'}
    </p>
  </div>
  
  <div>
    <h2 className="font-semibold">Team Small Monthly Price ID:</h2>
    <p className="text-sm font-mono bg-gray-100 p-2 rounded">
      {POLAR_PLANS.team_small.monthlyPriceId || 'undefined'}
    </p>
  </div>
  
  <div>
    <h2 className="font-semibold">Team Large Monthly Price ID:</h2>
    <p className="text-sm font-mono bg-gray-100 p-2 rounded">
      {POLAR_PLANS.team_large.monthlyPriceId || 'undefined'}
    </p>
  </div>
</div>
```

### 8.2 Testing Checklist

**Day 3 Testing Tasks:**

- [ ] **Pricing Display Test**
  - All 3 tiers show correct prices
  - Monthly/yearly toggle works
  - Button states correct

- [ ] **Checkout Flow Test**  
  - Freelancer checkout works (existing)
  - Team Small checkout works
  - Team Large checkout works
  - Correct redirects after payment

- [ ] **Webhook Processing Test**
  - Create test subscriptions for each plan type
  - Verify correct user roles assigned
  - Check subscription records created properly

- [ ] **Dashboard Routing Test**
  - Team Small subscribers → agency-owner dashboard
  - Team Large subscribers → agency-owner dashboard  
  - Freelancers → freelancer dashboard (unchanged)

- [ ] **Environment Variables Test**
  - All price IDs defined and working
  - No undefined values in console
  - Correct IDs being sent to Polar

---

## Phase 9: Documentation & Launch Prep (Day 4)

### 9.1 Update Documentation
**Files to update:**

1. **README.md** - Add new environment variables
2. **API Documentation** - Update checkout endpoint docs
3. **Pricing FAQ** - Explain fixed tier model
4. **Team Limits Guide** - Document user limits per plan

### 9.2 Launch Preparation

**Pre-Launch Checklist:**

- [ ] All environment variables set in production
- [ ] Polar products created and active
- [ ] Pricing page displays correctly
- [ ] Checkout flows tested for all plans
- [ ] Webhooks processing correctly
- [ ] Team limits enforced properly
- [ ] Subscription management working
- [ ] Error handling in place
- [ ] Analytics tracking implemented

---

## Phase 10: Go Live (Day 4)

### 10.1 Deployment Steps

1. **Deploy to staging**
   - Test full flow end-to-end
   - Verify with real Polar test products

2. **Deploy to production**
   - Update environment variables
   - Monitor error logs
   - Test checkout flows

3. **Announce launch**
   - Update marketing materials
   - Notify existing users about team plans
   - Monitor customer feedback

---

## Implementation Timeline

| Day | Phase | Tasks | Duration |
|-----|-------|-------|----------|
| 1 | Setup & Config | Polar products, environment, config files | 4 hours |
| 1 | API Updates | Checkout route, webhooks | 2 hours |
| 2 | UI Updates | Pricing section, buttons, tiers | 4 hours |
| 2 | Team Limits | Validation logic, utility functions | 2 hours |
| 3 | Dashboard | Subscription page, team management | 3 hours |
| 3 | Testing | End-to-end testing, validation | 3 hours |
| 4 | Launch | Documentation, deployment, go-live | 2 hours |

**Total: 20 hours over 4 days**

---

## Success Metrics

**Week 1 Goals:**
- [ ] All 3 pricing tiers functional
- [ ] Zero billing errors or disputes
- [ ] Team plan signups tracked
- [ ] Customer satisfaction maintained

**Week 2+ Goals:**
- [ ] 10%+ of signups choose team plans  
- [ ] Higher average revenue per user (ARPU)
- [ ] Positive customer feedback on simplicity
- [ ] Foundation ready for future enhancements

---

## Risk Mitigation

**Technical Risks:**
- **Polar API issues** → Test thoroughly in staging
- **Environment variable errors** → Double-check all IDs
- **UI/UX confusion** → Clear tier descriptions and limits

**Business Risks:**
- **Pricing objections** → Start with lower prices, adjust based on feedback
- **Feature expectations** → Clearly communicate what's included in each tier
- **Upgrade pressure** → Make limits clear but not pushy

**Contingency Plans:**
- **Rollback plan** → Keep freelancer-only version ready
- **Support scripts** → Prepare FAQ for common questions
- **Monitoring** → Set up alerts for checkout failures

This plan prioritizes speed and simplicity while building a solid foundation for future team billing enhancements.