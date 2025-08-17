"use client";

import { DashboardLayout } from '@/components/shared/layouts/dashboard-layout';
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useUser } from '@clerk/nextjs';

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = useUser();

  return (
    <ProtectedRoute requiredRole="client">
      <DashboardLayout
        userRole="client"
        userName={user?.fullName || user?.firstName || 'User'}
      >
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
} 