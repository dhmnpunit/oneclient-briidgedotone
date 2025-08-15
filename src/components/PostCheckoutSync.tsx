'use client';

import { useEffect, Suspense } from 'react';
import { useUser } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSearchParams } from 'next/navigation';

function PostCheckoutSyncContent() {
  const { user } = useUser();
  const searchParams = useSearchParams();
  const convexUser = useQuery(api.users.getCurrentUser);
  
  const isPostCheckout = searchParams.get('checkout') === 'success';
  const isSetupComplete = searchParams.get('setup') === 'complete';

  useEffect(() => {
    if (!user || !convexUser || !isPostCheckout || !isSetupComplete) {
      return;
    }

    // If user has a role in Convex but Clerk metadata doesn't match, sync it
    if (convexUser.businessRole && user.unsafeMetadata?.role !== convexUser.businessRole) {
      console.log('Syncing role to Clerk:', convexUser.businessRole);
      
      user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          role: convexUser.businessRole,
        },
      }).catch(console.error);
    }
  }, [user, convexUser, isPostCheckout, isSetupComplete]);

  return null; // This is a utility component with no UI
}

export function PostCheckoutSync() {
  return (
    <Suspense fallback={null}>
      <PostCheckoutSyncContent />
    </Suspense>
  );
}