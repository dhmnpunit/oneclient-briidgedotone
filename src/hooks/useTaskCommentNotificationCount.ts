import React from 'react';
import { useQuery } from 'convex/react';
import { useUser } from '@clerk/nextjs';
import { api } from '../../convex/_generated/api';

export function useTaskCommentNotificationCount() {
  const { user, isLoaded } = useUser();
  // Hook for managing task comment notifications in sidebar

  // Only query if user is loaded and authenticated
  const notificationCount = useQuery(
    api.dashboard.getTaskCommentNotificationCount,
    isLoaded && user ? { userId: user.id } : "skip"
  );

  // Debug logging (remove in production)
  React.useEffect(() => {
    if (isLoaded && user) {
      console.log('Task comment notification count:', notificationCount);
    }
  }, [notificationCount, isLoaded, user]);

  return {
    notificationCount: notificationCount ?? 0,
    hasTaskCommentNotifications: (notificationCount ?? 0) > 0
  };
}