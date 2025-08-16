# Settings Page Implementation Plan

## 🎯 Overview

Transform the existing mock-data-based settings pages into fully functional, integrated settings management system using Clerk for authentication and Convex for data persistence, while maintaining our custom UI components.

## 📊 Current State Analysis

### ✅ What's Already Built
- **Complete UI/UX**: 817+ lines of professional React components
- **Role-Based Pages**: Separate settings for Agency Owner, Agency Member, Freelancer, and Client
- **Comprehensive Features**: Profile, Notifications, Security, Billing tabs
- **Responsive Design**: Mobile-friendly layouts with proper accessibility
- **Form Validation**: UI ready for real data integration

### 🔴 What Needs Integration
- **User Data**: Currently using hardcoded mock data
- **Persistence**: No database storage for preferences
- **Authentication**: Not connected to Clerk user management
- **Security Features**: 2FA, password changes not functional
- **Session Management**: Mock device sessions need real data

## 🏗️ Implementation Phases

### **Phase 1: Database Schema Updates** (Day 1 Morning)
**Duration: 2-3 hours**

#### 1.1 Extend User Schema
```typescript
// convex/schema.ts - Add to existing users table
users: defineTable({
  // Existing fields
  clerkId: v.string(),
  email: v.string(),
  name: v.optional(v.string()),
  avatar: v.optional(v.string()),
  businessRole: v.union(...),
  agencyId: v.optional(v.string()),
  
  // NEW: Profile fields
  company: v.optional(v.string()),
  jobTitle: v.optional(v.string()),
  bio: v.optional(v.string()),
  location: v.optional(v.string()),
  phone: v.optional(v.string()),
  
  // NEW: Notification preferences
  notificationSettings: v.optional(v.object({
    emailNotifications: v.boolean(),
    projectUpdates: v.boolean(),
    teamMessages: v.boolean(),
    clientMessages: v.boolean(),
    invoiceNotifications: v.boolean(),
    taskUpdates: v.boolean(),
    marketingEmails: v.boolean(),
  })),
  
  // NEW: UI preferences
  uiPreferences: v.optional(v.object({
    theme: v.union(v.literal("light"), v.literal("dark"), v.literal("system")),
    language: v.string(),
    timezone: v.string(),
    dateFormat: v.string(),
    currency: v.string(),
  })),
  
  // Metadata
  createdAt: v.number(),
  updatedAt: v.number(),
  lastLoginAt: v.optional(v.number()),
  profileCompletedAt: v.optional(v.number()),
})
```

#### 1.2 Create User Preferences Table (Optional - for complex settings)
```typescript
// If preferences become complex, separate table
userPreferences: defineTable({
  userId: v.string(), // Clerk user ID
  category: v.string(), // "notifications", "ui", "privacy", etc.
  settings: v.any(), // JSON object with category-specific settings
  updatedAt: v.number(),
})
.index("by_user", ["userId"])
.index("by_user_category", ["userId", "category"])
```

### **Phase 2: Convex Functions** (Day 1 Afternoon)
**Duration: 3-4 hours**

#### 2.1 Query Functions
```typescript
// convex/userSettings.ts

import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get complete user profile with settings
export const getUserProfile = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    return user;
  },
});

// Get notification settings
export const getNotificationSettings = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    return user?.notificationSettings || {
      emailNotifications: true,
      projectUpdates: true,
      teamMessages: true,
      clientMessages: true,
      invoiceNotifications: true,
      taskUpdates: false,
      marketingEmails: false,
    };
  },
});
```

#### 2.2 Mutation Functions
```typescript
// Update user profile
export const updateProfile = mutation({
  args: {
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    bio: v.optional(v.string()),
    location: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    if (!user) throw new Error("User not found");
    
    // Validate phone number format if provided
    if (args.phone && !isValidPhoneNumber(args.phone)) {
      throw new Error("Invalid phone number format");
    }
    
    await ctx.db.patch(user._id, {
      ...args,
      updatedAt: Date.now(),
      profileCompletedAt: user.profileCompletedAt || Date.now(),
    });
    
    return { success: true };
  },
});

// Update notification settings
export const updateNotificationSettings = mutation({
  args: {
    emailNotifications: v.optional(v.boolean()),
    projectUpdates: v.optional(v.boolean()),
    teamMessages: v.optional(v.boolean()),
    clientMessages: v.optional(v.boolean()),
    invoiceNotifications: v.optional(v.boolean()),
    taskUpdates: v.optional(v.boolean()),
    marketingEmails: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    if (!user) throw new Error("User not found");
    
    const currentSettings = user.notificationSettings || {};
    const updatedSettings = { ...currentSettings, ...args };
    
    await ctx.db.patch(user._id, {
      notificationSettings: updatedSettings,
      updatedAt: Date.now(),
    });
    
    return { success: true };
  },
});

// Update UI preferences
export const updateUIPreferences = mutation({
  args: {
    theme: v.optional(v.union(v.literal("light"), v.literal("dark"), v.literal("system"))),
    language: v.optional(v.string()),
    timezone: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
    currency: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    if (!user) throw new Error("User not found");
    
    const currentPrefs = user.uiPreferences || {};
    const updatedPrefs = { ...currentPrefs, ...args };
    
    await ctx.db.patch(user._id, {
      uiPreferences: updatedPrefs,
      updatedAt: Date.now(),
    });
    
    // Apply theme immediately if changed
    if (args.theme) {
      // This will be handled by the frontend
      return { success: true, themeChanged: true };
    }
    
    return { success: true };
  },
});

// Helper function
function isValidPhoneNumber(phone: string): boolean {
  // Basic phone validation - can be enhanced
  const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/;
  return phoneRegex.test(phone);
}
```

### **Phase 3: Clerk Integration** (Day 2 Morning)
**Duration: 3-4 hours**

#### 3.1 Profile Data Integration
```typescript
// src/app/[role]/settings/page.tsx updates

import { useUser, useAuth } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';

export default function SettingsPage() {
  const { user, isLoaded: clerkLoaded } = useUser();
  const { userId } = useAuth();
  
  // Get additional profile data from Convex
  const convexProfile = useQuery(api.userSettings.getUserProfile);
  const updateProfile = useMutation(api.userSettings.updateProfile);
  
  // Combine Clerk and Convex data
  const [profile, setProfile] = useState({
    // From Clerk (read-only in our UI)
    name: user?.fullName || '',
    email: user?.primaryEmailAddress?.emailAddress || '',
    avatar: user?.imageUrl || '',
    clerkId: user?.id || '',
    
    // From Convex (editable)
    company: convexProfile?.company || '',
    jobTitle: convexProfile?.jobTitle || '',
    bio: convexProfile?.bio || '',
    location: convexProfile?.location || '',
    phone: convexProfile?.phone || '',
  });
  
  // Update only Convex fields
  const handleProfileSave = async () => {
    try {
      await updateProfile({
        company: profile.company,
        jobTitle: profile.jobTitle,
        bio: profile.bio,
        location: profile.location,
        phone: profile.phone,
      });
      
      // Update Clerk fields if needed
      if (profile.name !== user?.fullName) {
        await user?.update({
          firstName: profile.name.split(' ')[0],
          lastName: profile.name.split(' ').slice(1).join(' '),
        });
      }
      
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };
  
  // ... rest of component
}
```

#### 3.2 Avatar Upload Integration
```typescript
// Avatar upload handler
const handleAvatarUpload = async (file: File) => {
  try {
    // Upload to Clerk
    await user?.setProfileImage({ file });
    
    // Clerk will automatically update user.imageUrl
    // Optionally store in Convex for caching
    
    toast.success('Avatar updated successfully');
  } catch (error) {
    toast.error('Failed to upload avatar');
  }
};
```

#### 3.3 Security Features Integration
```typescript
// src/components/settings/SecuritySettings.tsx

import { useUser, useSessionList, useAuth } from '@clerk/nextjs';

export function SecuritySettings() {
  const { user } = useUser();
  const { sessions, isLoaded, setActive } = useSessionList();
  
  // Password Change - Redirect to Clerk
  const handlePasswordChange = () => {
    // Option 1: Redirect to Clerk's account portal
    window.location.href = '/user-profile/security';
    
    // Option 2: Use Clerk's password update (requires current password)
    // This is typically done through Clerk's UI components
  };
  
  // 2FA Setup
  const handle2FASetup = async () => {
    // Check if 2FA is already enabled
    const has2FA = user?.twoFactorEnabled;
    
    if (has2FA) {
      // Disable 2FA (requires re-authentication)
      window.location.href = '/user-profile/security';
    } else {
      // Enable 2FA - redirect to Clerk's 2FA setup
      window.location.href = '/user-profile/security';
    }
  };
  
  // Session Management
  const handleRevokeSession = async (sessionId: string) => {
    try {
      const session = sessions?.find(s => s.id === sessionId);
      await session?.revoke();
      toast.success('Session revoked successfully');
    } catch (error) {
      toast.error('Failed to revoke session');
    }
  };
  
  // Sign out all other devices
  const handleSignOutAllDevices = async () => {
    try {
      const currentSessionId = sessions?.find(s => s.status === 'active')?.id;
      
      for (const session of sessions || []) {
        if (session.id !== currentSessionId) {
          await session.revoke();
        }
      }
      
      toast.success('Signed out from all other devices');
    } catch (error) {
      toast.error('Failed to sign out other devices');
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Password Section */}
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>
            Manage your password settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Password last changed: {user?.updatedAt ? formatDate(user.updatedAt) : 'Never'}
          </p>
          <Button onClick={handlePasswordChange}>
            Change Password
          </Button>
        </CardContent>
      </Card>
      
      {/* 2FA Section */}
      <Card>
        <CardHeader>
          <CardTitle>Two-Factor Authentication</CardTitle>
          <CardDescription>
            Add an extra layer of security to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">
                Status: {user?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
              </p>
              <p className="text-sm text-muted-foreground">
                {user?.twoFactorEnabled 
                  ? 'Your account is protected with 2FA'
                  : 'Enable 2FA for enhanced security'}
              </p>
            </div>
            <Button 
              onClick={handle2FASetup}
              variant={user?.twoFactorEnabled ? 'destructive' : 'default'}
            >
              {user?.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>
            Manage your active sessions across devices
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sessions?.map((session) => (
            <div key={session.id} className="flex items-center justify-between p-4 border rounded">
              <div>
                <p className="font-medium">
                  {session.latestActivity?.deviceType || 'Unknown Device'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {session.latestActivity?.city}, {session.latestActivity?.country}
                  {' • '}
                  Last active: {formatDate(session.lastActiveAt)}
                </p>
                <p className="text-xs text-muted-foreground">
                  IP: {session.latestActivity?.ipAddress}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {session.status === 'active' ? (
                  <Badge variant="success">Current</Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRevokeSession(session.id)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
        <CardFooter>
          <Button 
            variant="destructive" 
            onClick={handleSignOutAllDevices}
            className="ml-auto"
          >
            Sign Out All Other Devices
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
```

### **Phase 4: Component Updates** (Day 2 Afternoon)
**Duration: 4-5 hours**

#### 4.1 Create Reusable Hooks
```typescript
// src/hooks/useSettings.ts

import { useUser } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';

export function useSettings() {
  const { user, isLoaded: clerkLoaded } = useUser();
  const convexProfile = useQuery(api.userSettings.getUserProfile);
  const notificationSettings = useQuery(api.userSettings.getNotificationSettings);
  const uiPreferences = useQuery(api.userSettings.getUIPreferences);
  
  const updateProfile = useMutation(api.userSettings.updateProfile);
  const updateNotifications = useMutation(api.userSettings.updateNotificationSettings);
  const updatePreferences = useMutation(api.userSettings.updateUIPreferences);
  
  const isLoading = !clerkLoaded || convexProfile === undefined;
  
  return {
    // Combined data
    profile: {
      // Clerk data (read-only)
      clerkId: user?.id,
      name: user?.fullName,
      email: user?.primaryEmailAddress?.emailAddress,
      avatar: user?.imageUrl,
      emailVerified: user?.primaryEmailAddress?.verification?.status === 'verified',
      twoFactorEnabled: user?.twoFactorEnabled,
      
      // Convex data (editable)
      ...convexProfile,
    },
    
    notificationSettings,
    uiPreferences,
    
    // Actions
    updateProfile,
    updateNotifications,
    updatePreferences,
    updateAvatar: async (file: File) => user?.setProfileImage({ file }),
    
    // States
    isLoading,
    isClerkLoaded: clerkLoaded,
    isConvexLoaded: convexProfile !== undefined,
  };
}
```

#### 4.2 Update Settings Page Components
```typescript
// Refactor each settings page to use the new hook

// src/app/agency-owner/settings/page.tsx
export default function SettingsPage() {
  const {
    profile,
    notificationSettings,
    uiPreferences,
    updateProfile,
    updateNotifications,
    updatePreferences,
    updateAvatar,
    isLoading
  } = useSettings();
  
  if (isLoading) {
    return <SettingsPageSkeleton />;
  }
  
  // Use real data instead of mock
  // Keep all existing UI components
  // Just replace data sources and handlers
}
```

### **Phase 5: Testing & Validation** (Day 3)
**Duration: 4-5 hours**

#### 5.1 Test Scenarios
- [ ] Profile update saves to Convex
- [ ] Avatar upload works through Clerk
- [ ] Notification settings persist
- [ ] UI preferences apply immediately
- [ ] Session management works correctly
- [ ] 2FA setup redirects properly
- [ ] Password change flow works
- [ ] Role-based settings access works

#### 5.2 Error Handling
- [ ] Network failures handled gracefully
- [ ] Validation errors shown clearly
- [ ] Loading states during saves
- [ ] Success confirmations
- [ ] Rollback on failures

#### 5.3 Performance Testing
- [ ] Settings load quickly
- [ ] Updates are optimistic
- [ ] Images load efficiently
- [ ] No unnecessary re-renders

## 📊 Data Flow Architecture

### Profile Update Flow
```
User Input → React State → Validation → Convex Mutation → Database
                ↓                            ↓
         Optimistic Update            Success/Error Response
                ↓                            ↓
           UI Update                   Toast Notification
```

### Clerk Integration Flow
```
Clerk User Object → React Component → Combined with Convex Data
        ↓                                      ↓
   Avatar/Email/Name                    Additional Fields
        ↓                                      ↓
   Read-Only Display                    Editable Forms
```

### Security Operations Flow
```
Security Action → Clerk API → Response
       ↓              ↓          ↓
Password Change   2FA Setup   Session Mgmt
       ↓              ↓          ↓
  Redirect to    Redirect    Direct API
  Clerk Portal   to Portal      Call
```

## 🎯 Success Metrics

### Functional Requirements
- [ ] All mock data replaced with real data
- [ ] Profile updates persist to database
- [ ] Notification settings work correctly
- [ ] Security features functional
- [ ] Avatar upload working
- [ ] Session management operational

### Performance Requirements
- [ ] Settings page loads < 2 seconds
- [ ] Updates complete < 1 second
- [ ] No UI freezing during operations
- [ ] Optimistic updates feel instant

### User Experience Requirements
- [ ] Maintain existing UI design
- [ ] Clear feedback on actions
- [ ] Intuitive error messages
- [ ] Smooth transitions
- [ ] Mobile responsive

## 🚀 Deployment Checklist

### Pre-Deployment
- [ ] Schema migrations complete
- [ ] Convex functions deployed
- [ ] Environment variables set
- [ ] Clerk webhooks configured

### Testing
- [ ] Unit tests for mutations
- [ ] Integration tests for flows
- [ ] Manual testing all features
- [ ] Cross-browser testing

### Post-Deployment
- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Gather user feedback
- [ ] Document known issues

## 📝 Notes

### Important Considerations
1. **Data Privacy**: Ensure sensitive data is properly protected
2. **Rate Limiting**: Implement rate limits on profile updates
3. **Audit Logging**: Track all security-related actions
4. **Backward Compatibility**: Ensure existing users' data migrates smoothly

### Future Enhancements
- [ ] Profile completion progress indicator
- [ ] Advanced privacy settings
- [ ] Data export functionality
- [ ] API access for settings
- [ ] Webhook notifications for changes

---

This implementation plan ensures a smooth transition from mock data to a fully integrated settings system while maintaining the existing UI design and user experience.