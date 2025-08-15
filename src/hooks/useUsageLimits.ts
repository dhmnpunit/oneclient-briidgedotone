'use client';

import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";

export function useUsageLimits() {
  const { user } = useUser();
  
  const usage = useQuery(
    api.usageLimits.getUserUsage,
    user?.id ? { ownerId: user.id } : "skip"
  );

  return {
    usage,
    loading: usage === undefined,
    canAddClients: usage?.canAddClients ?? false,
    canAddTeamMembers: usage?.canAddTeamMembers ?? false,
  };
}