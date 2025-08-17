"use client";

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';

function DashboardRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoaded: clerkLoaded } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);
  
  // Check if this is a post-checkout redirect
  const isPostCheckout = searchParams.get('checkout') === 'success';
  const isSetupComplete = searchParams.get('setup') === 'complete';

  useEffect(() => {
    console.log('Dashboard Debug:', {
      clerkLoaded,
      user: user?.id,
      convexUser: convexUser ? { id: convexUser._id, role: convexUser.businessRole } : convexUser,
      isPostCheckout
    });

    // Wait for Clerk to load
    if (!clerkLoaded) return;
    
    // If no Clerk user, redirect to sign-in
    if (!user) {
      router.push('/sign-in');
      return;
    }

    // Special case: If this is a post-checkout redirect and user has no role yet,
    // wait a bit for the webhook to process
    if (isPostCheckout && convexUser && !convexUser.businessRole) {
      console.log('Post-checkout: User has no role yet, waiting 3 seconds for webhook...');
      setTimeout(() => {
        // Force a page refresh to get updated user data
        window.location.reload();
      }, 3000);
      return;
    }

    // Check if user exists in Convex and has a role
    if (convexUser) {
      if (convexUser.businessRole) {
        
        // User has a role - redirect to appropriate dashboard
        switch (convexUser.businessRole) {
          case 'agency_owner':
            // Check if agency owner has created their agency
            if (!convexUser.customAgencyId && !convexUser.agencyId) {
              router.push('/create-agency');
            } else {
              router.push('/agency-owner/dashboard');
            }
            break;
          case 'agency_member':
            router.push('/agency-member/dashboard');
            break;
          case 'freelancer':
            router.push('/freelancer/dashboard');
            break;
          case 'client':
            router.push('/client/dashboard');
            break;
          default:
            // Unknown role - go to subscribe
            router.push('/subscribe');
        }
      } else {
        // User exists but no role - go to subscribe
        router.push('/subscribe');
      }
    } else if (convexUser === null) {
      // User doesn't exist in Convex yet - go to subscribe
      // This happens for brand new sign-ups
      router.push('/subscribe');
    }
    // If convexUser is undefined, we're still loading - wait
  }, [clerkLoaded, user, convexUser, router]);

  // Loading state
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}

export default function SmartDashboardRedirect() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <DashboardRedirectContent />
    </Suspense>
  );
}