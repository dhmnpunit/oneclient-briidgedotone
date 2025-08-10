"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';

export default function SmartDashboardRedirect() {
  const router = useRouter();
  const { user, isLoaded: clerkLoaded } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);

  useEffect(() => {
    // Wait for Clerk to load
    if (!clerkLoaded) return;
    
    // If no Clerk user, redirect to sign-in
    if (!user) {
      router.push('/sign-in');
      return;
    }

    // Check if user exists in Convex and has a role
    if (convexUser) {
      if (convexUser.businessRole) {
        // User has a role - redirect to appropriate dashboard
        switch (convexUser.businessRole) {
          case 'agency_owner':
            router.push('/agency-owner/dashboard');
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
            // Unknown role - go to onboarding
            router.push('/onboarding');
        }
      } else {
        // User exists but no role - go to onboarding
        router.push('/onboarding');
      }
    } else if (convexUser === null) {
      // User doesn't exist in Convex yet - go to onboarding
      // This happens for brand new sign-ups
      router.push('/onboarding');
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