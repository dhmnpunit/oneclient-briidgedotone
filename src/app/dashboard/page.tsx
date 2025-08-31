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
    
    // Enhanced logging for production debugging
    console.log('[Dashboard] Effect triggered:', {
      role,
      loading,
      hasAgency,
      isPostCheckout,
      provider,
      retryCount,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV
    });
    
    // Log successful checkout with provider info
    if (isPostCheckout && provider) {
      console.log(`[Dashboard] Successful checkout completed via ${provider} payment provider`);
    }

    if (role === 'freelancer') {
      console.log('[Dashboard] Redirecting to freelancer dashboard');
      router.push('/freelancer/dashboard');
    } else if (role === 'agency_owner') {
      // Check if agency owner has created their agency
      if (!hasAgency) {
        console.log('[Dashboard] Redirecting to create agency');
        router.push('/create-agency');
      } else {
        console.log('[Dashboard] Redirecting to agency owner dashboard');
        router.push('/agency-owner/dashboard');
      }
    } else if (role === 'agency_member') {
      console.log('[Dashboard] Redirecting to agency member dashboard');
      router.push('/agency-member/dashboard');
    } else if (role === 'client') {
      console.log('[Dashboard] Redirecting to client dashboard');
      router.push('/client/dashboard');
    } else {
      // No role found - if post-checkout, wait and retry
      if (isPostCheckout && retryCount < 5) {
        console.log(`[Dashboard] No role found, retrying ${retryCount + 1}/5 in 5 seconds...`);
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
        }, 5000); // Increased from 3s to 5s for production
        return;
      }
      console.log('[Dashboard] No role found after retries, redirecting to subscribe');
      router.push('/subscribe');
    }
  }, [role, loading, hasAgency, router, isPostCheckout, retryCount]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">
          {isPostCheckout && retryCount > 0 
            ? `Processing payment... (${retryCount}/5) - Waiting for role assignment`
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