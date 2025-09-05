"use client";

import { useQuery, useMutation } from 'convex/react';
import { useUser } from '@clerk/nextjs';
import { api } from '../../../convex/_generated/api';
import { Button } from '@/components/ui/button';

export default function TestDashboardPage() {
  const { user } = useUser();
  
  const attentionItems = useQuery(
    api.dashboard.getClientAttentionItems,
    user?.id ? { clientId: user.id } : "skip"
  ) || [];
  
  const activityFeed = useQuery(
    api.dashboard.getClientActivityFeed,
    user?.id ? { clientId: user.id } : "skip"
  ) || [];
  
  const createTestActivity = useMutation(api.testActivity.createTestActivity);
  
  const handleCreateTestData = async () => {
    if (!user?.id) return;
    try {
      await createTestActivity({ clientId: user.id });
      alert('Test activities created!');
    } catch (error) {
      console.error('Error:', error);
      alert('Error creating test data: ' + error);
    }
  };
  
  if (!user) {
    return <div>Please sign in to test dashboard</div>;
  }
  
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Dashboard Testing</h1>
      
      <div className="space-y-6">
        <div>
          <Button onClick={handleCreateTestData} className="mb-4">
            Create Test Activity Data
          </Button>
        </div>
        
        <div>
          <h2 className="text-xl font-semibold mb-3">Attention Items ({attentionItems.length})</h2>
          <div className="bg-gray-50 p-4 rounded-lg">
            <pre className="text-sm overflow-auto">
              {JSON.stringify(attentionItems, null, 2)}
            </pre>
          </div>
        </div>
        
        <div>
          <h2 className="text-xl font-semibold mb-3">Activity Feed ({activityFeed.length})</h2>
          <div className="bg-gray-50 p-4 rounded-lg">
            <pre className="text-sm overflow-auto max-h-96">
              {JSON.stringify(activityFeed, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}