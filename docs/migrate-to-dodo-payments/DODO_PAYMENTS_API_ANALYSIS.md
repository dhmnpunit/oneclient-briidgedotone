# Dodo Payments - Comprehensive API Analysis

**Date:** August 31, 2025  
**Purpose:** Complete technical analysis of Dodo Payments API for migration from Polar to Dodo  
**API Key Provided:** `HW1tkp2i83t3nMGx.NUdOZyCsQIVGDsbSdozk-WQsLWLVjgwCLiG_EPX1Wz2pGREE`

---

## 📋 Executive Summary

Dodo Payments is a **Merchant of Record (MoR)** payment platform designed for solopreneurs and micro-SaaS companies. Key advantages:

- ✅ **Handles tax compliance** across 150+ countries automatically
- ✅ **Single API key authentication** (simpler than Stripe's pub/secret model)
- ✅ **Developer-friendly API** with comprehensive SDK support
- ✅ **Built for subscription businesses** with robust recurring billing
- ✅ **No monthly fees** - pay per transaction only

---

## 🔐 Authentication System

### API Key Structure
- **Format:** Single API key (no separate public/secret keys)
- **Provided Key:** `HW1tkp2i83t3nMGx.NUdOZyCsQIVGDsbSdozk-WQsLWLVjgwCLiG_EPX1Wz2pGREE`
- **Usage:** Bearer token authentication
- **Header:** `Authorization: Bearer {api_key}`

### Environment URLs
```bash
# Test Mode (likely current key)
https://test.dodopayments.com

# Live Mode (for production)
https://live.dodopayments.com
```

### Rate Limits
- **API Requests:** 100 requests/minute, 10 requests/second
- **Webhooks:** 1000 deliveries/minute
- **Headers:** `X-RateLimit-Remaining` for monitoring

---

## 💳 Checkout Session Creation

### One-Time Payments
```javascript
const payment = await client.payments.create({
  payment_link: true, // Creates checkout URL
  billing: {
    city: 'New York',
    country: 'US',
    state: 'NY',
    street: '123 Main St',
    zipcode: 10001
  },
  customer: {
    email: 'customer@email.com',
    name: 'John Doe'
  },
  product_cart: [{
    product_id: 'prod_freelancer_monthly',
    quantity: 1
  }],
  return_url: 'https://yoursite.com/dashboard?checkout=success'
});

// Response includes payment_link for redirect
```

### Subscription Creation (Primary for OneClient)
```javascript
const subscription = await client.subscriptions.create({
  billing: {
    city: 'New York',
    country: 'US',
    state: 'NY', 
    street: '123 Main St',
    zipcode: 10001
  },
  customer: {
    email: 'customer@email.com',
    name: 'John Doe'
  },
  product_id: 'prod_freelancer_monthly', // Our plan product ID
  payment_link: true,
  return_url: 'https://localhost:3000/dashboard?checkout=success&provider=dodo',
  quantity: 1,
  metadata: {
    owner_id: 'user_2abc123def456', // Our Clerk user ID
    plan_type: 'freelancer',
    source: 'oneclient_app'
  }
});

// Response includes payment_link and subscription_id
```

---

## 🔔 Webhook System

### Critical Event Types for OneClient
```javascript
// Subscription Events (Primary)
'subscription.active'    // ✅ User gets access - ASSIGN ROLE
'subscription.on_hold'   // ⚠️ Payment failed - REVOKE ACCESS
'subscription.failed'    // ❌ Creation failed - NO ACCESS
'subscription.renewed'   // ✅ Billing cycle renewed - MAINTAIN ACCESS

// Payment Events (Secondary)
'payment.succeeded'      // ✅ One-time payment success
'payment.failed'         // ❌ Payment failed
```

### Webhook Payload Structure
```json
{
  "business_id": "biz_123",
  "type": "subscription.active",
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "payload_type": "Subscription",
    "subscription_id": "sub_dodo_xyz789",
    "customer": {
      "email": "user@example.com",
      "name": "John Doe"
    },
    "product_id": "prod_freelancer_monthly",
    "amount": 2500, // $25.00 in cents
    "currency": "USD",
    "metadata": {
      "owner_id": "user_2abc123def456",
      "plan_type": "freelancer"
    }
    // Event-specific additional fields
  }
}
```

### Webhook Security Verification
```javascript
// Headers received
const signature = headers.get('webhook-signature');
const webhookId = headers.get('webhook-id'); 
const timestamp = headers.get('webhook-timestamp');

// Signature verification (HMAC SHA256)
const payload = `${webhookId}.${timestamp}.${requestBody}`;
const expectedSignature = crypto
  .createHmac('sha256', DODO_WEBHOOK_SECRET)
  .update(payload)
  .digest('hex');

const isValid = signature === `sha256=${expectedSignature}`;
```

### Retry Policy
- **Timeout:** 15 seconds per attempt
- **Max Retries:** 8 attempts total
- **Schedule:** Immediate → 5s → 5m → 30m → 2h → 5h → 10h → 10h
- **Success:** Must return 2xx status code

---

## 🔄 Subscription Lifecycle

### Subscription States
```javascript
// Map to OneClient user roles
'active'    → businessRole: 'freelancer'/'agency_owner' (GIVE ACCESS)
'on_hold'   → businessRole: null (REVOKE ACCESS, keep data)
'failed'    → businessRole: null (NO ACCESS)  
'renewed'   → businessRole: 'freelancer'/'agency_owner' (MAINTAIN ACCESS)
```

### Plan Management
```javascript
// Change subscription plan
await client.subscriptions.changePlan(subscriptionId, {
  product_id: 'prod_team_small_monthly',
  change_option: 'prorated_immediately', // Charge difference now
  metadata: {
    plan_type: 'team_small',
    upgraded_by: 'user_2abc123def456'
  }
});
```

---

## 🛍️ Product Structure for OneClient

### Required Products in Dodo Dashboard
```javascript
// Freelancer Plans
prod_freelancer_monthly   // $25/month
prod_freelancer_yearly    // $240/year (2 months free)

// Agency Plans  
prod_team_small_monthly   // $79/month (5 users)
prod_team_small_yearly    // $790/year
prod_team_large_monthly   // $149/month (10 users) 
prod_team_large_yearly    // $1490/year
```

---

## 🔌 Core API Endpoints for Integration

### Essential Endpoints
```javascript
// Subscription Management
POST /subscriptions          // Create new subscription (checkout)
GET /subscriptions/{id}      // Get subscription details
PATCH /subscriptions/{id}    // Update subscription
POST /subscriptions/change-plan // Upgrade/downgrade

// Product Management  
GET /products               // List all products (get our plan IDs)

// Customer Management
GET /customers              // List customers
GET /customers/{id}         // Get customer details
```

### API Response Examples
```javascript
// Subscription Creation Response
{
  "subscription_id": "sub_dodo_xyz789",
  "payment_link": "https://checkout.dodopayments.com/subscribe/link_abc123",
  "client_secret": "sub_secret_key",
  "recurring_pre_tax_amount": 2500, // $25.00 in cents
  "expires_on": "2024-01-15T10:30:00Z"
}

// Webhook Event Data
{
  "subscription_id": "sub_dodo_xyz789", 
  "customer_id": "cust_dodo_abc456",
  "product_id": "prod_freelancer_monthly",
  "status": "active",
  "current_period_start": "2024-01-01T00:00:00Z",
  "current_period_end": "2024-02-01T00:00:00Z",
  "metadata": {
    "owner_id": "user_2abc123def456",
    "plan_type": "freelancer"
  }
}
```

---

## 🔄 Migration Mapping: Polar → Dodo

### Authentication
```javascript
// Polar (2 keys)
POLAR_ACCESS_TOKEN=polar_oat_xxx
POLAR_WEBHOOK_SECRET=polar_whs_xxx

// Dodo (1 key)  
DODO_API_KEY=HW1tkp2i83t3nMGx.NUdOZyCsQIVGDsbSdozk-WQsLWLVjgwCLiG_EPX1Wz2pGREE
DODO_WEBHOOK_SECRET=whsec_xxx (get from dashboard)
```

### Checkout Creation
```javascript
// Polar
const session = await polar.checkouts.create({
  products: [priceId],
  successUrl: 'xxx',
  metadata: { owner_id, plan_type }
});

// Dodo  
const subscription = await dodo.subscriptions.create({
  product_id: productId, // Note: product_id not priceId
  payment_link: true,
  return_url: 'xxx',
  customer: { email, name },
  metadata: { owner_id, plan_type }
});
```

### Webhook Events
```javascript
// Polar Events → Dodo Events
'subscription.created'  → 'subscription.active'
'subscription.active'   → 'subscription.active' 
'subscription.cancelled'→ 'subscription.on_hold'
'customer.created'      → (handled within subscription.active)
```

### Database Schema Changes
```javascript
// Keep polarSubscriptions, add dodoSubscriptions
dodoSubscriptions: {
  dodoSubscriptionId: string,    // sub_dodo_xyz789
  dodoCustomerId: string,        // cust_dodo_abc456  
  ownerId: string,               // user_2abc123def456
  productId: string,             // prod_freelancer_monthly
  planType: 'freelancer' | 'team_small' | 'team_large',
  status: 'active' | 'on_hold' | 'failed',
  currentPeriodStart: number,
  currentPeriodEnd: number,
  // ... other fields
}
```

---

## 🎯 Key Differences from Polar

### Advantages
1. **Simpler Auth:** Single API key vs pub/secret pair
2. **Tax Handling:** Automatic global tax compliance  
3. **MoR Benefits:** Dodo is legal seller, reducing liability
4. **No Monthly Fees:** Pay per transaction only
5. **Built for SaaS:** Optimized for subscription businesses

### Considerations  
1. **Product-Based:** Uses product_id instead of price_id concept
2. **Different Events:** Event names and structures differ
3. **Required Billing Info:** Must collect billing address
4. **Metadata Limits:** Check metadata field limitations

---

## 🛠️ Implementation Changes Required

### Environment Variables
```bash
# Add (keep Polar during transition)
DODO_API_KEY=HW1tkp2i83t3nMGx.NUdOZyCsQIVGDsbSdozk-WQsLWLVjgwCLiG_EPX1Wz2pGREE
DODO_WEBHOOK_SECRET=whsec_xxx
DODO_ENVIRONMENT=test

# Dodo Product IDs (get from dashboard)
NEXT_PUBLIC_DODO_FREELANCER_MONTHLY_PRODUCT_ID=prod_freelancer_monthly
NEXT_PUBLIC_DODO_FREELANCER_YEARLY_PRODUCT_ID=prod_freelancer_yearly
NEXT_PUBLIC_DODO_TEAM_SMALL_MONTHLY_PRODUCT_ID=prod_team_small_monthly
NEXT_PUBLIC_DODO_TEAM_SMALL_YEARLY_PRODUCT_ID=prod_team_small_yearly
NEXT_PUBLIC_DODO_TEAM_LARGE_MONTHLY_PRODUCT_ID=prod_team_large_monthly
NEXT_PUBLIC_DODO_TEAM_LARGE_YEARLY_PRODUCT_ID=prod_team_large_yearly
```

### Code Changes Summary
```javascript
// 1. Dodo Client (src/lib/dodo.ts)
const dodo = new DodoSDK({
  apiKey: process.env.DODO_API_KEY,
  environment: process.env.DODO_ENVIRONMENT
});

// 2. Checkout API (src/app/api/checkout/dodo/route.ts)  
const subscription = await dodo.subscriptions.create({
  product_id: productId, // Not priceId!
  payment_link: true,
  customer: { email: user.email, name: user.name },
  metadata: { owner_id: userId, plan_type: planType }
});

// 3. Webhook Handler (src/app/api/webhooks/dodo/route.ts)
// Handle subscription.active instead of subscription.created

// 4. Database Schema (convex/schema.ts)
// Add dodoSubscriptions table alongside polarSubscriptions

// 5. Frontend (components/landing/PricingSection.tsx)
// Feature flag to use /api/checkout/dodo endpoint
```

---

## 🚨 Critical Migration Notes

### Pre-Migration Requirements
1. **Create Products in Dodo Dashboard:**
   - Freelancer Monthly ($25)
   - Freelancer Yearly ($240) 
   - Team Small Monthly ($79)
   - Team Small Yearly ($790)
   - Team Large Monthly ($149)
   - Team Large Yearly ($1490)

2. **Set Up Webhook Endpoint:**
   - URL: `https://yoursite.com/api/webhooks/dodo`
   - Events: `subscription.active`, `subscription.on_hold`, `subscription.failed`

3. **Get Webhook Secret:**
   - From Dodo dashboard webhook settings
   - Required for signature verification

### Testing Checklist  
- [ ] Test API key works with test environment
- [ ] Products created in Dodo dashboard
- [ ] Webhook endpoint configured  
- [ ] Test subscription creation
- [ ] Test webhook delivery
- [ ] Verify signature verification

---

## 📊 Integration Complexity Assessment

### Low Complexity
- ✅ Authentication (simpler than Polar)
- ✅ Checkout creation (similar API pattern)
- ✅ Webhook verification (standard HMAC)

### Medium Complexity  
- ⚠️ Event mapping (different event names)
- ⚠️ Product setup (must create in dashboard first)
- ⚠️ Billing address collection (required field)

### High Complexity
- 🔴 Existing user migration (requires careful data mapping)
- 🔴 Dual system running (feature flags and gradual rollout)

---

## 🎉 Conclusion

Dodo Payments provides an excellent fit for OneClient's needs:

1. **Simpler Integration:** Single API key, clear documentation
2. **SaaS-Focused:** Built specifically for subscription businesses  
3. **Tax Compliance:** Automatic handling reduces legal complexity
4. **Cost Effective:** No monthly fees, transparent pricing

The migration is **feasible and lower risk** than typical payment migrations due to:
- Clear API documentation
- Straightforward authentication  
- Similar webhook patterns to existing Polar integration
- Strong subscription management features

**Recommendation:** Proceed with migration plan using provided API key and the analysis above as the technical foundation.