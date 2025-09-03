"use client";

import React, { useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Save, CreditCard, ArrowRight, Loader2 } from 'lucide-react';
import { DODO_PLANS } from '@/lib/dodo-config';
import { useRouter } from 'next/navigation';

export default function AgencyOwnerSettingsPage() {
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  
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
  
  // Local state
  const [agencyName, setAgencyName] = useState(agency?.name || '');
  const [notifications, setNotifications] = useState({
    emailNotifications: notificationSettings?.notificationSettings?.emailNotifications ?? true,
    projectUpdates: notificationSettings?.notificationSettings?.projectUpdates ?? true,
    teamMessages: notificationSettings?.notificationSettings?.teamMessages ?? true,
    clientMessages: notificationSettings?.notificationSettings?.clientMessages ?? true,
    invoiceNotifications: notificationSettings?.notificationSettings?.invoiceNotifications ?? true,
    marketingEmails: notificationSettings?.notificationSettings?.marketingEmails ?? false,
  });
  
  // Update mutations
  const updateAgency = useMutation(api.customAgencies.updateAgencyName);
  const updateNotificationsMutation = useMutation(api.userSettings.updateNotificationSettings);
  
  // Update local state when data loads
  React.useEffect(() => {
    if (agency?.name) setAgencyName(agency.name);
  }, [agency?.name]);
  
  React.useEffect(() => {
    if (notificationSettings?.notificationSettings) {
      setNotifications({
        emailNotifications: notificationSettings.notificationSettings.emailNotifications ?? true,
        projectUpdates: notificationSettings.notificationSettings.projectUpdates ?? true,
        teamMessages: notificationSettings.notificationSettings.teamMessages ?? true,
        clientMessages: notificationSettings.notificationSettings.clientMessages ?? true,
        invoiceNotifications: notificationSettings.notificationSettings.invoiceNotifications ?? true,
        marketingEmails: notificationSettings.notificationSettings.marketingEmails ?? false,
      });
    }
  }, [notificationSettings]);
  
  // Mock usage data for now
  const usage = {
    teamMemberCount: 3,
    teamMemberLimit: 5,
    clientCount: 12,
    clientLimit: 75,
  };

  const handleSaveAgency = async () => {
    if (!agency?.id || !agencyName.trim() || agencyName === agency.name) return;
    
    setIsSaving(true);
    try {
      await updateAgency({ agencyId: agency.id, name: agencyName.trim() });
    } catch (error) {
      console.error('Failed to save agency name:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotifications = async () => {
    setIsSaving(true);
    try {
      await updateNotificationsMutation(notifications);
    } catch (error) {
      console.error('Failed to save notifications:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleNotification = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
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
          <p className="text-muted-foreground">Manage your account and agency preferences</p>
        </div>
      </div>

      {/* Profile Section */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-[#444] mb-4">Profile</h3>
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
            {user?.imageUrl ? (
              <img 
                src={user.imageUrl} 
                alt={user.fullName || ''} 
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-8 w-8 text-gray-400" />
            )}
          </div>
          <div className="flex-1 space-y-2">
            <div>
              <p className="font-medium text-[#444]">{user?.fullName || 'User'}</p>
              <p className="text-sm text-gray-500">Agency Owner</p>
            </div>
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Mail className="h-3 w-3" />
              {user?.primaryEmailAddress?.emailAddress || 'No email'}
            </div>
            {agency?.name && (
              <div className="text-sm text-gray-500">
                Agency: {agency.name}
              </div>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => openUserProfile()}
              className="mt-2"
            >
              Manage Account
            </Button>
          </div>
        </div>
      </div>

      {/* Organization Section */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-[#444] mb-4">Organization</h3>
        <div className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="agencyName" className="text-sm text-gray-600">
              Agency Name
            </Label>
            <Input
              id="agencyName"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              placeholder="Enter agency name"
              className="border-gray-300"
            />
          </div>
          <Button 
            onClick={handleSaveAgency}
            disabled={isSaving || !agencyName.trim() || agencyName === agency?.name}
            size="sm"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>

      {/* Billing Section */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-[#444] mb-4">Subscription</h3>
        
        {subscription ? (
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-[#444]">
                    {subscription.planType === 'team_small' ? DODO_PLANS.team_small.name :
                     subscription.planType === 'team_large' ? DODO_PLANS.team_large.name :
                     DODO_PLANS.freelancer.name}
                  </p>
                  <p className="text-2xl font-semibold text-[#444] mt-1">
                    ${subscription.planType === 'team_small' ? DODO_PLANS.team_small.monthlyPrice :
                      subscription.planType === 'team_large' ? DODO_PLANS.team_large.monthlyPrice :
                      DODO_PLANS.freelancer.monthlyPrice}
                    <span className="text-base font-normal text-gray-600">/month</span>
                  </p>
                  {subscription.daysUntilRenewal && (
                    <p className="text-xs text-gray-600 mt-1">
                      Renews in {subscription.daysUntilRenewal} days
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Usage */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Team Members</span>
                  <span>{usage.teamMemberCount}/{usage.teamMemberLimit}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="h-2 rounded-full bg-green-500"
                    style={{ width: `${Math.min((usage.teamMemberCount / usage.teamMemberLimit) * 100, 100)}%` }}
                  />
                </div>
              </div>
              
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Clients</span>
                  <span>{usage.clientCount}/{usage.clientLimit}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="h-2 rounded-full bg-green-500"
                    style={{ width: `${Math.min(usage.clientCount / usage.clientLimit * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-gray-600 mb-4">No active subscription</p>
        )}
        
        <Button 
          onClick={() => router.push('/agency-owner/billing')}
          className="mt-4"
        >
          {subscription ? 'Manage Billing' : 'View Plans'}
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>

      {/* Notifications Section */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-[#444] mb-4">Notifications</h3>
        <div className="space-y-3">
          {[
            { key: 'emailNotifications' as const, label: 'Email notifications' },
            { key: 'projectUpdates' as const, label: 'Project updates' },
            { key: 'teamMessages' as const, label: 'Team messages' },
            { key: 'clientMessages' as const, label: 'Client messages' },
            { key: 'invoiceNotifications' as const, label: 'Invoice notifications' },
            { key: 'marketingEmails' as const, label: 'Marketing emails' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between cursor-pointer py-2">
              <span className="text-sm text-[#444]">{label}</span>
              <input
                type="checkbox"
                checked={notifications[key]}
                onChange={() => handleToggleNotification(key)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          ))}
        </div>
        <Button 
          onClick={handleSaveNotifications}
          disabled={isSaving}
          className="mt-4"
          size="sm"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Preferences
        </Button>
      </div>
    </div>
  );
}