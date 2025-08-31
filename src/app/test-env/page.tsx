'use client';

import { DODO_PLANS } from '../../lib/dodo-config';

export default function TestEnvPage() {
  console.log('DODO_PLANS from client:', DODO_PLANS);
  
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Environment Variables Test</h1>
      
      <div className="space-y-4">
        <div>
          <h2 className="font-semibold">Freelancer Monthly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {DODO_PLANS.freelancer.monthlyProductId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Freelancer Yearly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {DODO_PLANS.freelancer.yearlyProductId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Small Monthly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {DODO_PLANS.team_small.monthlyProductId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Small Yearly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {DODO_PLANS.team_small.yearlyProductId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Large Monthly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {DODO_PLANS.team_large.monthlyProductId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Large Yearly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {DODO_PLANS.team_large.yearlyProductId || 'undefined'}
          </p>
        </div>
        
        
        <button
          onClick={() => {
            console.log('Button clicked with priceId:', DODO_PLANS.freelancer.monthlyProductId);
            alert(`Price ID: ${DODO_PLANS.freelancer.monthlyProductId}`);
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Test Freelancer Monthly Price ID
        </button>
      </div>
    </div>
  );
}