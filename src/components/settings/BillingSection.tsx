"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, ArrowRight } from "lucide-react";
import { useRouter } from 'next/navigation';
import { DODO_PLANS } from '@/lib/dodo-config';

interface BillingSectionProps {
  subscription?: {
    planType: 'freelancer' | 'team_small' | 'team_large';
    daysUntilRenewal?: number;
  };
  usage?: {
    teamMemberCount?: number;
    teamMemberLimit?: number;
    clientCount: number;
    clientLimit: number;
  };
  userRole: 'agency-owner' | 'freelancer';
}

export function BillingSection({ subscription, usage, userRole }: BillingSectionProps) {
  const router = useRouter();

  const handleManageBilling = () => {
    if (userRole === 'agency-owner') {
      router.push('/agency-owner/billing');
    } else {
      router.push('/freelancer/billing');
    }
  };

  if (!subscription) {
    return (
      <Card className="bg-white border border-[#E0E0E0]">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold text-[#333333]">Subscription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-[#707070]">No active subscription</p>
          <Button 
            onClick={handleManageBilling}
            className="w-full bg-[#333333] text-white hover:bg-[#565656]"
            size="sm"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            View Plans
          </Button>
        </CardContent>
      </Card>
    );
  }

  const plan = subscription.planType === 'team_small' ? DODO_PLANS.team_small :
               subscription.planType === 'team_large' ? DODO_PLANS.team_large :
               DODO_PLANS.freelancer;

  return (
    <Card className="bg-white border border-[#E0E0E0]">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold text-[#333333]">Subscription</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm font-medium text-[#333333]">{plan.name}</p>
          <p className="text-2xl font-semibold text-[#333333]">
            ${plan.monthlyPrice}
            <span className="text-sm font-normal text-[#707070]">/month</span>
          </p>
          {subscription.daysUntilRenewal && (
            <p className="text-xs text-[#707070] mt-1">
              Renews in {subscription.daysUntilRenewal} days
            </p>
          )}
        </div>

        {usage && (
          <div className="space-y-3">
            {usage.teamMemberLimit && (
              <div>
                <div className="flex justify-between text-xs text-[#707070] mb-1">
                  <span>Team Members</span>
                  <span>{usage.teamMemberCount}/{usage.teamMemberLimit}</span>
                </div>
                <div className="w-full bg-[#F5F5F5] rounded-full h-2">
                  <div 
                    className="h-2 rounded-full bg-green-500"
                    style={{ 
                      width: `${Math.min((usage.teamMemberCount || 0) / usage.teamMemberLimit * 100, 100)}%` 
                    }}
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs text-[#707070] mb-1">
                <span>Clients</span>
                <span>{usage.clientCount}/{usage.clientLimit}</span>
              </div>
              <div className="w-full bg-[#F5F5F5] rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-green-500"
                  style={{ 
                    width: `${Math.min(usage.clientCount / usage.clientLimit * 100, 100)}%` 
                  }}
                />
              </div>
            </div>
          </div>
        )}

        <Button 
          onClick={handleManageBilling}
          className="w-full bg-[#333333] text-white hover:bg-[#565656]"
          size="sm"
        >
          Manage Billing
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}