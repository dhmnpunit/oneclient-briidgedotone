'use client';

import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import PricingSection from '../../components/landing/PricingSection';
import { useSubscription } from '@/hooks/useSubscription';

export default function SubscribePage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const { hasSubscription, isActive, requiresSubscription, loading: subscriptionLoading } = useSubscription();

  useEffect(() => {
    // Redirect non-authenticated users to sign-up
    if (isLoaded && !user) {
      router.push('/sign-up');
      return;
    }

    // Redirect users with active subscriptions to dashboard
    if (isLoaded && user && !subscriptionLoading && hasSubscription && isActive) {
      router.push('/dashboard');
      return;
    }
  }, [isLoaded, user, router, hasSubscription, isActive, subscriptionLoading]);

  // Loading state
  if (!isLoaded || subscriptionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-white">
      <PricingSection />
    </div>
  );
}