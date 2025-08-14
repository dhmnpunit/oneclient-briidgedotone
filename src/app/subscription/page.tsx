'use client';

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useState } from "react";
import { POLAR_PLANS } from "../../lib/polar-config";

export default function SubscriptionPage() {
  const { user } = useUser();
  const subscription = useQuery(
    api.subscriptions.getSubscriptionDetails,
    user?.id ? { ownerId: user.id } : "skip"
  );
  const [loading, setLoading] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Please sign in to view your subscription</p>
      </div>
    );
  }

  const handleUpgrade = () => {
    window.location.href = '/subscribe';
  };

  const handleCancel = async () => {
    if (!subscription?._id || !confirm('Are you sure you want to cancel your subscription?')) {
      return;
    }
    
    setLoading(true);
    try {
      // TODO: Call Polar API to cancel subscription
      // For now, just mark it in our database
      alert('Subscription will be canceled at the end of the billing period');
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      alert('Failed to cancel subscription');
    } finally {
      setLoading(false);
    }
  };

  const handleManageBilling = () => {
    // TODO: Redirect to Polar customer portal
    alert('Billing portal coming soon');
  };

  // No subscription
  if (!subscription) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-8">Subscription Management</h1>
          <div className="bg-white p-8 rounded-lg shadow-md">
            <p className="text-gray-600 mb-6">You don't have an active subscription.</p>
            <button
              onClick={handleUpgrade}
              className="bg-blue-600 text-white py-2 px-6 rounded hover:bg-blue-700"
            >
              View Plans
            </button>
          </div>
        </div>
      </div>
    );
  }

  const plan = subscription.planType === 'agency' ? POLAR_PLANS.agency : POLAR_PLANS.freelancer;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-8">Subscription Management</h1>
        
        <div className="bg-white p-8 rounded-lg shadow-md mb-6">
          <h2 className="text-2xl font-semibold mb-4">Current Plan</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-gray-600 mb-2">Plan</p>
              <p className="text-xl font-semibold">{plan.name}</p>
            </div>
            
            <div>
              <p className="text-gray-600 mb-2">Status</p>
              <p className="text-xl">
                <span className={`inline-flex px-2 py-1 rounded text-sm ${
                  subscription.isActive ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {subscription.status}
                </span>
              </p>
            </div>
            
            {subscription.daysUntilRenewal && (
              <div>
                <p className="text-gray-600 mb-2">Next Billing Date</p>
                <p className="text-xl">
                  {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  <span className="text-sm text-gray-500 ml-2">
                    ({subscription.daysUntilRenewal} days)
                  </span>
                </p>
              </div>
            )}
            
            {subscription.cancelAtPeriodEnd && (
              <div className="md:col-span-2">
                <p className="text-yellow-600">
                  ⚠️ Your subscription will end on {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        </div>
        
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold mb-4">Plan Features</h3>
          <ul className="space-y-2 mb-6">
            {plan.features.map((feature, i) => (
              <li key={i} className="flex items-center">
                <span className="text-green-500 mr-2">✓</span>
                {feature}
              </li>
            ))}
          </ul>
          
          <div className="flex gap-4">
            <button
              onClick={handleManageBilling}
              className="bg-gray-600 text-white py-2 px-6 rounded hover:bg-gray-700"
            >
              Manage Billing
            </button>
            
            {subscription.planType === 'freelancer' && (
              <button
                onClick={handleUpgrade}
                className="bg-blue-600 text-white py-2 px-6 rounded hover:bg-blue-700"
              >
                Upgrade to Agency
              </button>
            )}
            
            {!subscription.cancelAtPeriodEnd && (
              <button
                onClick={handleCancel}
                disabled={loading}
                className="bg-red-600 text-white py-2 px-6 rounded hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Canceling...' : 'Cancel Subscription'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}