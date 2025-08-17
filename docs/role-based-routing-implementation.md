# Role-Based Routing Implementation Plan

## Overview
Implement simple, bulletproof role-based routing where user's `businessRole` in the database is the single source of truth for access control.

## Current State
- ✅ User signup and database creation working
- ✅ Payment processing and role assignment working  
- ✅ Webhook role updates working
- ❌ No role-based redirects after payment
- ❌ No route protection
- ❌ Dashboard shows generic welcome instead of role-specific redirect

## Implementation Steps

### Step 1: Create Simple Role Hook
**File**: `/src/hooks/useUserRole.ts`

**Purpose**: Single source of truth for user role checking

**Implementation**:
```typescript
export function useUserRole() {
  const { user, isLoaded } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);
  
  return {
    role: convexUser?.businessRole || null,
    loading: !isLoaded || convexUser === undefined,
    hasRole: !!convexUser?.businessRole,
    isPaid: convexUser?.businessRole === 'freelancer' || convexUser?.businessRole === 'agency_owner'
  };
}
```

**Testing**: Hook returns correct role for authenticated users

---

### Step 2: Fix Dashboard Redirect Logic
**File**: `/src/app/dashboard/page.tsx`

**Purpose**: Smart redirect based on user role and checkout status

**Implementation**:
```typescript
// Check if post-checkout redirect
const isPostCheckout = searchParams.get('checkout') === 'success';

// Get user role
const { role, loading } = useUserRole();

// Redirect logic
if (loading) return <LoadingSpinner />;

if (role === 'freelancer') {
  router.push('/freelancer/dashboard');
} else if (role === 'agency_owner') {
  router.push('/agency-owner/dashboard');  
} else if (role === 'agency_member') {
  router.push('/agency-member/dashboard');
} else if (role === 'client') {
  router.push('/client/dashboard');
} else {
  // No role = redirect to subscribe
  router.push('/subscribe');
}
```

**Testing**: 
- Post-checkout users with roles get redirected correctly
- Users without roles go to subscribe
- Manual /dashboard visits work correctly

---

### Step 3: Add Route Protection
**File**: `/src/components/auth/ProtectedRoute.tsx`

**Purpose**: Block access to role-specific pages

**Implementation**:
```typescript
export default function ProtectedRoute({ children, requiredRole }) {
  const { role, loading } = useUserRole();
  const router = useRouter();

  if (loading) return <LoadingSpinner />;
  
  if (!role) {
    router.push('/subscribe');
    return <RedirectingMessage />;
  }
  
  if (role !== requiredRole) {
    router.push('/dashboard'); // Will redirect to correct dashboard
    return <RedirectingMessage />;
  }
  
  return <>{children}</>;
}
```

**Testing**:
- Users without roles get redirected to subscribe
- Users with wrong roles get redirected to their dashboard
- Users with correct roles see content

---

### Step 4: Add Subscribe Page Protection
**File**: `/src/app/subscribe/page.tsx`

**Purpose**: Redirect users who already paid

**Implementation**:
```typescript
export default function SubscribePage() {
  const { isPaid, loading } = useUserRole();
  const router = useRouter();

  useEffect(() => {
    if (!loading && isPaid) {
      router.push('/dashboard'); // Will redirect to correct role dashboard
    }
  }, [isPaid, loading, router]);

  if (loading) return <LoadingSpinner />;
  if (isPaid) return <RedirectingMessage />;

  return <PricingSection />;
}
```

**Testing**:
- Paid users get redirected to dashboard
- Unpaid users see pricing
- Loading states work correctly

---

### Step 5: Update Layout Protection
**Files**: 
- `/src/app/freelancer/layout.tsx`
- `/src/app/agency-owner/layout.tsx` 
- `/src/app/agency-member/layout.tsx`
- `/src/app/client/layout.tsx`

**Purpose**: Ensure only correct role users access each section

**Implementation**:
```typescript
export default function FreelancerLayout({ children }) {
  return (
    <ProtectedRoute requiredRole="freelancer">
      <DashboardLayout userRole="freelancer">
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
```

**Testing**: Each layout only accessible by correct role

---

### Step 6: Handle Edge Cases
**Purpose**: Handle timing issues and edge cases

**Implementation**:
- Add 3-second retry for post-checkout if no role found
- Handle webhook delays gracefully
- Add proper loading states everywhere
- Add error boundaries for failed redirects

**Testing**: Payment flow works reliably even with webhook delays

---

## Testing Plan

### Manual Testing Flow
1. **Sign up new user** → Should go to /subscribe
2. **Try accessing /freelancer/dashboard** → Should redirect to /subscribe
3. **Complete payment** → Should redirect to /freelancer/dashboard
4. **Try accessing /subscribe** → Should redirect to /freelancer/dashboard
5. **Logout and back in** → Should go to /freelancer/dashboard

### Edge Case Testing
1. **Webhook delays** → Dashboard waits and retries
2. **Manual URL access** → Proper redirects work
3. **Multiple tabs** → Consistent behavior
4. **Network issues** → Graceful error handling

## Success Criteria
- [x] User flow matches ideal specification exactly
- [x] No manual URL bypassing of protection
- [x] Reliable post-payment redirects
- [x] Clean error handling and loading states
- [x] No redirect loops
- [x] Works consistently across browser sessions

## Implementation Order
1. Create useUserRole hook (foundation)
2. Fix dashboard redirects (core functionality)  
3. Add route protection (security)
4. Protect subscribe page (UX)
5. Update layouts (consistency)
6. Handle edge cases (reliability)

Each step can be tested independently before moving to next step.