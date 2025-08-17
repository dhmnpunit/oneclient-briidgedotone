# Custom Role Management Implementation Plan

*Detailed step-by-step implementation guide for migrating from Clerk Organizations to Custom Role Management*

---

## Table of Contents

1. [Pre-Migration Preparation](#pre-migration-preparation)
2. [Phase 1: Database Schema Updates](#phase-1-database-schema-updates)
3. [Phase 2: Data Migration](#phase-2-data-migration)
4. [Phase 3: Custom Agency Management](#phase-3-custom-agency-management)
5. [Phase 4: Team Invitation System](#phase-4-team-invitation-system)
6. [Phase 5: Role Management Updates](#phase-5-role-management-updates)
7. [Phase 6: Remove Clerk Dependencies](#phase-6-remove-clerk-dependencies)
8. [Phase 7: Testing & Validation](#phase-7-testing--validation)
9. [Phase 8: Deployment & Monitoring](#phase-8-deployment--monitoring)
10. [Rollback Plan](#rollback-plan)

---

## Pre-Migration Preparation

### **1. Backup Current Data**
- **Database Backup**: Export all Convex data to JSON/backup format
- **User Data Audit**: Document all current users, their roles, and agency relationships
- **Organization Mapping**: Create mapping of all Clerk organizations to current users
- **Project Assignments**: Document all current project assignments and team relationships

### **2. Environment Setup**
- **Development Environment**: Ensure complete development environment is set up
- **Staging Environment**: Set up staging environment identical to production
- **Feature Flags**: Implement feature flags for gradual rollout capability
- **Monitoring Setup**: Ensure comprehensive logging and monitoring in place

### **3. Team Preparation**
- **Team Briefing**: Brief all team members on migration plan and timeline
- **User Communication**: Prepare communication plan for users about changes
- **Support Preparation**: Prepare support team for potential user questions
- **Documentation**: Update all relevant documentation

### **4. Clerk Dashboard Preparation**
- **Current Configuration Review**: Document current Clerk organization settings
- **Webhook Configuration**: Note current webhook endpoints and configurations
- **User Export**: Export all current user data from Clerk dashboard
- **Organization Export**: Export all organization data and memberships

---

## Phase 1: Database Schema Updates

### **Timeline: 1-2 Days**

### **1.1 Update Convex Schema**

#### **Modify Existing Tables:**
- **users table**:
  - Change `agencyId` field from Clerk org ID to custom agency ID
  - Make `businessRole` nullable (users start with null role)
  - Add migration tracking fields temporarily

- **agencies table**:
  - Remove `clerkOrgId` field
  - Add custom `id` field as primary identifier
  - Update indexes to use new ID system

#### **Create New Tables:**
- **agencyMemberships table**:
  - `agencyId` (custom agency ID)
  - `userId` (Clerk user ID)
  - `role` (owner, member)
  - `invitedAt`, `joinedAt` timestamps
  - `invitedBy` (who invited them)

- **agencyInvitations table**:
  - `agencyId` (custom agency ID)
  - `email` (invitee email)
  - `inviterUserId` (who sent invitation)
  - `token` (secure invitation token)
  - `role` (member)
  - `status` (pending, accepted, expired, cancelled)
  - `personalMessage` (optional)
  - `expiresAt` (7 days from creation)
  - `createdAt`, `acceptedAt` timestamps

### **1.2 Update Database Indexes**
- **Remove Clerk-related indexes**:
  - `by_clerk_org_id` on agencies table
  - Organization-related queries

- **Add new indexes**:
  - `by_custom_agency_id` on agencies table
  - `by_agency` on agencyMemberships table
  - `by_user` on agencyMemberships table
  - `by_token` on agencyInvitations table
  - `by_email` on agencyInvitations table
  - `by_status` on agencyInvitations table

### **1.3 Deploy Schema Changes**
- Deploy schema updates to development environment
- Run comprehensive tests on new schema
- Deploy to staging environment
- Validate all existing functionality still works

---

## Phase 2: Data Migration

### **Timeline: 1 Day**

### **2.1 Create Migration Scripts**

#### **Agency Data Migration:**
- **Extract Clerk Organizations**: Get all current Clerk organizations
- **Create Custom Agencies**: Create records in new agencies table with custom IDs
- **Update User References**: Update all user records to reference new custom agency IDs
- **Create Membership Records**: Create agencyMemberships records for all current team relationships

#### **User Role Migration:**
- **Agency Owners**: Ensure correct role assignment and agency ownership
- **Agency Members**: Create membership records and update role assignments
- **Freelancers**: Verify role assignments (should remain unchanged)
- **Clients**: Verify role assignments (should remain unchanged)

### **2.2 Data Validation**
- **Relationship Integrity**: Verify all user-agency relationships are preserved
- **Role Consistency**: Ensure all users have correct roles assigned
- **Project Assignments**: Verify all project assignments are maintained
- **Data Completeness**: Ensure no data is lost during migration

### **2.3 Migration Testing**
- **Development Migration**: Run full migration in development environment
- **Data Verification**: Manually verify critical user accounts and relationships
- **Functionality Testing**: Test all features with migrated data
- **Performance Testing**: Ensure migration doesn't affect performance

---

## Phase 3: Custom Agency Management

### **Timeline: 2-3 Days**

### **3.1 Agency Management Backend**

#### **Create Convex Functions:**
- **createAgency**: Create new agency with owner
- **getAgencyById**: Retrieve agency by custom ID
- **getAgenciesByOwner**: Get agencies owned by user
- **updateAgency**: Update agency information
- **deleteAgency**: Delete agency (with safeguards)
- **getAgencyMembers**: Get all members of an agency
- **getAgencyMemberships**: Get membership details for agency

#### **Agency Member Management:**
- **addAgencyMember**: Add user to agency
- **removeAgencyMember**: Remove user from agency
- **updateMemberRole**: Update member role within agency
- **getAgencyMembershipByUser**: Get user's agency membership

### **3.2 Agency Management Frontend**

#### **Update Agency Dashboard Components:**
- **Agency Overview**: Replace Clerk organization data with custom agency data
- **Member List**: Update to use custom membership data
- **Agency Settings**: Update to use custom agency management
- **Agency Creation**: Update agency creation flow for subscription webhook

#### **Update Navigation and Routing:**
- **Remove Clerk Organization Dependencies**: Remove all `useOrganization()` hooks
- **Custom Agency Context**: Create custom agency context provider
- **Agency-based Routing**: Update routing to use custom agency IDs
- **Permission Checks**: Update all permission checks to use custom system

### **3.3 Integration with Existing Systems**
- **Project Management**: Update project queries to use custom agency IDs
- **Task Management**: Update task assignment to use custom agency system
- **Messaging**: Update messaging permissions to use custom agency membership
- **Invoice Management**: Update invoice creation to use custom agency system

---

## Phase 4: Team Invitation System

### **Timeline: 3-4 Days**

### **4.1 Backend API Development**

#### **Create API Endpoints:**
- **POST /api/invitations/team/send**: Send team member invitation
- **GET /api/invitations/team/validate**: Validate invitation token
- **POST /api/invitations/team/accept**: Accept team invitation
- **POST /api/invitations/team/cancel**: Cancel pending invitation
- **GET /api/invitations/team/pending**: Get pending invitations for agency

#### **Invitation Logic:**
- **Token Generation**: Secure random token generation (like client invitations)
- **Email Template**: Professional email template for team invitations
- **Expiry Management**: 7-day expiration with cleanup
- **Duplicate Prevention**: Prevent duplicate invitations to same email
- **Permission Validation**: Ensure only agency owners can send invitations

### **4.2 Email System Setup**

#### **Resend Integration:**
- **Team Invitation Template**: Create professional email template (copy client invitation style)
- **Email Content**: Include agency name, inviter name, personal message
- **Professional Design**: Match OneClient branding and client invitation quality
- **Call-to-Action**: Clear invitation acceptance button
- **Expiry Warning**: Clear 7-day expiration notice

#### **Email Delivery:**
- **Error Handling**: Comprehensive email delivery error handling
- **Retry Logic**: Implement retry mechanism for failed email delivery
- **Delivery Tracking**: Track email delivery status
- **Resend Capability**: Allow resending failed invitations

### **4.3 Invitation Landing Page**

#### **Create Team Invitation Page:**
- **Route**: `/invite/team/[token]`
- **Token Validation**: Validate invitation token and show invitation details
- **Agency Information**: Display agency name, inviter details, invitation message
- **Embedded Signup**: Integrate Clerk SignUp component with custom styling
- **Beautiful Design**: Match client invitation landing page quality
- **Error Handling**: Handle expired, invalid, or already-accepted invitations

#### **Invitation Acceptance Flow:**
- **Signup Integration**: Seamless integration with Clerk signup
- **Immediate Role Assignment**: Assign agency_member role during signup
- **Membership Creation**: Create agencyMemberships record
- **Dashboard Redirect**: Redirect to agency-member dashboard
- **Welcome Experience**: Show welcome message for new team members

### **4.4 Team Management UI**

#### **Update Invitation Form:**
- **Remove Clerk Dependencies**: Replace `useOrganization()` with custom logic
- **Custom Invitation Flow**: Use new team invitation API endpoints
- **Professional Design**: Maintain current high-quality design
- **Usage Limits**: Integrate with subscription-based team member limits
- **Real-time Updates**: Show pending invitations with management options

#### **Pending Invitations Management:**
- **Invitation List**: Show all pending team invitations
- **Invitation Actions**: Resend, cancel invitation options
- **Status Tracking**: Real-time status updates
- **Expiry Display**: Show time remaining for each invitation
- **Member Limit Display**: Show current usage vs limits

---

## Phase 5: Role Management Updates

### **Timeline: 2 Days**

### **5.1 No Default Role Implementation**

#### **User Creation Logic:**
- **Remove Default Role Assignment**: Users created with `businessRole: null`
- **Subscription-based Assignment**: Role assigned only upon subscription or invitation
- **Context-based Assignment**: Role determined by signup context (subscription/invitation)

#### **Route Protection Updates:**
- **Enhanced Middleware**: Check for both authentication AND role assignment
- **Subscription Redirect**: Redirect role-less users to subscription page
- **Permission Validation**: Ensure no access without proper role and subscription
- **Dashboard Routing**: Role-based dashboard routing only after role assignment

### **5.2 Subscription-based Role Assignment**

#### **Update Polar Webhook Handler:**
- **Remove Clerk Organization Creation**: No longer create Clerk organizations
- **Custom Agency Creation**: Create custom agency records for team subscriptions
- **Role Assignment Logic**:
  - Freelancer plan → `businessRole: "freelancer"`
  - Team plans → `businessRole: "agency_owner"` + create custom agency
- **Membership Creation**: Create agency membership record for owner

#### **Subscription Flow Updates:**
- **Plan Selection**: Maintain current subscription selection flow
- **Payment Processing**: Keep existing Polar payment integration
- **Role Activation**: Immediate role assignment after successful payment
- **Dashboard Access**: Enable dashboard access only after role assignment

### **5.3 Invitation-based Role Assignment**

#### **Team Member Role Assignment:**
- **Immediate Assignment**: Assign `agency_member` role during invitation acceptance
- **Skip Subscription**: Team members inherit agency owner's subscription
- **Membership Creation**: Create agencyMemberships record
- **Permission Inheritance**: Team members get permissions based on agency membership

#### **Client Role Assignment:**
- **Maintain Current Flow**: Keep existing client invitation system
- **Immediate Assignment**: Assign `client` role during invitation acceptance
- **No Subscription Required**: Clients don't need subscriptions
- **Project-based Access**: Maintain current client access patterns

---

## Phase 6: Remove Clerk Dependencies

### **Timeline: 2-3 Days**

### **6.1 Code Cleanup**

#### **Remove Clerk Organization Hooks:**
- **useOrganization()**: Remove all instances throughout codebase
- **Organization Components**: Remove Clerk organization-specific components
- **Organization Queries**: Replace with custom agency queries
- **Organization State**: Replace with custom agency state management

#### **Update Component Dependencies:**
- **InvitationForm.tsx**: Remove Clerk organization dependencies
- **PendingInvitations.tsx**: Update to use custom invitation system
- **Agency Dashboard**: Remove organization-specific features
- **Team Management**: Use custom agency membership system

### **6.2 Webhook System Updates**

#### **Remove Organization Event Handling:**
- **organizationMembership.created**: Remove handler
- **organizationMembership.updated**: Remove handler
- **organizationMembership.deleted**: Remove handler
- **organization.created**: Remove handler
- **organization.updated**: Remove handler

#### **Simplify User Event Handling:**
- **user.created**: Simplify to basic user creation (no default role)
- **user.updated**: Maintain current user data synchronization
- **Invitation Context**: Add invitation token detection for role assignment

### **6.3 Database Reference Updates**
- **Remove Clerk Organization IDs**: Clean up all references to Clerk organization IDs
- **Update Queries**: Ensure all queries use custom agency system
- **Index Cleanup**: Remove unused Clerk-related indexes
- **Data Consistency**: Verify all data references are updated

---

## Phase 7: Testing & Validation

### **Timeline: 2-3 Days**

### **7.1 Comprehensive Testing**

#### **Unit Testing:**
- **Agency Management**: Test all custom agency CRUD operations
- **Invitation System**: Test complete invitation flow (send, validate, accept, cancel)
- **Role Assignment**: Test all role assignment scenarios
- **Permission Checks**: Test all permission validation logic

#### **Integration Testing:**
- **End-to-End Flows**: Test complete user journeys for all roles
- **Subscription Integration**: Test subscription → role assignment flow
- **Invitation Integration**: Test invitation → role assignment flow
- **Cross-System Integration**: Test agency system with projects, tasks, messaging

#### **User Experience Testing:**
- **Agency Owner Journey**: Complete agency creation and team management
- **Team Member Journey**: Invitation acceptance and dashboard access
- **Client Journey**: Maintain current client experience
- **Freelancer Journey**: Verify independent operation maintained

### **7.2 Data Validation**

#### **Migration Verification:**
- **User Data Integrity**: Verify all users migrated correctly
- **Agency Relationships**: Verify all agency relationships preserved
- **Project Assignments**: Verify all project assignments maintained
- **Permission Consistency**: Verify all permissions work correctly

#### **Performance Testing:**
- **Query Performance**: Ensure custom agency queries perform well
- **Load Testing**: Test system under typical user loads
- **Database Performance**: Verify database performance with new schema
- **Real-time Updates**: Test real-time functionality with custom system

### **7.3 Edge Case Testing**

#### **Error Scenarios:**
- **Failed Invitations**: Test email delivery failures and recovery
- **Expired Invitations**: Test invitation expiry handling
- **Permission Violations**: Test unauthorized access attempts
- **Data Corruption**: Test system resilience to data issues

#### **Security Testing:**
- **Token Security**: Test invitation token security
- **Permission Bypass**: Attempt to bypass permission systems
- **Role Escalation**: Test for role escalation vulnerabilities
- **Data Access**: Verify proper data isolation between agencies

---

## Phase 8: Deployment & Monitoring

### **Timeline: 1 Day**

### **8.1 Production Deployment**

#### **Pre-Deployment Checklist:**
- **Code Review**: Complete code review of all changes
- **Testing Sign-off**: Ensure all tests pass in staging environment
- **Data Migration Plan**: Finalize production data migration strategy
- **Rollback Plan**: Ensure rollback plan is ready and tested

#### **Deployment Strategy:**
- **Feature Flag Deployment**: Deploy with feature flags to control rollout
- **Gradual Rollout**: Enable new system for small percentage of users initially
- **Monitoring Setup**: Ensure comprehensive monitoring is active
- **Support Readiness**: Ensure support team is ready for user questions

### **8.2 Post-Deployment Monitoring**

#### **System Monitoring:**
- **Performance Metrics**: Monitor system performance and response times
- **Error Rates**: Track error rates and investigate any spikes
- **User Activity**: Monitor user activity patterns for anomalies
- **Database Performance**: Monitor database query performance

#### **User Experience Monitoring:**
- **Invitation Success Rates**: Track team invitation success rates
- **Role Assignment**: Monitor role assignment success
- **Dashboard Access**: Track dashboard access patterns
- **Support Tickets**: Monitor support ticket volume and types

### **8.3 User Communication**

#### **User Notification:**
- **Feature Announcement**: Communicate new team invitation experience
- **Benefit Highlighting**: Emphasize improved professional experience
- **Support Information**: Provide clear support channels for questions
- **Documentation Updates**: Update all user-facing documentation

#### **Team Training:**
- **Support Team Training**: Train support team on new system
- **Internal Team Training**: Ensure all team members understand changes
- **Troubleshooting Guide**: Create troubleshooting guide for common issues
- **FAQ Preparation**: Prepare FAQ for anticipated user questions

---

## Clerk Dashboard Manual Changes

### **Timeline: 1 Hour**

### **1. Webhook Configuration**
- **Remove Organization Webhooks**: Disable organization-related webhook events
- **Simplify User Webhooks**: Keep only user.created and user.updated events
- **Update Webhook URL**: Ensure webhook endpoint is correctly configured
- **Test Webhook Delivery**: Verify webhooks are being delivered correctly

### **2. Organization Settings**
- **Disable Organization Features**: Turn off organization-related features if possible
- **Keep User Management**: Maintain individual user authentication features
- **Review Permissions**: Ensure user permissions are appropriate
- **Clean Up Settings**: Remove unnecessary organization-specific settings

### **3. Email Templates (Optional)**
- **User Invitation Templates**: Keep standard user invitation templates
- **Remove Organization Templates**: Remove organization-specific email templates
- **Custom Templates**: Consider custom templates for enhanced branding
- **Template Testing**: Test remaining email templates

### **4. Security Settings**
- **Authentication Requirements**: Review and maintain security requirements
- **Session Management**: Ensure session management settings are appropriate
- **API Access**: Review API access permissions and keys
- **Audit Logs**: Enable audit logging for security monitoring

---

## Rollback Plan

### **Emergency Rollback Procedure**

#### **Immediate Actions (< 30 minutes):**
1. **Feature Flag Disable**: Immediately disable feature flags to revert to old system
2. **DNS/Route Rollback**: Revert any routing changes if deployed
3. **Database Backup Restore**: Restore database backup if data corruption detected
4. **Service Health Check**: Verify all services are functioning properly

#### **Data Recovery (< 2 hours):**
1. **User Data Verification**: Verify all user data is intact
2. **Relationship Restoration**: Restore any lost user-agency relationships
3. **Permission Verification**: Verify all user permissions are correct
4. **Project Access**: Ensure all project access is restored

#### **Communication Plan:**
1. **Internal Team**: Immediately notify all team members of rollback
2. **User Communication**: Prepare user communication about temporary issues
3. **Support Team**: Brief support team on rollback and expected user questions
4. **Stakeholder Update**: Update stakeholders on rollback decision and next steps

### **Post-Rollback Analysis**
1. **Root Cause Analysis**: Identify what caused the need for rollback
2. **Fix Planning**: Plan fixes for identified issues
3. **Testing Enhancement**: Improve testing to catch issues earlier
4. **Rollback Lessons**: Document lessons learned for future deployments

---

## Success Metrics

### **Technical Metrics**
- **Migration Success Rate**: 100% of users successfully migrated
- **System Performance**: No degradation in system performance
- **Error Rates**: Error rates remain within normal parameters
- **Invitation Success**: >95% team invitation success rate

### **Business Metrics**
- **User Satisfaction**: Maintain or improve user satisfaction scores
- **Feature Adoption**: Team invitation feature adoption rate
- **Support Tickets**: No significant increase in support ticket volume
- **Revenue Impact**: No negative impact on subscription revenue

### **User Experience Metrics**
- **Invitation Completion**: High completion rate for team invitations
- **Dashboard Access**: Smooth dashboard access for all user types
- **Feature Usage**: Continued usage of all existing features
- **Professional Experience**: Positive feedback on improved invitation experience

---

## Timeline Summary

| Phase | Duration | Key Activities |
|-------|----------|----------------|
| **Pre-Migration** | 1-2 days | Backup, preparation, team briefing |
| **Phase 1** | 1-2 days | Database schema updates |
| **Phase 2** | 1 day | Data migration |
| **Phase 3** | 2-3 days | Custom agency management |
| **Phase 4** | 3-4 days | Team invitation system |
| **Phase 5** | 2 days | Role management updates |
| **Phase 6** | 2-3 days | Remove Clerk dependencies |
| **Phase 7** | 2-3 days | Testing & validation |
| **Phase 8** | 1 day | Deployment & monitoring |

**Total Timeline: 12-18 days (2.5-3.5 weeks)**

---

## Risk Mitigation

### **High-Risk Areas**
1. **Data Migration**: Risk of data loss or corruption during migration
2. **User Experience**: Risk of disrupting existing user workflows
3. **System Performance**: Risk of performance degradation
4. **Email Delivery**: Risk of invitation emails not being delivered

### **Mitigation Strategies**
1. **Comprehensive Testing**: Extensive testing in staging environment
2. **Gradual Rollout**: Feature flags for controlled deployment
3. **Backup Strategy**: Complete data backups before migration
4. **Rollback Plan**: Tested rollback procedure for emergency situations
5. **Monitoring**: Comprehensive monitoring and alerting
6. **Communication**: Clear communication with users about changes

---

This implementation plan provides a comprehensive, step-by-step approach to migrating from Clerk Organizations to a custom role management system while maintaining the high-quality user experience and adding the benefit of no default roles for better revenue protection.