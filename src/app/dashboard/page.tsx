"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserRole } from '@/hooks/useUserRole';

export default function DashboardPage() {
  const router = useRouter();
  const { role, loading } = useUserRole();

  useEffect(() => {
    if (loading) return;

    if (role === 'freelancer') {
      router.push('/freelancer/dashboard');
    } else if (role === 'agency_owner') {
      router.push('/agency-owner/dashboard');
    } else if (role === 'agency_member') {
      router.push('/agency-member/dashboard');
    } else if (role === 'client') {
      router.push('/client/dashboard');
    } else {
      router.push('/subscribe');
    }
  }, [role, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}