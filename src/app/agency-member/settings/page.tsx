"use client";

import React from 'react';
import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { OrganizationSection } from '@/components/settings/OrganizationSection';
import { NotificationsSection } from '@/components/settings/NotificationsSection';
import { Loader2 } from 'lucide-react';

export default function AgencyMemberSettingsPage() {
  const { user, isLoaded } = useUser();
  
  // Get agency data
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  const agency = userMembership?.agency;
  
  // Get notification settings
  const notificationSettings = useQuery(api.userSettings.getUserProfile);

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
          role="Agency Member"
          agencyName={agency?.name}
        />
        
        <OrganizationSection
          agencyId={agency?.id}
          agencyName={agency?.name}
          editable={false}
        />
        
        <NotificationsSection
          userRole="agency-member"
          initialSettings={notificationSettings?.notificationSettings}
        />
      </div>
    </div>
  );
}