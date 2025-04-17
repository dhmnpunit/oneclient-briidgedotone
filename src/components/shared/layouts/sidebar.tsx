"use client";

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { UserRole } from '@/types';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  CheckSquare, 
  FileText, 
  MessageSquare, 
  Settings,
  CreditCard,
  Menu,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

// Navigation items for each user role
const navigationItems: Record<UserRole, Array<{
  name: string;
  href: string;
  icon: React.ElementType;
}>> = {
  'agency-owner': [
    { name: 'Dashboard', href: '/agency-owner/dashboard', icon: LayoutDashboard },
    { name: 'Team', href: '/agency-owner/team', icon: Users },
    { name: 'Clients', href: '/agency-owner/clients', icon: Users },
    { name: 'Projects', href: '/agency-owner/projects', icon: Briefcase },
    { name: 'Tasks', href: '/agency-owner/tasks', icon: CheckSquare },
    { name: 'Invoices', href: '/agency-owner/invoices', icon: FileText },
    { name: 'Billing', href: '/agency-owner/billing', icon: CreditCard },
    { name: 'Messages', href: '/agency-owner/messages', icon: MessageSquare },
    { name: 'Settings', href: '/agency-owner/settings', icon: Settings },
  ],
  'agency-member': [
    { name: 'Dashboard', href: '/agency-member/dashboard', icon: LayoutDashboard },
    { name: 'Clients', href: '/agency-member/clients', icon: Users },
    { name: 'Projects', href: '/agency-member/projects', icon: Briefcase },
    { name: 'Tasks', href: '/agency-member/tasks', icon: CheckSquare },
    { name: 'Invoices', href: '/agency-member/invoices', icon: FileText },
    { name: 'Messages', href: '/agency-member/messages', icon: MessageSquare },
    { name: 'Settings', href: '/agency-member/settings', icon: Settings },
  ],
  'freelancer': [
    { name: 'Dashboard', href: '/freelancer/dashboard', icon: LayoutDashboard },
    { name: 'Clients', href: '/freelancer/clients', icon: Users },
    { name: 'Projects', href: '/freelancer/projects', icon: Briefcase },
    { name: 'Tasks', href: '/freelancer/tasks', icon: CheckSquare },
    { name: 'Invoices', href: '/freelancer/invoices', icon: FileText },
    { name: 'Messages', href: '/freelancer/messages', icon: MessageSquare },
    { name: 'Settings', href: '/freelancer/settings', icon: Settings },
  ],
  'client': [
    { name: 'Dashboard', href: '/client/dashboard', icon: LayoutDashboard },
    { name: 'Projects', href: '/client/projects', icon: Briefcase },
    { name: 'Tasks', href: '/client/tasks', icon: CheckSquare },
    { name: 'Invoices', href: '/client/invoices', icon: FileText },
    { name: 'Messages', href: '/client/messages', icon: MessageSquare },
    { name: 'Settings', href: '/client/settings', icon: Settings },
  ],
};

interface SidebarProps {
  userRole: UserRole;
  userName: string;
  userAvatar?: string;
}

export function Sidebar({ userRole, userName, userAvatar }: SidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Get navigation items for the current user role
  const navItems = navigationItems[userRole];

  // Get the display role name
  const displayRole = {
    'agency-owner': 'Agency Owner',
    'agency-member': 'Agency Member',
    'freelancer': 'Freelancer',
    'client': 'Client',
  }[userRole];

  return (
    <>
      {/* Mobile menu button */}
      <div className="md:hidden fixed top-4 left-4 z-40">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-full"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-64 bg-[#E0E0E0] border-r transform transition-transform duration-200 ease-in-out",
          "flex flex-col",
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-center px-4 py-6">
          <Image 
            src="/one-client-logo-black.png" 
            alt="OneClient Logo" 
            width={40}
            height={40}
            className="h-auto"
          />
          <span className="ml-3 font-semibold text-xl">OneClient</span>
        </div>

        <div className="px-4 py-4 border-b">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              {userAvatar ? (
                <img 
                  src={userAvatar} 
                  alt={userName} 
                  className="h-10 w-10 rounded-full"
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-primary text-white flex items-center justify-center">
                  {userName.charAt(0)}
                </div>
              )}
            </div>
            <div className="ml-3">
              <div className="text-sm font-medium">{userName}</div>
              <div className="text-xs text-muted-foreground">{displayRole}</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                  isActive 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-foreground hover:bg-muted/50'
                )}
                onClick={() => setIsOpen(false)}
              >
                <item.icon className={cn('mr-3 h-5 w-5 flex-shrink-0')} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
} 