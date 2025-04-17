import { DashboardLayout } from '@/components/shared/layouts/dashboard-layout';
import { mockFreelancer } from '@/lib/mock-data';

export default function FreelancerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Using mock data for now - will be replaced with real data from auth and DB
  const freelancerData = mockFreelancer;

  return (
    <DashboardLayout
      userRole="freelancer"
      userName={freelancerData.name}
      userAvatar={freelancerData.avatar}
    >
      {children}
    </DashboardLayout>
  );
} 