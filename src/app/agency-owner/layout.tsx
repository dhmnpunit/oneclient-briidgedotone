import { DashboardLayout } from '@/components/shared/layouts/dashboard-layout';
import { mockAgencyOwner } from '@/lib/mock-data';
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { SubscriptionGuard } from "@/components/SubscriptionGuard";
import { ROLES } from "@/lib/clerk-roles";

export default function AgencyOwnerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Using mock data for now - will be replaced with real data from auth and DB
  const ownerData = mockAgencyOwner;

  return (
    <ProtectedRoute requiredRole={ROLES.AGENCY_OWNER}>
      <SubscriptionGuard>
        <DashboardLayout
          userRole="agency-owner"
          userName={ownerData.name}
          userAvatar={ownerData.avatar}
        >
          {children}
        </DashboardLayout>
      </SubscriptionGuard>
    </ProtectedRoute>
  );
} 