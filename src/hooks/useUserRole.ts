'use client';

import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";

export function useUserRole() {
  const { user, isLoaded } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);
  
  const loading = !isLoaded || convexUser === undefined;
  const role = convexUser?.businessRole || null;
  const hasRole = !!role;
  const isPaid = role === 'freelancer' || role === 'agency_owner';
  
  return {
    role,
    loading,
    hasRole,
    isPaid
  };
}