import { DashboardLayout } from "@/components/shared/layouts/dashboard-layout";
import { mockFreelancer } from "@/lib/mock-data";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { SubscriptionGuard } from "@/components/SubscriptionGuard";
import { ROLES } from "@/lib/clerk-roles";

export default function FreelancerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const freelancerData = mockFreelancer;

  return (
    <ProtectedRoute requiredRole={ROLES.FREELANCER}>
      <SubscriptionGuard>
        <DashboardLayout
          userRole="freelancer"
          userName={freelancerData.name}
          userAvatar={freelancerData.avatar}
        >
          {children}
        </DashboardLayout>
      </SubscriptionGuard>
    </ProtectedRoute>
  );
}
