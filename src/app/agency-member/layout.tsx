"use client";

import { DashboardLayout } from '@/components/shared/layouts/dashboard-layout';
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useUser } from '@clerk/nextjs';

export default function AgencyMemberLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = useUser();

  return (
    <ProtectedRoute requiredRole="agency_member">
      <DashboardLayout
        userRole="agency-member"
        userName={user?.fullName || user?.firstName || 'User'}
      >
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
} 