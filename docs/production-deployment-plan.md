# 🚀 OneClient Production Deployment Plan

**Document Version:** 1.0  
**Created:** 2025-08-30  
**Status:** Ready for Execution  
**Estimated Time:** 2-3 hours total

---

## 📋 **PRE-DEPLOYMENT CHECKLIST**

### **Prerequisites Verified:**
- ✅ Convex production deployment: `prod:necessary-bat-506`
- ✅ Vercel environment variables updated for Convex
- ✅ Build errors resolved (Suspense boundaries)
- ✅ Webhook 500 errors fixed (mutation path corrected)
- ✅ TypeScript errors resolved in Convex functions

### **Current Production URL:** `https://www.oneclient.live`

---

## 🎯 **PHASE 1: SERVICE CONFIGURATION** *(30 minutes)*

### **Step 1.1: Clerk Production Setup** *(10 minutes)*

1. **Go to Clerk Dashboard:** https://dashboard.clerk.com
2. **Create Production Application:**
   - Click "Add Application"
   - Name: "OneClient Production"
   - Application type: "Next.js"
   - Authentication options: Email, Social (Google)

3. **Generate Production Keys:**
   - Copy the `Publishable key` (starts with `pk_live_`)
   - Copy the `Secret key` (starts with `sk_live_`)
   - Go to Webhooks section
   - Create new webhook endpoint: `https://www.oneclient.live/api/webhooks/clerk`
   - Copy the webhook secret (starts with `whsec_`)

4. **JWT Template Configuration:**
   - Go to JWT Templates
   - Create template named "convex"
   - Add claims as needed for Convex integration

### **Step 1.2: Polar Production Setup** *(10 minutes)*

1. **Go to Polar Dashboard:** https://dashboard.polar.sh
2. **Switch to Production Mode:**
   - Toggle from "Sandbox" to "Production"
   - Verify your organization is production-ready

3. **Update Production Settings:**
   - Go to Settings → Webhooks  
   - Update webhook endpoint: `https://www.oneclient.live/api/webhooks/polar`
   - Copy new production webhook secret
   - Copy production access token

4. **Verify Price IDs:**
   - Go to Products section
   - Ensure all plans (Freelancer, Team Small, Team Large) exist
   - Copy production price IDs for each plan

### **Step 1.3: Resend Production Verification** *(5 minutes)*

1. **Go to Resend Dashboard:** https://resend.com/api-keys
2. **Verify Current API Key:**
   - Check if current key `re_F2DwGHgK_Diu4poSof9X2E2DjdTVuwYcZ` is production-ready
   - If not, generate new production API key

### **Step 1.4: Update Environment Variables** *(5 minutes)*

Update `.env.local` with production values:

```bash
# Production Deployment
CONVEX_DEPLOYMENT=prod:necessary-bat-506
NEXT_PUBLIC_CONVEX_URL=https://necessary-bat-506.convex.cloud

# Clerk Production
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_YOUR_NEW_PRODUCTION_KEY
CLERK_SECRET_KEY=sk_live_YOUR_NEW_PRODUCTION_SECRET
CLERK_WEBHOOK_SECRET=whsec_YOUR_NEW_PRODUCTION_WEBHOOK_SECRET
CLERK_JWT_ISSUER_DOMAIN=https://your-new-production.clerk.accounts.dev
NEXT_PUBLIC_CLERK_JWT_TEMPLATE_NAME=convex

# Site URL - CRITICAL CHANGE
NEXT_PUBLIC_SITE_URL=https://www.oneclient.live

# Polar Production
POLAR_ENVIRONMENT=production
POLAR_ACCESS_TOKEN=polar_oat_YOUR_PRODUCTION_TOKEN
POLAR_WEBHOOK_SECRET=polar_whs_YOUR_PRODUCTION_WEBHOOK_SECRET
POLAR_ORGANIZATION_ID=83a59c29-0fb1-4183-a48d-37b89405b269
NEXT_PUBLIC_POLAR_ORG_SLUG=oneclient

# Update with production price IDs
NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID=your-prod-freelancer-monthly-id
NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID=your-prod-freelancer-yearly-id
NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID=your-prod-team-small-monthly-id
NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID=your-prod-team-small-yearly-id
NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID=your-prod-team-large-monthly-id
NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID=your-prod-team-large-yearly-id

# Resend (verify this is production-ready)
RESEND_API_KEY=re_YOUR_PRODUCTION_API_KEY
```

---

## 🔧 **PHASE 2: CODE CLEANUP & SECURITY** *(1-1.5 hours)*

### **Step 2.1: Re-enable Webhook Signature Verification** *(15 minutes)*

**File:** `src/app/api/webhooks/polar/route.ts`

1. **Remove the disabled signature check:**
   ```javascript
   // REMOVE THESE LINES:
   console.log('⚠️  SIGNATURE VERIFICATION TEMPORARILY DISABLED');
   if (false && signature && process.env.POLAR_WEBHOOK_SECRET) {
   ```

2. **Enable proper signature verification:**
   ```javascript
   // CHANGE TO:
   if (signature && process.env.POLAR_WEBHOOK_SECRET) {
   ```

3. **Test the signature verification with production webhook format**

### **Step 2.2: Clean Up Debug Code** *(30 minutes)*

**Current State:** 243 console.log/debug statements found

**Priority Files to Clean:**
1. `src/app/api/webhooks/polar/route.ts`
2. `src/app/api/webhooks/clerk/route.ts`  
3. `convex/polarWebhooks.ts`
4. All pages in `src/app/` directories

**Keep Only Essential Logging:**
- Error logging for debugging
- Critical business event logging
- Remove emoji decorations and verbose debugging

**Example Cleanup:**
```javascript
// REMOVE:
console.log('🚀 Polar webhook received at:', new Date().toISOString());
console.log('📋 Headers available:', Array.from(headerPayload.keys()));
console.log('🔐 Signature found:', signature ? 'YES' : 'NO');

// KEEP (if needed):
console.error('Webhook processing failed:', error);
```

### **Step 2.3: Re-enable Build Quality Controls** *(15 minutes)*

**File:** `next.config.js`

**Remove these sections:**
```javascript
// REMOVE THESE:
eslint: {
  ignoreDuringBuilds: true,
},
typescript: {
  ignoreBuildErrors: true,  
},
```

**Result:** Build will now fail if there are linting or TypeScript errors

### **Step 2.4: Fix Any Resulting Errors** *(30 minutes)*

1. **Run build test:**
   ```bash
   npm run build
   ```

2. **Fix any ESLint errors:**
   - Remove unused imports
   - Fix unused variables
   - Address any linting warnings

3. **Fix any TypeScript errors:**
   - Resolve type mismatches
   - Add proper type annotations
   - Fix any schema-related errors

---

## 🧪 **PHASE 3: TESTING & VALIDATION** *(30 minutes)*

### **Step 3.1: Local Testing** *(15 minutes)*

1. **Test Build Process:**
   ```bash
   npm run build
   # Should complete without errors
   ```

2. **Test Local Development:**
   ```bash
   npm run dev
   # Should start without errors
   # Should connect to production Convex
   ```

3. **Test Authentication Flow:**
   - Sign up new user (should use production Clerk)
   - Verify user creation in production Convex
   - Test login/logout

### **Step 3.2: Webhook Testing** *(15 minutes)*

1. **Test Clerk Webhook:**
   - Create test user
   - Verify webhook receives and processes correctly
   - Check Vercel function logs

2. **Test Polar Webhook:**
   - Create test subscription (use Polar test mode first)
   - Verify webhook processes correctly
   - Verify signature validation works
   - Check user role assignment

---

## 🚀 **PHASE 4: DEPLOYMENT** *(15 minutes)*

### **Step 4.1: Update Vercel Environment Variables** *(10 minutes)*

**Go to Vercel Dashboard → Project Settings → Environment Variables**

**Update ALL environment variables to match your production `.env.local` file:**

**CRITICAL VARIABLES TO UPDATE:**
```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
CLERK_WEBHOOK_SECRET=whsec_...
CLERK_JWT_ISSUER_DOMAIN=https://your-production.clerk.accounts.dev
NEXT_PUBLIC_SITE_URL=https://www.oneclient.live
POLAR_ENVIRONMENT=production
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_WEBHOOK_SECRET=polar_whs_...
RESEND_API_KEY=re_...
```

### **Step 4.2: Deploy to Production** *(5 minutes)*

1. **Commit All Changes:**
   ```bash
   git add -A
   git commit -m "🚀 PRODUCTION READY: Switch to production services
   
   - Update all service environments to production
   - Re-enable webhook signature verification  
   - Clean up debug code (removed 200+ console.logs)
   - Re-enable build quality controls
   - Update site URL to production domain
   
   SERVICES NOW PRODUCTION:
   - Convex: prod:necessary-bat-506  
   - Clerk: pk_live_*/sk_live_*
   - Polar: production environment
   - Site: https://www.oneclient.live"
   ```

2. **Deploy to Main Branch:**
   ```bash
   git checkout main
   git merge new-approach
   git push origin main
   ```

3. **Verify Vercel Auto-Deploy:**
   - Check Vercel dashboard for successful deployment
   - Monitor build logs for any issues

---

## ✅ **PHASE 5: POST-DEPLOYMENT VALIDATION** *(15 minutes)*

### **Step 5.1: Smoke Testing** *(10 minutes)*

**Test Critical User Journeys:**

1. **Homepage:** https://www.oneclient.live
   - Should load without errors
   - Sign up button should work

2. **Authentication Flow:**
   - Sign up new user
   - Should create user in production Convex
   - Should redirect to subscription page

3. **Subscription Flow:**  
   - Select a plan
   - Complete payment with test card
   - Should assign user role
   - Should redirect to correct dashboard

4. **Webhook Endpoints:**
   - Check `/api/webhooks/clerk` responds 200
   - Check `/api/webhooks/polar` responds 200

### **Step 5.2: Monitor Logs** *(5 minutes)*

**Check Vercel Function Logs:**
- No critical errors in webhooks
- User creation working
- Role assignment working
- Database connections stable

---

## 📊 **PHASE 6: MONITORING SETUP** *(Optional - Post-Launch)*

### **Step 6.1: Error Tracking** *(15 minutes)*

**Option 1: Sentry Setup**
1. Create Sentry account
2. Install Sentry SDK: `npm install @sentry/nextjs`
3. Configure `sentry.client.config.js` and `sentry.server.config.js`
4. Add Sentry DSN to environment variables

**Option 2: LogRocket Setup**
1. Create LogRocket account  
2. Install LogRocket: `npm install logrocket`
3. Add LogRocket initialization to app

### **Step 6.2: Analytics Setup** *(10 minutes)*

**Google Analytics 4:**
1. Create GA4 property
2. Install `@next/third-parties/google`
3. Add tracking ID to environment variables
4. Configure in `app/layout.tsx`

**PostHog (Alternative):**
1. Create PostHog account
2. Install PostHog SDK
3. Configure event tracking

---

## 🚨 **ROLLBACK PLAN** *(Emergency Use)*

### **If Critical Issues Occur:**

1. **Immediate Rollback (< 5 minutes):**
   ```bash
   # Revert to previous working commit
   git checkout [PREVIOUS_WORKING_COMMIT]
   git push origin main --force
   ```

2. **Environment Rollback:**
   - Switch Vercel env vars back to test/development
   - Switch Polar back to sandbox
   - Switch Clerk back to test keys

3. **Service Rollback:**
   - Disable production webhooks in external services
   - Re-enable development service endpoints

---

## 📈 **SUCCESS METRICS**

### **Technical Metrics:**
- ✅ Build success rate: 100%
- ✅ Webhook success rate: >95%
- ✅ Page load time: <2 seconds
- ✅ Error rate: <1%

### **Business Metrics:**  
- ✅ User signup conversion: >10%
- ✅ Payment completion: >90%
- ✅ Dashboard access: 100% for paid users
- ✅ Role assignment accuracy: 100%

### **Security Metrics:**
- ✅ Webhook signature validation: 100%
- ✅ Authentication success: >99%
- ✅ No unauthorized access attempts
- ✅ Secure environment configuration

---

## 🎯 **FINAL CHECKLIST**

**Before Going Live - Verify ALL Items:**

**Services:**
- [ ] Clerk production keys active
- [ ] Polar production environment enabled  
- [ ] Resend production API key configured
- [ ] Convex production deployment live

**Security:**
- [ ] Webhook signature verification enabled
- [ ] All debug code removed/minimized
- [ ] Build quality controls re-enabled
- [ ] Environment variables secured

**Testing:**
- [ ] End-to-end user journey tested
- [ ] Payment flow completed successfully
- [ ] Webhooks processing correctly
- [ ] Database operations working

**Deployment:**
- [ ] Vercel environment variables updated
- [ ] Code merged to main branch
- [ ] Production deployment successful
- [ ] Monitoring systems active (optional)

---

## 🔗 **IMPORTANT LINKS**

**Service Dashboards:**
- Vercel: https://vercel.com/dashboard
- Convex: https://dashboard.convex.dev/d/necessary-bat-506
- Clerk: https://dashboard.clerk.com  
- Polar: https://dashboard.polar.sh
- Resend: https://resend.com/dashboard

**Production URLs:**
- Website: https://www.oneclient.live
- API: https://www.oneclient.live/api
- Webhooks: https://www.oneclient.live/api/webhooks/*

---

**🎉 CONGRATULATIONS! Your OneClient application is now ready for production deployment!**

*Remember: Start with Phase 1 and work through each phase systematically. Don't skip the testing phases - they're critical for a successful launch.*