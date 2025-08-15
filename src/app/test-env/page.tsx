'use client';

import { POLAR_PLANS } from '../../lib/polar-config';

export default function TestEnvPage() {
  console.log('POLAR_PLANS from client:', POLAR_PLANS);
  
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Environment Variables Test</h1>
      
      <div className="space-y-4">
        <div>
          <h2 className="font-semibold">Freelancer Monthly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {POLAR_PLANS.freelancer.monthlyPriceId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Freelancer Yearly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {POLAR_PLANS.freelancer.yearlyPriceId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Small Monthly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {POLAR_PLANS.team_small.monthlyPriceId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Small Yearly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {POLAR_PLANS.team_small.yearlyPriceId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Large Monthly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {POLAR_PLANS.team_large.monthlyPriceId || 'undefined'}
          </p>
        </div>
        
        <div>
          <h2 className="font-semibold">Team Large Yearly Price ID:</h2>
          <p className="text-sm font-mono bg-gray-100 p-2 rounded">
            {POLAR_PLANS.team_large.yearlyPriceId || 'undefined'}
          </p>
        </div>
        
        
        <button
          onClick={() => {
            console.log('Button clicked with priceId:', POLAR_PLANS.freelancer.monthlyPriceId);
            alert(`Price ID: ${POLAR_PLANS.freelancer.monthlyPriceId}`);
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Test Freelancer Monthly Price ID
        </button>
      </div>
    </div>
  );
}