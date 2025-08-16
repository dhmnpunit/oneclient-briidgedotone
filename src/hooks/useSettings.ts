import { useUser } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

export function useSettings() {
  const { user, isLoaded: clerkLoaded } = useUser();
  const convexProfile = useQuery(api.userSettings.getUserProfile);
  
  const updateProfile = useMutation(api.userSettings.updateProfile);
  const updateNotifications = useMutation(api.userSettings.updateNotificationSettings);
  const updatePreferences = useMutation(api.userSettings.updateUIPreferences);
  
  const isLoading = !clerkLoaded || convexProfile === undefined;
  
  // Combine Clerk and Convex data
  const profile = {
    // From Clerk (read-only)
    clerkId: user?.id,
    name: user?.fullName || '',
    email: user?.primaryEmailAddress?.emailAddress || '',
    avatar: user?.imageUrl || '',
    emailVerified: user?.primaryEmailAddress?.verification?.status === 'verified',
    twoFactorEnabled: user?.twoFactorEnabled,
    
    // From Convex (editable)
    company: convexProfile?.company || '',
    jobTitle: convexProfile?.jobTitle || '',
    bio: convexProfile?.bio || '',
    location: convexProfile?.location || '',
    phone: convexProfile?.phone || '',
    businessRole: convexProfile?.businessRole,
  };
  
  // Default notification settings if not set
  const notificationSettings = convexProfile?.notificationSettings || {
    emailNotifications: true,
    projectUpdates: true,
    teamMessages: true,
    clientMessages: true,
    invoiceNotifications: true,
    taskUpdates: false,
    marketingEmails: false,
  };
  
  // Default UI preferences if not set
  const uiPreferences = convexProfile?.uiPreferences || {
    theme: 'system',
    language: 'en',
    timezone: 'UTC',
    dateFormat: 'MM/DD/YYYY',
    currency: 'USD',
  };
  
  return {
    profile,
    notificationSettings,
    uiPreferences,
    
    // Actions
    updateProfile,
    updateNotifications,
    updatePreferences,
    updateAvatar: async (file: File) => {
      if (user) {
        await user.setProfileImage({ file });
        return { success: true };
      }
      return { success: false };
    },
    
    // States
    isLoading,
    isClerkLoaded: clerkLoaded,
    isConvexLoaded: convexProfile !== undefined,
  };
}