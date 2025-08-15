'use client';

import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

export function AgencyBillingInfo() {
  const billing = useQuery(api.agencyBilling.getCurrentAgencyBilling);

  if (billing === undefined) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-sm text-gray-600">Loading billing information...</span>
        </div>
      </div>
    );
  }

  if (billing === null) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-yellow-900">No Agency Found</h3>
            <p className="text-xs text-yellow-700">
              You need to be part of an agency to see billing information.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-blue-900">Current Billing</h3>
          <p className="text-xs text-blue-700">
            {billing.totalCount} member{billing.totalCount !== 1 ? 's' : ''} 
            ({billing.ownerCount} owner + {billing.memberCount} team member{billing.memberCount !== 1 ? 's' : ''})
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-blue-900">${billing.monthlyAmount}/month</p>
          <p className="text-xs text-blue-600">$29 per member</p>
        </div>
      </div>
    </div>
  );
}