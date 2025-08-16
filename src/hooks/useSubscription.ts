'use client';

import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";

interface Subscription {
  _id: string;
  ownerId: string;
  customerId: string;
  subscriptionId: string;
  planType: 'freelancer' | 'team_small' | 'team_large';
  status: 'active' | 'canceled' | 'past_due' | 'unpaid';
  currentPeriodStart: number;
  currentPeriodEnd: number;
  createdAt: number;
  updatedAt: number;
}

export interface SubscriptionStatus {
  hasSubscription: boolean;
  isActive: boolean;
  planType: 'freelancer' | 'team_small' | 'team_large' | null;
  subscription: Subscription | null;
  requiresSubscription: boolean;
  loading: boolean;
}

export function useSubscription(): SubscriptionStatus {
  const { user, isLoaded } = useUser();
  
  // Get current user's business role and details
  const convexUser = useQuery(api.users.getCurrentUser);
  
  // Get subscription data
  const subscription = useQuery(
    api.subscriptions.getCurrentSubscription,
    user?.id ? { ownerId: user.id } : "skip"
  );

  // Loading state
  if (!isLoaded || convexUser === undefined || subscription === undefined) {
    return {
      hasSubscription: false,
      isActive: false,
      planType: null,
      subscription: null,
      requiresSubscription: false,
      loading: true,
    };
  }

  // Determine if this user type requires a subscription
  const userBusinessRole = convexUser?.businessRole;
  const requiresSubscription = userBusinessRole === 'freelancer' || userBusinessRole === 'agency_owner' || userBusinessRole === 'pending';
  
  // Check subscription status - be flexible with Polar status values
  const hasSubscription = !!subscription;
  const isActive = subscription ? (
    subscription.status === 'active' || 
    subscription.status === 'trialing' || 
    subscription.status === 'completed'
  ) : false;
  const planType = subscription?.planType || null;

  return {
    hasSubscription,
    isActive,
    planType,
    subscription,
    requiresSubscription,
    loading: false,
  };
}