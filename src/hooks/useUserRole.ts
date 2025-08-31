'use client';

import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";

export function useUserRole() {
  const { user, isLoaded } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);
  
  // Check if agency owner has an agency
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  
  const loading = !isLoaded || convexUser === undefined;
  const role = convexUser?.businessRole || null;
  const hasRole = !!role;
  const hasAccess = role === 'freelancer' || role === 'agency_owner' || role === 'agency_member' || role === 'client';
  const isPaid = hasAccess; // Backward compatibility
  
  // For agency owners, check if they have an agency
  const hasAgency = role === 'agency_owner' ? !!userMembership?.agency : true;
  
  // Enhanced logging for production debugging
  if (typeof window !== 'undefined') {
    console.log('[useUserRole] Query state:', {
      isLoaded,
      hasUser: !!user,
      userId: user?.id,
      convexUserLoaded: convexUser !== undefined,
      role,
      hasRole,
      timestamp: new Date().toISOString()
    });
  }
  
  return {
    role,
    loading,
    hasRole,
    isPaid,
    hasAccess,
    hasAgency
  };
}