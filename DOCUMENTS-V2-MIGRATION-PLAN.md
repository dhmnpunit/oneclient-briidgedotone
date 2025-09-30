# Document System V2 Complete Migration & Security Fix Plan

## 🎯 Objective
Fix all security vulnerabilities in the V2 document system and migrate ALL user roles (Agency Owners, Agency Members, Freelancers, and Clients) to use a unified, secure V2 document system.

## 🚨 Current Critical Issues

### Security Vulnerabilities
1. **Global Document Exposure**: Clients can see documents from ALL projects, not just their own
2. **No Project Access Validation**: Users can upload to any project without permission checks
3. **Storage Cleanup Missing**: Deleted documents remain in Convex storage

### System Inconsistencies
- Different user roles use different systems (Legacy vs V2)
- No project association in V2 uploads
- Missing role-based permissions in V2

## 📋 Development Plan

### **Phase 1: Critical Security Fixes (Priority: URGENT)**
*Estimated Time: 2-3 hours*

#### 1.1 Fix Client Document Filtering
**File**: `convex/documentsV2.ts`
**Function**: `getClientVisibleDocuments()`

**Current Issue**:
```typescript
// SECURITY ISSUE: Returns ALL client-visible docs from ALL projects
const documents = await ctx.db
  .query("projectDocuments")
  .withIndex("by_client_visible", (q: any) => q.eq("visibleToClient", true))
  .collect();
```

**Fix Required**:
- Add user-specific project filtering
- Ensure clients only see documents from their assigned projects
- Implement proper authorization checks

#### 1.2 Add Project Access Validation
**File**: `convex/documentsV2.ts`
**Function**: `uploadDocumentV2()`

**Current Issue**:
```typescript
// NO VALIDATION: User can upload to any project
const documentId = await ctx.db.insert("projectDocuments", {
  projectId: args.projectId,
  // ... no access check
});
```

**Fix Required**:
- Validate user has access to the selected project
- Check user role and project membership
- Reject unauthorized uploads

#### 1.3 Implement Storage Cleanup
**File**: `convex/documentsV2.ts`
**Function**: `deleteDocumentV2()`

**Current Issue**:
```typescript
// INCOMPLETE: File remains in storage after deletion
await ctx.db.delete(args.documentId);
// Missing: await ctx.storage.delete(document.fileId);
```

**Fix Required**:
- Add storage deletion before database deletion
- Handle storage deletion errors gracefully
- Ensure no orphaned files remain

### **Phase 2: Feature Enhancement (Priority: HIGH)**
*Estimated Time: 2-3 hours*

#### 2.1 Add Project Selection to V2 Upload
**File**: `src/components/documents-v2/DocumentUploadV2.tsx`

**Tasks**:
- Add project dropdown to upload dialog
- Fetch user's accessible projects
- Make project selection mandatory
- Pass projectId to upload mutation

#### 2.2 Implement Role-Based Document Queries
**File**: `convex/documentsV2.ts`

**New Functions to Add**:
```typescript
// Get documents based on user role and permissions
getDocumentsByRole(ctx, args: { userId, role, projectIds })

// Get documents for specific project with permission check
getProjectDocuments(ctx, args: { projectId, userId })

// Get user's accessible projects
getUserProjects(ctx, args: { userId, role })
```

### **Phase 3: User Role Migration (Priority: MEDIUM)**
*Estimated Time: 3-4 hours*

#### 3.1 Migrate Freelancer Documents Page
**File**: `src/app/freelancer/documents/page.tsx`

**Changes**:
- Replace legacy imports with V2 components
- Use `DocumentUploadV2` with project selection
- Use `DocumentsV2` with role-based filtering
- Remove legacy API calls

#### 3.2 Migrate Agency Member Documents Page
**File**: `src/app/agency-member/documents/page.tsx`

**Changes**:
- Replace `DocumentUpload` → `DocumentUploadV2`
- Replace `DocumentTable` → `DocumentsV2`
- Update API calls to V2 functions
- Ensure proper team-based filtering

#### 3.3 Update Client Documents Page
**File**: `src/app/client/documents/page.tsx`

**Changes**:
- Ensure project-based filtering is applied
- Use enhanced `getClientVisibleDocuments` with security fixes
- Maintain clean client-friendly UI

### **Phase 4: System Cleanup (Priority: LOW)**
*Estimated Time: 2 hours*

#### 4.1 Deprecate Legacy System
**Files to Remove** (after all migrations):
- `convex/documents.ts` (450+ lines)
- `src/components/documents/DocumentUpload.tsx`
- `src/components/documents/DocumentTable.tsx`
- Remove legacy API references

#### 4.2 Add Missing Features
- Document search functionality
- Batch upload capability
- File type restrictions (configurable)
- File size limit enforcement (10MB default)
- Document versioning (future enhancement)

## 📊 Implementation Details

### Database Schema Requirements
```typescript
// projectDocuments table needs:
{
  projectId: v.id("projects"), // Make required, not optional
  uploadedBy: v.string(), // User clerk ID
  visibleToClient: v.boolean(),
  fileId: v.string(), // For storage cleanup
  // ... existing fields
}
```

### Role-Based Permissions Matrix
| Role | Can Upload | Can View Own | Can View Team | Can View Client |
|------|------------|--------------|---------------|-----------------|
| Agency Owner | ✅ All Projects | ✅ | ✅ | ✅ |
| Agency Member | ✅ Assigned | ✅ | ✅ Team Only | ❌ |
| Freelancer | ✅ Own Projects | ✅ | N/A | ❌ |
| Client | ❌ | N/A | N/A | ✅ Visible Only |

### API Function Requirements

#### Enhanced V2 Functions
1. `uploadDocumentV2` - Add project validation
2. `getBasicDocuments` - Add role-based filtering
3. `getClientVisibleDocuments` - Add project-specific filtering
4. `deleteDocumentV2` - Add storage cleanup
5. `getDocumentsByProject` - New function for project view
6. `validateProjectAccess` - New helper for permission checks

## 🔒 Security Checklist

Before deployment, ensure:
- [ ] Clients can ONLY see documents from their assigned projects
- [ ] Users can ONLY upload to projects they have access to
- [ ] File storage is properly cleaned up on deletion
- [ ] Role-based permissions are enforced at the database level
- [ ] No global document exposure vulnerabilities exist
- [ ] Project association is mandatory for all uploads
- [ ] All user roles have appropriate access levels

## 📁 Final System Architecture

```
Documents V2 System (Unified & Secure)
├── Backend
│   └── convex/documentsV2.ts (enhanced with security)
├── Components
│   ├── DocumentUploadV2.tsx (with project selection)
│   ├── DocumentsV2.tsx (with role filtering)
│   └── ClientDocumentsV2.tsx (with project filtering)
├── Pages (All using V2)
│   ├── agency-owner/documents
│   ├── agency-member/documents
│   ├── freelancer/documents
│   └── client/documents
└── Used By: ALL roles with proper permissions
```

## ✅ Success Criteria

1. **Security**: All vulnerabilities fixed and tested
2. **Unification**: All user roles using V2 system
3. **Performance**: No degradation from legacy system
4. **Maintenance**: Single codebase to maintain
5. **User Experience**: Consistent across all roles
6. **Testing**: All upload/download flows work correctly

## 📈 Testing Plan

### Test Cases Required:
1. Agency Owner can upload and see all documents
2. Agency Member can only upload to assigned projects
3. Freelancer can only see own project documents
4. Client can only see documents marked visible from their projects
5. Storage cleanup works on document deletion
6. Project validation prevents unauthorized uploads

## 🚀 Rollout Strategy

1. **Day 1**: Implement Phase 1 security fixes (URGENT)
2. **Day 1-2**: Add Phase 2 enhancements
3. **Day 2-3**: Migrate all user roles to V2
4. **Day 3-4**: Test thoroughly with all roles
5. **Day 4**: Remove legacy system
6. **Day 5**: Deploy to production

## 📝 Notes

- Maintain backwards compatibility during migration
- Test each phase thoroughly before proceeding
- Keep the simplicity that makes V2 attractive
- Document all API changes for frontend team
- Consider adding audit logging for document actions

---

**Created**: December 2024
**Status**: Ready for Implementation
**Priority**: URGENT (Security fixes needed immediately)