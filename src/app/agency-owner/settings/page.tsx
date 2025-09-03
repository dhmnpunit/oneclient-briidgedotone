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
  
  // Local state
  const [agencyName, setAgencyName] = useState(agency?.name || '');
  
  // Update mutations
  const updateAgency = useMutation(api.customAgencies.updateAgencyName);
  
  // Update local state when data loads
  React.useEffect(() => {
    if (agency?.name) setAgencyName(agency.name);
  }, [agency?.name]);
  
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
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and agency preferences</p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Profile & Organization */}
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
              <p className="text-sm text-gray-500">Agency Owner</p>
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
          
          <div className="border-t pt-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="agencyName" className="text-sm text-gray-600">Agency Name</Label>
                <Input
                  id="agencyName"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Enter agency name"
                  className="mt-1"
                />
              </div>
              <Button 
                onClick={handleSaveAgency}
                disabled={isSaving || !agencyName.trim() || agencyName === agency?.name}
                size="sm"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
              </Button>
            </div>
          </div>
        </div>

        {/* Subscription */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-[#444]">Subscription</h3>
            <Button 
              onClick={() => router.push('/agency-owner/billing')}
              size="sm"
            >
              Manage Billing
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
          
          {subscription ? (
            <div className="space-y-3">
              <div>
                <p className="font-medium text-[#444]">
                  {subscription.planType === 'team_small' ? DODO_PLANS.team_small.name :
                   subscription.planType === 'team_large' ? DODO_PLANS.team_large.name :
                   DODO_PLANS.freelancer.name}
                </p>
                <p className="text-sm text-gray-600">
                  ${subscription.planType === 'team_small' ? DODO_PLANS.team_small.monthlyPrice :
                    subscription.planType === 'team_large' ? DODO_PLANS.team_large.monthlyPrice :
                    DODO_PLANS.freelancer.monthlyPrice}/month
                  {subscription.daysUntilRenewal && ` • Renews in ${subscription.daysUntilRenewal} days`}
                </p>
              </div>
              
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Team Members</span>
                    <span>{usage.teamMemberCount}/{usage.teamMemberLimit}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div 
                      className="h-1.5 rounded-full bg-green-500"
                      style={{ width: `${Math.min((usage.teamMemberCount / usage.teamMemberLimit) * 100, 100)}%` }}
                    />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Clients</span>
                    <span>{usage.clientCount}/{usage.clientLimit}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div 
                      className="h-1.5 rounded-full bg-green-500"
                      style={{ width: `${Math.min(usage.clientCount / usage.clientLimit * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-600">No active subscription</p>
          )}
        </div>
        
      </div>

    </div>
  );
}