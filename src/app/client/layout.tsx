import { DashboardLayout } from '@/components/shared/layouts/dashboard-layout';
import { mockClients } from '@/lib/mock-data';

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Using mock data for now - will be replaced with real data from auth and DB
  // Just using the first client for demonstration
  const clientData = mockClients[0];

  return (
    <DashboardLayout
      userRole="client"
      userName={clientData.name}
      userAvatar={clientData.avatar}
    >
      {children}
    </DashboardLayout>
  );
} 