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
  const isPaid = role === 'freelancer' || role === 'agency_owner';
  
  // For agency owners, check if they have an agency
  const hasAgency = role === 'agency_owner' ? !!userMembership?.agency : true;
  
  return {
    role,
    loading,
    hasRole,
    isPaid,
    hasAgency
  };
}