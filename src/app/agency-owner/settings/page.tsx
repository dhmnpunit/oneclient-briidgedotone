"use client";

import React, { useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, CreditCard, ArrowRight, Loader2, LogOut } from 'lucide-react';
import { DODO_PLANS } from '@/lib/dodo-config';
import { useRouter } from 'next/navigation';

export default function AgencyOwnerSettingsPage() {
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isPortalLoading, setIsPortalLoading] = useState(false);
  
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
  
  // Get real usage data
  const usageData = useQuery(
    api.usageLimits.getUserUsage,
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
  
  // Use real usage data, with fallback for loading states
  const usage = usageData || {
    teamMemberCount: 0,
    teamMemberLimit: 1,
    clientCount: 0,
    clientLimit: 10,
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

  const handleCustomerPortal = async () => {
    setIsPortalLoading(true);
    try {
      const response = await fetch('/api/customer-portal/dodo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create portal session');
      }

      // Redirect to Dodo customer portal
      window.location.href = data.portalUrl;
    } catch (error) {
      console.error('Customer portal error:', error);
      alert('Unable to open billing portal. Please try again or contact support.');
    } finally {
      setIsPortalLoading(false);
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
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-medium text-[#444] mb-4">Profile & Organization</h3>
          
          <div className="flex items-start gap-4 mb-6">
            <div className="h-14 w-14 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
              {user?.imageUrl ? (
                <img 
                  src={user.imageUrl} 
                  alt={user.fullName || ''} 
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-7 w-7 text-gray-400" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div>
                <p className="font-medium text-[#444] text-lg">{user?.fullName || 'User'}</p>
                <p className="text-sm text-gray-500">Agency Owner • Full Access</p>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Mail className="h-4 w-4" />
                <span>{user?.primaryEmailAddress?.emailAddress || 'No email'}</span>
              </div>
              <div className="text-xs text-gray-400">
                Account created: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
              </div>
            </div>
          </div>
          
          <div className="border-t pt-4 space-y-4">
            <div>
              <Label htmlFor="agencyName" className="text-sm font-medium text-gray-600">Agency Details</Label>
              <div className="mt-2 flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    id="agencyName"
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    placeholder="Enter agency name"
                    className="text-sm"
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
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Team Size</p>
                <p className="font-medium text-[#444]">{usage.teamMemberCount} members</p>
              </div>
              <div>
                <p className="text-gray-500">Total Clients</p>
                <p className="font-medium text-[#444]">{usage.clientCount} clients</p>
              </div>
            </div>
          </div>
          
        </div>

        {/* Subscription */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-medium text-[#444] mb-4">Subscription & Usage</h3>
          
          {subscription ? (
            <div className="space-y-5">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium text-[#444] text-lg">
                      {subscription.planType === 'team_small' ? DODO_PLANS.team_small.name :
                       subscription.planType === 'team_large' ? DODO_PLANS.team_large.name :
                       DODO_PLANS.freelancer.name}
                    </p>
                    <p className="text-2xl font-bold text-[#444] mt-1">
                      ${subscription.planType === 'team_small' ? DODO_PLANS.team_small.monthlyPrice :
                        subscription.planType === 'team_large' ? DODO_PLANS.team_large.monthlyPrice :
                        DODO_PLANS.freelancer.monthlyPrice}
                      <span className="text-base font-normal text-gray-600">/month</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Next billing</p>
                    <p className="font-medium text-[#444]">
                      {subscription.daysUntilRenewal ? `${subscription.daysUntilRenewal} days` : 'Unknown'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Team Members</span>
                    <span className="text-sm text-gray-600">{usage.teamMemberCount} of {usage.teamMemberLimit}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        (usage.teamMemberCount / usage.teamMemberLimit) > 0.8 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min((usage.teamMemberCount / usage.teamMemberLimit) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    {usage.teamMemberLimit - usage.teamMemberCount} slots remaining
                  </p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Client Projects</span>
                    <span className="text-sm text-gray-600">{usage.clientCount} of {usage.clientLimit}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        (usage.clientCount / usage.clientLimit) > 0.8 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(usage.clientCount / usage.clientLimit * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    {usage.clientLimit - usage.clientCount} client slots available
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">No active subscription</p>
              <Button onClick={() => router.push('/agency-owner/billing')}>
                View Plans
              </Button>
            </div>
          )}
          
          <div className="mt-6 pt-4 border-t">
            <Button 
              onClick={handleCustomerPortal}
              disabled={isPortalLoading || !subscription}
              variant="outline"
              size="sm"
              className="w-full"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {isPortalLoading ? (
                <>Opening Portal...</>
              ) : (
                <>Manage Billing & Payments</>
              )}
              {!isPortalLoading && <ArrowRight className="h-4 w-4 ml-2" />}
            </Button>
          </div>
        </div>
        
        {/* Logout Section */}
        <div className="bg-white p-4 rounded-lg border border-gray-200 max-w-2xl">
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