"use client";

import React from 'react';
import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { BillingSection } from '@/components/settings/BillingSection';
import { NotificationsSection } from '@/components/settings/NotificationsSection';
import { Loader2 } from 'lucide-react';

export default function FreelancerSettingsPage() {
  const { user, isLoaded } = useUser();
  
  // Get subscription data
  const subscription = useQuery(
    api.subscriptions.getSubscriptionDetails,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Get notification settings
  const notificationSettings = useQuery(api.userSettings.getUserProfile);
  
  // Get client count for usage
  const clients = useQuery(
    api.clients.getClientsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Calculate usage
  const usage = {
    clientCount: clients?.length || 0,
    clientLimit: 10, // Freelancer limit
  };

  if (!isLoaded || !user) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-[#707070]" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-[#333333]">Settings</h1>
        
        <ProfileSection 
          role="Freelancer"
        />
        
        <BillingSection
          subscription={subscription}
          usage={usage}
          userRole="freelancer"
        />
        
        <NotificationsSection
          userRole="freelancer"
          initialSettings={notificationSettings?.notificationSettings}
        />
      </div>
    </div>
  );
}