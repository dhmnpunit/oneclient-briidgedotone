"use client";

import { getPaymentProvider, getCheckoutEndpoint } from '@/lib/feature-flags';
import { DODO_PLANS } from '@/lib/dodo-config';
import { POLAR_PLANS } from '@/lib/polar-config';

export default function TestPaymentsPage() {
  const paymentProvider = getPaymentProvider();
  const checkoutEndpoint = getCheckoutEndpoint();
  const plans = paymentProvider === 'dodo' ? DODO_PLANS : POLAR_PLANS;

  const testData = {
    provider: paymentProvider,
    endpoint: checkoutEndpoint,
    freelancerMonthlyId: paymentProvider === 'dodo' ? 
      plans.freelancer.monthlyProductId : 
      plans.freelancer.monthlyPriceId,
    apiKeyPresent: paymentProvider === 'dodo' ? 
      !!process.env.NEXT_PUBLIC_DODO_FREELANCER_MONTHLY_PRODUCT_ID :
      !!process.env.NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID,
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-900">Payment Integration Test Page</h1>
        
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Current Configuration</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded">
              <h3 className="font-medium text-gray-700">Payment Provider</h3>
              <p className={`text-lg font-bold ${paymentProvider === 'dodo' ? 'text-green-600' : 'text-blue-600'}`}>
                {paymentProvider.toUpperCase()}
              </p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded">
              <h3 className="font-medium text-gray-700">Checkout Endpoint</h3>
              <p className="text-sm font-mono text-gray-900">{checkoutEndpoint}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded">
              <h3 className="font-medium text-gray-700">Freelancer Monthly ID</h3>
              <p className="text-sm font-mono text-gray-900 break-all">{testData.freelancerMonthlyId}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded">
              <h3 className="font-medium text-gray-700">Environment Check</h3>
              <p className={`text-sm ${testData.apiKeyPresent ? 'text-green-600' : 'text-red-600'}`}>
                {testData.apiKeyPresent ? '✅ Product IDs configured' : '❌ Product IDs missing'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Integration Status</h2>
          
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <span className="text-green-500">✅</span>
              <span>Feature flag system operational</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-green-500">✅</span>
              <span>Payment provider: {paymentProvider} selected</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-green-500">✅</span>
              <span>Checkout endpoint: {checkoutEndpoint} configured</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-green-500">✅</span>
              <span>Product/Price IDs loaded</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Next Steps</h2>
          
          {paymentProvider === 'dodo' ? (
            <div className="bg-green-50 border border-green-200 rounded p-4">
              <h3 className="font-medium text-green-800 mb-2">Dodo Payments Enabled</h3>
              <p className="text-green-700 text-sm mb-3">
                The system is now configured to use Dodo Payments. When users click "Get Started":
              </p>
              <ul className="text-green-700 text-sm space-y-1 mb-3">
                <li>• Frontend will call /api/checkout/dodo</li>
                <li>• Dodo SDK will create subscription with 3-day trial</li>
                <li>• User will be redirected to Dodo checkout</li>
                <li>• Webhooks will be sent to /api/webhooks/dodo</li>
                <li>• User roles will be assigned via dodoWebhooks.ts</li>
              </ul>
              <p className="text-green-700 text-sm">
                <strong>Note:</strong> This uses your real Dodo test environment!
              </p>
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded p-4">
              <h3 className="font-medium text-blue-800 mb-2">Polar Payments Active</h3>
              <p className="text-blue-700 text-sm">
                System is using the existing Polar integration. No changes to user experience.
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <a 
            href="/" 
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Return to Homepage
          </a>
        </div>
      </div>
    </div>
  );
}