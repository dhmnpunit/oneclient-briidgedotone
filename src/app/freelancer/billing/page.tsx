"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2 } from "lucide-react";
import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { DODO_PLANS } from '@/lib/dodo-config';

export default function FreelancerBillingPage() {
  const { user } = useUser();
  
  // Get real subscription data
  const subscription = useQuery(
    api.subscriptions.getSubscriptionDetails,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Get client count for usage
  const clients = useQuery(
    api.clients.getClientsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Calculate usage
  const usage = {
    clientCount: clients?.length || 0,
    clientLimit: 10,
  };

  // Handle customer portal redirect
  const handleCustomerPortal = () => {
    // TODO: Implement Dodo customer portal integration
    alert('Customer portal coming soon - please contact support for billing changes');
  };

  if (!user) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Billing & Subscription</h1>
      </div>

      {/* Current Subscription */}
      {subscription ? (
        <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <CardHeader>
            <CardTitle>{DODO_PLANS.freelancer.name}</CardTitle>
            <CardDescription className="text-blue-100">
              {subscription.daysUntilRenewal 
                ? `Your subscription will renew in ${subscription.daysUntilRenewal} days`
                : 'Subscription active'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="text-3xl font-bold">
                ${DODO_PLANS.freelancer.monthlyPrice}
                <span className="text-base font-normal">/month</span>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="text-blue-600"
                  onClick={handleCustomerPortal}
                >
                  Manage Subscription
                </Button>
                <a href="/subscribe">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="bg-transparent border-white text-white hover:bg-white hover:text-blue-600"
                  >
                    Change Plan
                  </Button>
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-gradient-to-r from-gray-400 to-gray-500 text-white">
          <CardHeader>
            <CardTitle>No Active Subscription</CardTitle>
            <CardDescription className="text-gray-100">
              You don't have an active subscription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="text-xl">Choose a plan to get started</div>
              <a href="/subscribe">
                <Button variant="secondary" size="sm" className="text-gray-600">
                  View Plans
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Usage Limits Card */}
      {subscription && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Plan Usage</CardTitle>
            <CardDescription>
              Current usage for your Freelancer plan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Clients</span>
                <span className="text-sm text-muted-foreground">
                  {usage.clientCount} of {usage.clientLimit}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${usage.clientCount < usage.clientLimit ? 'bg-green-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min((usage.clientCount / usage.clientLimit) * 100, 100)}%` }}
                ></div>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {usage.clientCount < usage.clientLimit 
                  ? `${usage.clientLimit - usage.clientCount} slots available`
                  : 'Limit reached'}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Billing Management */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Billing Management</CardTitle>
          <CardDescription>
            Access the customer portal to manage all billing operations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-4">
            <strong>What you can do in the billing portal:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Update payment methods and billing information</li>
              <li>View complete billing history and invoices</li>
              <li>Download receipts and tax documents</li>
              <li>Cancel or modify your subscription</li>
            </ul>
            <p className="mt-3 text-green-600"><strong>✓ Secure:</strong> You'll be automatically authenticated into your billing account.</p>
          </div>
          <Button 
            onClick={handleCustomerPortal}
            className="flex items-center gap-2"
          >
            <CreditCard className="h-4 w-4" />
            Open Billing Portal
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}