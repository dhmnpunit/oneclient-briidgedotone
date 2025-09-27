# Frontend Issues Tracker - OneClient

> **Critical Issues Found**: 47 TODO items, 15+ mock data files, 6 performance bottlenecks  
> **Status**: Pre-production cleanup required  
> **Last Updated**: September 2025


## 🚨 Critical Issues Summary

| Issue Type | Count | Impact | Priority |
|------------|--------|---------|----------|
| Mock Data Usage | 15+ files | Broken functionality | 🔴 HIGH |
| TODO Items | 47 items | Incomplete features | 🔴 HIGH |
| Performance Issues | 6 large files | Slow user experience | 🟡 MEDIUM |
| Debug/Test Code | 8+ directories | Code bloat | 🟢 LOW |

---

## 📊 Mock Data Usage (Replace with Real APIs)

### 🔴 Critical - Currently Breaking User Experience

| File | Lines | Issue | Real Data Source Needed |
|------|--------|-------|------------------------|
| `/src/app/client/messages/[threadId]/page.tsx` | Multiple | Uses `mockClients`, `mockProjects`, `mockMessages`, `mockAgencyMembers` | Convex conversations API |
| `/src/app/client/tasks/page.tsx` | Multiple | Uses `mockClients`, `mockProjects`, `mockTasks` | Convex tasks API |
| `/src/app/agency-owner/inbox/layout.tsx` | Various | Uses `mockAgencyOwner` | Convex users API |

### 🟡 Mock Data Files to Replace

| File | Lines | Description | Replacement Strategy |
|------|--------|-------------|---------------------|
| `/src/lib/mock-data/index.ts` | 290 | Mock agency members, clients, projects | Replace with Convex queries |
| `/src/lib/mock-data/users.ts` | 145 | Mock users across all roles | Replace with Clerk + Convex |
| `/src/lib/mock-data/agencies.ts` | 100+ | Mock agency and subscription data | Replace with custom agencies API |
| `/src/lib/mock-data/messages.ts` | 200+ | Mock conversation and message data | Replace with messaging API |
| `/src/lib/mock-data/invoices.ts` | 174+ | Mock invoice and invoice items | Replace with invoices API |
| `/src/lib/mock-data/projects.ts` | 253+ | Mock projects and tasks data | Replace with projects API |

### 🟡 Documents Pages (All Using Mock Data)

| File | Lines | Status |
|------|--------|--------|
| `/src/app/freelancer/documents/page.tsx` | 118-485 | Hardcoded mock document data |
| `/src/app/agency-owner/documents/page.tsx` | 86-446 | Hardcoded mock document data |
| `/src/app/agency-member/documents/page.tsx` | 97-441 | Hardcoded mock document data |
| `/src/app/client/documents/page.tsx` | 49-205 | Hardcoded mock document data |

### 🟡 Dashboard Mock Data

| File | Line | Issue | Fix Required |
|------|------|-------|-------------|
| `/src/app/agency-owner/dashboard/page.tsx` | 56 | Mock revenue data | Connect to real revenue calculations |
| `/src/app/agency-owner/dashboard/page.tsx` | 67 | Mock team utilization (87%) | Calculate from real task/time data |

---

## 🔧 TODO Items Tracker

### 🔴 Critical TODOs - Block Production

| File | Line | Issue | Priority | Effort |
|------|------|-------|----------|--------|
| `/src/hooks/useProjects.ts` | 112, 126, 143, 153, 212 | Missing error handling for project operations | HIGH | 2-3 days |
| `/src/app/agency-owner/team/page.tsx` | 114 | Member removal via Convex mutation not implemented | HIGH | 1 day |
| `/src/app/agency-owner/clients/page.tsx` | 141 | Client deletion via Convex mutation not implemented | HIGH | 1 day |
| `/src/app/freelancer/projects/page.tsx` | 270 | Missing user-friendly error messages | HIGH | 1 day |

### 🟡 High Priority TODOs - Core Features

| File | Line | Issue | Priority | Effort |
|------|------|-------|----------|--------|
| `/src/app/agency-owner/settings/page.tsx` | 135 | Avatar upload functionality not implemented | HIGH | 2-3 days |
| `/src/app/agency-owner/settings/page.tsx` | 385 | Dodo customer portal integration missing | HIGH | 1-2 days |
| `/src/app/subscription/page.tsx` | 36 | Dodo API cancellation not implemented | HIGH | 1 day |
| `/src/app/subscription/page.tsx` | 48 | Dodo customer portal redirect missing | HIGH | 1 day |

### 🟡 Medium Priority TODOs - UX Improvements

| File | Line | Issue | Priority | Effort |
|------|------|-------|----------|--------|
| `/src/hooks/useProjects.ts` | 183 | Missing form validation feedback | MEDIUM | 1 day |
| `/src/components/landing/PricingSection.tsx` | 291, 329, 332 | Missing toast notifications for pricing errors | MEDIUM | 1 day |

### 🟢 Low Priority TODOs - Nice to Have

| File | Line | Issue | Priority | Effort |
|------|------|-------|----------|--------|
| `/src/app/agency-member/clients/page.tsx` | 98, 103, 122 | Client structure adaptation needed | LOW | 2 days |

---

## ⚡ Performance Issues

### 🔴 Critical - Files Over 1000 Lines (Need Immediate Refactoring)

| File | Lines | Issue | Refactoring Strategy |
|------|--------|-------|---------------------|
| `/src/app/agency-member/tasks/page.tsx` | 1,279 | Massive monolithic component | Split into: TaskList, TaskFilters, TaskDetail components |
| `/src/app/agency-owner/tasks/page.tsx` | 1,229 | Duplicate massive component | Extract shared TaskManagement component |
| `/src/app/freelancer/tasks/page.tsx` | 1,115 | Another massive task component | Create role-specific task components |
| `/src/app/agency-owner/invoices/page.tsx` | 1,061 | Complex invoice management | Split: InvoiceList, InvoiceForm, InvoicePDF |
| `/src/app/agency-owner/settings/page.tsx` | 1,031 | Oversized settings page | Tab-based component splitting |
| `/src/app/freelancer/invoices/page.tsx` | 1,028 | Duplicate invoice logic | Extract shared invoice components |

### 🟡 Missing Performance Optimizations

#### Memoization Issues
- **Files with memoization**: Only 17 out of 100+ components
- **Missing `useMemo`**: Task filtering operations in large components
- **Missing `useCallback`**: Event handlers in frequently re-rendering components
- **Missing `React.memo`**: Pure components like status badges, avatars

#### Array Operation Optimizations Needed
| Location | Issue | Fix |
|----------|-------|-----|
| Task pages | Multiple `.filter().map()` chains | Combine operations, add memoization |
| Project pages | Nested array operations | Optimize with single-pass operations |
| Client pages | Repeated filtering | Cache filtered results |

#### Missing Virtualization
| Component | Current Issue | Recommendation |
|-----------|---------------|----------------|
| Task lists | All items rendered | Implement react-window |
| Project tables | Large datasets slow | Add virtualization |
| Document lists | Heavy DOM trees | Implement virtual scrolling |

### 🟡 Bundle Size Issues

#### Heavy Components (Need Code Splitting)
- **Chart libraries**: Recharts imported everywhere (should be lazy loaded)
- **PDF generation**: jsPDF loaded on all invoice pages (should be dynamic import)
- **Icon libraries**: Multiple icon sets loaded (consolidate to Lucide React)

#### State Management Issues
| File | Issue | Optimization |
|------|-------|-------------|
| Task pages | 51 useState/useEffect hooks | Reduce to 10-15, use useReducer |
| Settings pages | Heavy state updates | Implement context for shared state |
| Form components | Uncontrolled re-renders | Add form optimization patterns |

---

## 🧹 Code Cleanup Required

### 🟢 Test/Debug Directories to Remove

```bash
# Remove these directories before production
/src/app/test-payments/
/src/app/test-minimal/
/src/app/test-clients/
/src/app/auth-test/
/src/app/debug-auth/
/src/app/test-env/
/src/app/test-invoice/
/src/app/api/webhook-test/
/src/components/debug/
```

### 🟢 Deprecated Code to Remove

| File | Line | Issue |
|------|------|-------|
| `/src/app/onboarding/page.tsx` | 2 | Marked as DEPRECATED |

### 🟢 Debug Code Cleanup

**Console.log statements to remove**: 20+ instances
**Locations**: Scattered across components, hooks, and API files
**Action**: Replace with proper logging service or remove

---

## 📋 Action Plan

### Phase 1 (Week 1) - Critical Issues
- [ ] Replace mock data in client message thread and task pages
- [ ] Implement missing error handling in useProjects hook
- [ ] Complete member/client deletion functionality
- [ ] Remove test directories and debug code

### Phase 2 (Week 2-3) - Performance
- [ ] Break down 1000+ line components into smaller modules
- [ ] Add memoization to expensive operations
- [ ] Implement code splitting for heavy components
- [ ] Add virtualization for long lists

### Phase 3 (Week 4) - Polish
- [ ] Complete remaining TODO items
- [ ] Replace all mock data with real APIs
- [ ] Optimize array operations and state management
- [ ] Add proper loading states and error boundaries

### Phase 4 (Ongoing) - Maintenance
- [ ] Set up performance monitoring
- [ ] Implement proper logging
- [ ] Add comprehensive testing
- [ ] Monitor and optimize bundle sizes

---

## 🎯 Success Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Files with mock data | 15+ | 0 |
| TODO items | 47 | 0 |
| Components >500 lines | 6 | 0 |
| Bundle size (main) | ~2MB | <1MB |
| First Contentful Paint | 3.5s | <2s |
| Time to Interactive | 5.2s | <3s |

---

*Last updated: September 2025*  
*Next review: Weekly during cleanup phase*