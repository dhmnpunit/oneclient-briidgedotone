'use client';

import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

export function AgencyBillingInfo() {
  const billing = useQuery(api.agencyBilling.getCurrentAgencyBilling);

  if (!billing) {
    return null; // Not an agency or loading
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