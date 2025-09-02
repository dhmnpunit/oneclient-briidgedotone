"use client";

import React from 'react';
import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { OrganizationSection } from '@/components/settings/OrganizationSection';
import { BillingSection } from '@/components/settings/BillingSection';
import { NotificationsSection } from '@/components/settings/NotificationsSection';
import { Loader2 } from 'lucide-react';

export default function AgencyOwnerSettingsPage() {
  const { user, isLoaded } = useUser();
  
  // Get agency data
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  const agency = userMembership?.agency;
  
  // Get subscription data
  const subscription = useQuery(
    api.subscriptions.getSubscriptionDetails,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Get notification settings
  const notificationSettings = useQuery(api.userSettings.getUserProfile);
  
  // Mock usage data for now
  const usage = {
    teamMemberCount: 3,
    teamMemberLimit: 5,
    clientCount: 12,
    clientLimit: 75,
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
          role="Agency Owner"
          agencyName={agency?.name}
        />
        
        <OrganizationSection
          agencyId={agency?.id}
          agencyName={agency?.name}
          editable={true}
        />
        
        <BillingSection
          subscription={subscription}
          usage={usage}
          userRole="agency-owner"
        />
        
        <NotificationsSection
          userRole="agency-owner"
          initialSettings={notificationSettings?.notificationSettings}
        />
      </div>
    </div>
  );
}