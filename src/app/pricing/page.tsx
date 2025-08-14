'use client';

import { POLAR_PLANS } from '../../lib/polar-config';
import { useUser } from '@clerk/nextjs';
import { useState } from 'react';

export default function PricingPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState<string | null>(null);

  const handleCheckout = async (priceId: string, planType: string) => {
    if (!user) {
      alert('Please sign in to continue');
      return;
    }

    setLoading(priceId);
    
    try {
      const response = await fetch('/api/checkout/polar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId, planType }),
      });

      const data = await response.json();
      
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        alert('Failed to create checkout session');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8">Choose Your Plan</h1>
        
        <div className="grid md:grid-cols-2 gap-8">
          {/* Freelancer Plan */}
          <div className="bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4">{POLAR_PLANS.freelancer.name}</h2>
            <p className="text-gray-600 mb-6">Perfect for individual freelancers</p>
            
            <div className="space-y-4 mb-8">
              <div>
                <span className="text-3xl font-bold">${POLAR_PLANS.freelancer.monthlyPrice}</span>
                <span className="text-gray-500">/month</span>
                <button
                  onClick={() => handleCheckout(POLAR_PLANS.freelancer.monthlyPriceId, 'freelancer')}
                  disabled={loading === POLAR_PLANS.freelancer.monthlyPriceId}
                  className="w-full mt-2 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading === POLAR_PLANS.freelancer.monthlyPriceId ? 'Loading...' : 'Start Monthly'}
                </button>
              </div>
              
              <div>
                <span className="text-3xl font-bold">${POLAR_PLANS.freelancer.yearlyPrice}</span>
                <span className="text-gray-500">/year</span>
                <button
                  onClick={() => handleCheckout(POLAR_PLANS.freelancer.yearlyPriceId, 'freelancer')}
                  disabled={loading === POLAR_PLANS.freelancer.yearlyPriceId}
                  className="w-full mt-2 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading === POLAR_PLANS.freelancer.yearlyPriceId ? 'Loading...' : 'Start Yearly'}
                </button>
              </div>
            </div>

            <ul className="space-y-2 text-sm">
              {POLAR_PLANS.freelancer.features.map((feature, i) => (
                <li key={i} className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          {/* Agency Plan */}
          <div className="bg-white p-8 rounded-lg shadow-md border-2 border-blue-500">
            <h2 className="text-2xl font-bold mb-4">{POLAR_PLANS.agency.name}</h2>
            <p className="text-gray-600 mb-6">For growing agencies and teams</p>
            
            <div className="space-y-4 mb-8">
              <div>
                <span className="text-3xl font-bold">${POLAR_PLANS.agency.monthlyPrice}</span>
                <span className="text-gray-500">/member/month</span>
                <button
                  onClick={() => handleCheckout(POLAR_PLANS.agency.monthlyPriceId, 'agency')}
                  disabled={loading === POLAR_PLANS.agency.monthlyPriceId}
                  className="w-full mt-2 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading === POLAR_PLANS.agency.monthlyPriceId ? 'Loading...' : 'Start Monthly'}
                </button>
              </div>
              
              <div>
                <span className="text-3xl font-bold">${POLAR_PLANS.agency.yearlyPrice}</span>
                <span className="text-gray-500">/member/year</span>
                <button
                  onClick={() => handleCheckout(POLAR_PLANS.agency.yearlyPriceId, 'agency')}
                  disabled={loading === POLAR_PLANS.agency.yearlyPriceId}
                  className="w-full mt-2 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading === POLAR_PLANS.agency.yearlyPriceId ? 'Loading...' : 'Start Yearly'}
                </button>
              </div>
            </div>

            <ul className="space-y-2 text-sm">
              {POLAR_PLANS.agency.features.map((feature, i) => (
                <li key={i} className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}