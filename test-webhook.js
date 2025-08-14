// Simple webhook test script
const testWebhook = async () => {
  const mockEvent = {
    type: "subscription.created",
    id: "evt_test_123",
    data: {
      id: "sub_test_456",
      customer_id: "cus_test_789", 
      status: "active",
      current_period_start: "2024-01-01T00:00:00Z",
      current_period_end: "2024-02-01T00:00:00Z",
      cancel_at_period_end: false,
      metadata: {
        owner_id: "test_owner_123",
        plan_type: "freelancer"
      }
    }
  };

  try {
    const response = await fetch('http://localhost:3000/api/webhooks/polar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'polar-webhook-signature': 'test-signature-123',
      },
      body: JSON.stringify(mockEvent),
    });

    const result = await response.json();
    console.log('Webhook test result:', {
      status: response.status,
      success: response.ok,
      result: result
    });
  } catch (error) {
    console.error('Webhook test failed:', error);
  }
};

testWebhook();