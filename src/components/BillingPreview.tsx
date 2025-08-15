'use client';

import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

interface BillingPreviewProps {
  type: 'add' | 'remove';
  memberName?: string;
}

export function BillingPreview({ type, memberName }: BillingPreviewProps) {
  const billing = useQuery(api.agencyBilling.getCurrentAgencyBilling);

  if (!billing) {
    return null; // Not an agency or loading
  }

  const currentAmount = billing.monthlyAmount;
  const newAmount = type === 'add' ? currentAmount + 29 : currentAmount - 29;
  const difference = newAmount - currentAmount;

  return (
    <div className={`rounded-lg p-4 mb-4 border ${
      type === 'add' ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'
    }`}>
      <div className="flex items-center justify-between">
        <div>
          <h4 className={`text-sm font-medium ${
            type === 'add' ? 'text-orange-900' : 'text-green-900'
          }`}>
            Billing Preview
          </h4>
          <p className={`text-xs ${
            type === 'add' ? 'text-orange-700' : 'text-green-700'
          }`}>
            {type === 'add' 
              ? `Adding ${memberName || 'this member'} will increase your bill`
              : `Removing ${memberName || 'this member'} will decrease your bill`
            }
          </p>
        </div>
        <div className="text-right">
          <p className={`text-sm font-medium ${
            type === 'add' ? 'text-orange-900' : 'text-green-900'
          }`}>
            ${currentAmount}/month → ${newAmount}/month
          </p>
          <p className={`text-xs ${
            type === 'add' ? 'text-orange-600' : 'text-green-600'
          }`}>
            {difference > 0 ? '+' : ''}${difference}/month
          </p>
        </div>
      </div>
    </div>
  );
}