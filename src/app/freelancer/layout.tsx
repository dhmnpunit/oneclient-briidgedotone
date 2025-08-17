import { DashboardLayout } from "@/components/shared/layouts/dashboard-layout";
import { mockFreelancer } from "@/lib/mock-data";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

export default function FreelancerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const freelancerData = mockFreelancer;

  return (
    <ProtectedRoute requiredRole="freelancer">
      <DashboardLayout
        userRole="freelancer"
        userName={freelancerData.name}
        userAvatar={freelancerData.avatar}
      >
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
