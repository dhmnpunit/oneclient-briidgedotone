'use client';

import { useEffect, useRef } from 'react';
import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

/**
 * Component that ensures Clerk metadata stays in sync with Convex user role
 * This runs on every page load to keep Clerk and Convex in sync
 */
export function UserRoleSync() {
  const { user } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);
  const hasSynced = useRef(false);

  useEffect(() => {
    // Only sync once per session and when we have all required data
    if (!user || !convexUser || hasSynced.current) {
      return;
    }

    // If user has a role in Convex but Clerk metadata doesn't match, sync it
    if (convexUser.businessRole && user.unsafeMetadata?.role !== convexUser.businessRole) {
      console.log('Syncing role to Clerk metadata:', convexUser.businessRole);
      
      user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          role: convexUser.businessRole,
        },
      }).then(() => {
        console.log('Successfully synced role to Clerk');
        hasSynced.current = true;
      }).catch((error) => {
        console.error('Failed to sync role to Clerk:', error);
      });
    } else if (convexUser.businessRole && user.unsafeMetadata?.role === convexUser.businessRole) {
      // Already synced
      hasSynced.current = true;
    }
  }, [user, convexUser]);

  return null; // This is a utility component with no UI
}