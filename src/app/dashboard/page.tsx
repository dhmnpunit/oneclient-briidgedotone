"use client";

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUserRole } from '@/hooks/useUserRole';

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { role, loading, hasAgency } = useUserRole();
  const [retryCount, setRetryCount] = useState(0);
  
  const isPostCheckout = searchParams.get('checkout') === 'success';
  const provider = searchParams.get('provider'); // 'dodo' or null

  useEffect(() => {
    if (loading) return;
    
    // Log successful checkout with provider info
    if (isPostCheckout && provider) {
      console.log(`Successful checkout completed via ${provider} payment provider`);
    }

    if (role === 'freelancer') {
      router.push('/freelancer/dashboard');
    } else if (role === 'agency_owner') {
      // Check if agency owner has created their agency
      if (!hasAgency) {
        router.push('/create-agency');
      } else {
        router.push('/agency-owner/dashboard');
      }
    } else if (role === 'agency_member') {
      router.push('/agency-member/dashboard');
    } else if (role === 'client') {
      router.push('/client/dashboard');
    } else {
      // No role found - if post-checkout, wait and retry with proper timing
      if (isPostCheckout && retryCount < 5) {
        // Don't redirect immediately - let the retry effect handle the timing
        return;
      }
      router.push('/subscribe');
    }
  }, [role, loading, hasAgency, router, isPostCheckout]);

  // Separate effect for retry logic to avoid race conditions
  useEffect(() => {
    if (isPostCheckout && !role && !loading && retryCount < 5) {
      const timeoutId = setTimeout(() => {
        setRetryCount(prev => prev + 1);
      }, 3000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [retryCount, isPostCheckout, role, loading]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">
          {isPostCheckout && retryCount > 0 
            ? `Processing payment... (${retryCount}/5)`
            : role === 'agency_owner' && !hasAgency
            ? 'Setting up your agency...'
            : 'Redirecting to your dashboard...'
          }
        </p>
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <DashboardContent />
    </Suspense>
  );
}