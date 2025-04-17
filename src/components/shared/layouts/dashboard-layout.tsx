import { UserRole } from '@/types';
import { Sidebar } from './sidebar';
import { cn } from '@/lib/utils';
import { BellIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: UserRole;
  userName: string;
}

export function DashboardLayout({
  children,
  userRole,
  userName,
}: DashboardLayoutProps) {
  return (
    <div className="h-screen flex bg-[#E0E0E0] overflow-hidden">
      <Sidebar userRole={userRole} userName={userName} />
      
      {/* Main content area */}
      <div className={cn("flex-1 p-2", "md:ml-64")}>
        {/* Main content with header and children */}
        <div className="rounded-lg bg-white h-full flex flex-col overflow-hidden">
          {/* Header */}
          <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b">
            <div className="flex h-16 items-center justify-between px-4 sm:px-6">
              <div>
                {/* Will be empty on desktop, mobile has the menu button in the Sidebar component */}
              </div>
              <div className="flex items-center space-x-4">
                <Button variant="ghost" size="icon" className="relative">
                  <BellIcon className="h-5 w-5" />
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary"></span>
                </Button>
              </div>
            </div>
          </header>

          {/* Main content */}
          <main className="flex-1 px-4 sm:px-6 py-8 overflow-auto">
            {children}
          </main>

          {/* Footer */}
          <footer className="border-t py-4 px-4 sm:px-6">
            <div className="text-center text-xs text-muted-foreground">
              © {new Date().getFullYear()} OneClient. All rights reserved.
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
} 