"use client";

import React, { useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from "@/components/ui/button";
import { User, Mail, ArrowRight, LogOut } from 'lucide-react';
import { DODO_PLANS } from '@/lib/dodo-config';
import { useRouter } from 'next/navigation';

export default function FreelancerSettingsPage() {
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  
  // Get subscription data
  const subscription = useQuery(
    api.subscriptions.getSubscriptionDetails,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Get real usage data
  const usageData = useQuery(
    api.usageLimits.getUserUsage,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Use real usage data, with fallback for loading states
  const usage = usageData || {
    clientCount: 0,
    clientLimit: 10,
  };

  if (!isLoaded || !user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account and business preferences</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Profile */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-start gap-3 mb-4">
            <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
              {user?.imageUrl ? (
                <img 
                  src={user.imageUrl} 
                  alt={user.fullName || ''} 
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium text-[#444]">{user?.fullName || 'User'}</p>
              <p className="text-sm text-gray-500">Freelancer</p>
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <Mail className="h-3 w-3" />
                {user?.primaryEmailAddress?.emailAddress || 'No email'}
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => openUserProfile()}
            >
              Manage Account
            </Button>
          </div>
        </div>

        {/* Subscription */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-[#444]">Subscription</h3>
            <Button 
              onClick={() => router.push('/freelancer/billing')}
              size="sm"
            >
              Manage Billing
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
          
          {subscription ? (
            <div className="space-y-3">
              <div>
                <p className="font-medium text-[#444]">{DODO_PLANS.freelancer.name}</p>
                <p className="text-sm text-gray-600">
                  ${DODO_PLANS.freelancer.monthlyPrice}/month
                  {subscription.daysUntilRenewal && ` • Renews in ${subscription.daysUntilRenewal} days`}
                </p>
              </div>
              
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Clients</span>
                  <span>{usage.clientCount}/{usage.clientLimit}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div 
                    className={`h-1.5 rounded-full ${
                      (usage.clientCount / usage.clientLimit) > 0.8 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(usage.clientCount / usage.clientLimit * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {usage.clientLimit - usage.clientCount} client slots available
                </p>
              </div>
            </div>
          ) : (
            <p className="text-gray-600">No active subscription</p>
          )}
        </div>
        
        {/* Logout Section */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-[#444] mb-1">Sign Out</h3>
              <p className="text-sm text-gray-500">Sign out of your account</p>
            </div>
            <Button 
              variant="outline" 
              onClick={() => signOut()}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
        
      </div>
    </div>
  );
}