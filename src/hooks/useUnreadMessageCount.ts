import React from 'react';
import { useQuery } from 'convex/react';
import { useUser } from '@clerk/nextjs';
import { api } from '../../convex/_generated/api';

export function useUnreadMessageCount() {
  const { user, isLoaded } = useUser();
  
  // Only query if user is loaded and authenticated
  const unreadCount = useQuery(
    api.messages.getTotalUnreadMessageCount,
    isLoaded && user ? undefined : "skip"
  );
  
  // Debug logging (remove in production)
  React.useEffect(() => {
    if (isLoaded && user) {
      console.log('Unread message count:', unreadCount);
    }
  }, [unreadCount, isLoaded, user]);
  
  return {
    unreadCount: unreadCount ?? 0,
    hasUnreadMessages: (unreadCount ?? 0) > 0
  };
}