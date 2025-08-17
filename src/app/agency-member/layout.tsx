import { DashboardLayout } from '@/components/shared/layouts/dashboard-layout';
import { mockAgencyMembers } from '@/lib/mock-data';
import ProtectedRoute from "@/components/auth/ProtectedRoute";

export default function AgencyMemberLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Using mock data for now - will be replaced with real data from auth and DB
  const memberData = mockAgencyMembers[0];

  return (
    <ProtectedRoute requiredRole="agency_member">
      <DashboardLayout
        userRole="agency-member"
        userName={memberData.name}
      >
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
} 