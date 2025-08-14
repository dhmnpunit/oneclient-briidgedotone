'use client';

import { useSubscription } from '../hooks/useSubscription';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

interface SubscriptionGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requiresActive?: boolean; // If true, requires active subscription. If false, allows past_due, trialing, etc.
}

export function SubscriptionGuard({ 
  children, 
  fallback,
  requiresActive = true 
}: SubscriptionGuardProps) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const { 
    hasSubscription, 
    isActive, 
    requiresSubscription, 
    loading 
  } = useSubscription();

  useEffect(() => {
    // Redirect non-authenticated users to sign-in
    if (isLoaded && !user) {
      router.push('/sign-in');
      return;
    }
  }, [isLoaded, user, router]);

  // Loading state
  if (!isLoaded || loading) {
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

  // User type doesn't require subscription (agency members, clients)
  if (!requiresSubscription) {
    return <>{children}</>;
  }

  // User requires subscription but doesn't have one
  if (!hasSubscription) {
    return fallback || <NoSubscriptionFallback />;
  }

  // User has subscription but it's not active (if strict mode)
  if (requiresActive && !isActive) {
    return fallback || <InactiveSubscriptionFallback />;
  }

  // All checks passed
  return <>{children}</>;
}

function NoSubscriptionFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md mx-auto text-center p-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Subscription Required</h2>
          <p className="text-gray-600 mb-6">
            You need an active subscription to access this feature. Choose a plan that works for you.
          </p>
          <div className="space-y-3">
            <a 
              href="/subscribe" 
              className="w-full inline-block bg-black text-white py-3 px-6 rounded-full font-semibold hover:bg-gray-800 transition-colors"
            >
              View Plans
            </a>
            <a 
              href="/dashboard" 
              className="w-full inline-block border border-gray-300 text-gray-700 py-2 px-6 rounded-full font-medium hover:bg-gray-50 transition-colors"
            >
              Back to Dashboard
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function InactiveSubscriptionFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md mx-auto text-center p-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Subscription Issue</h2>
          <p className="text-gray-600 mb-6">
            Your subscription is not active. Please update your payment method or contact support.
          </p>
          <div className="space-y-3">
            <a 
              href="/subscription" 
              className="w-full inline-block bg-black text-white py-3 px-6 rounded-full font-semibold hover:bg-gray-800 transition-colors"
            >
              Manage Subscription
            </a>
            <a 
              href="/dashboard" 
              className="w-full inline-block border border-gray-300 text-gray-700 py-2 px-6 rounded-full font-medium hover:bg-gray-50 transition-colors"
            >
              Back to Dashboard
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}