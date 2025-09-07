"use client"

import React from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { List, MessageSquare, FileText, Package, DollarSign, MoreHorizontal, MessageCircle } from "lucide-react"
import { 
  CheckCircleIcon, 
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  BellAlertIcon,
  ClockIcon,
  UserPlusIcon,
  DocumentCheckIcon,
  PlusCircleIcon,
  ArrowPathIcon
} from "@heroicons/react/24/outline"
import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

interface ClientProject {
  id: string;
  title: string;
  status: 'Planned' | 'In Progress' | 'Completed' | 'On Hold';
  dueDate: string;
  teamMembers: string[];
  progress: number;
  description?: string;
  startDate?: string;
  tasks?: { id: string; title: string; completed: boolean }[];
  documents?: { id: string; name: string; url: string; size: string }[];
}

// Type definitions for transformed data
interface TransformedProject extends ClientProject {
  teamMemberNames: string[];
}

interface StatusBadgeProps {
  status: string;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const getStatusStyles = () => {
    switch (status) {
      case "In Progress":
        return "bg-blue-100 text-blue-800";
      case "Completed":
        return "bg-green-100 text-green-800";
      case "On Hold":
        return "bg-amber-100 text-amber-800";
      case "Planned":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Badge className={`${getStatusStyles()} font-medium hover:brightness-95`}>
      {status}
    </Badge>
  );
};

interface TeamAvatarsProps {
  members: string[];
}

const TeamAvatars = ({ members }: TeamAvatarsProps) => {
  const getAvatarUrl = (member: string) => {
    return `https://api.dicebear.com/7.x/micah/svg?seed=${member.toLowerCase().replace(/\s+/g, '-')}`;
  };

  return (
    <div className="flex -space-x-3">
      {members.slice(0, 3).map((member) => (
        <Avatar key={member} className="h-10 w-10 border-2 border-white">
          <AvatarImage src={getAvatarUrl(member)} alt={member} />
          <AvatarFallback>{member.charAt(0)}</AvatarFallback>
        </Avatar>
      ))}
      {members.length > 3 && (
        <Avatar className="h-10 w-10 border-2 border-white">
           <AvatarFallback className="flex h-full w-full items-center justify-center rounded-full bg-gray-100 text-xs font-medium">
              +{members.length - 3}
           </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
};

interface ProgressBarProps {
  percentage: number;
}

const ProgressBar = ({ percentage }: ProgressBarProps) => {
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{percentage}%</span>
      </div>
      <Progress value={percentage} className="h-2" />
    </div>
  );
};

export default function ClientDashboardPage() {
  const router = useRouter();
  const { user } = useUser();
  
  // Real Convex queries
  const rawProjects = useQuery(
    api.projects.getProjectsByClient,
    user?.id ? { clientId: user.id } : "skip"
  );
  
  const conversations = useQuery(api.messages.getConversationsForUser) || [];
  
  const invoices = useQuery(
    api.invoices.getInvoicesForUser,
    user?.id ? { userId: user.id } : "skip"
  ) || [];

  // New dashboard queries for real-time data
  const attentionItems = useQuery(
    api.dashboard.getClientAttentionItems,
    user?.id ? { clientId: user.id } : "skip"
  ) || [];
  
  const realActivityFeed = useQuery(
    api.dashboard.getClientActivityFeed,
    user?.id ? { clientId: user.id, limit: 10 } : "skip"
  ) || [];

  // Transform raw project data to match component interface
  const clientProjects: TransformedProject[] = React.useMemo(() => {
    if (!rawProjects) return [];
    
    return rawProjects.map(project => ({
      id: project._id,
      title: project.title,
      status: project.status || 'Planned',
      dueDate: project.dueDate ? new Date(project.dueDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      teamMembers: project.teamMembers?.map(member => member.id) || [],
      teamMemberNames: project.teamMembers?.map(member => member.name) || [],
      progress: project.progress || 0,
      description: project.description,
      startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : undefined,
      tasks: [], // Would need separate query for tasks
      documents: [] // Would need separate query for documents
    }));
  }, [rawProjects]);

  // Calculate real statistics
  const activeProjects = clientProjects.filter(p => p.status === 'In Progress' || p.status === 'Planned');
  const clientActiveProjectsCount = activeProjects.length;
  
  // Calculate unread messages
  const clientUnreadMessages = conversations.reduce((total, conv) => total + (conv.unreadCount || 0), 0);
  
  // Calculate pending invoices and amount
  const pendingInvoices = invoices.filter(invoice => 
    invoice.status && invoice.status.toLowerCase() !== 'paid' && invoice.status.toLowerCase() !== 'draft'
  );
  const clientPendingInvoices = pendingInvoices.length;
  const pendingInvoiceAmount = pendingInvoices.reduce((total, invoice) => 
    total + (typeof invoice.total === 'number' ? invoice.total : 0), 0
  );
  
  // For now, use a simple calculation for files - in real implementation, would need activity/documents query
  const clientFilesShared = clientProjects.length; // Placeholder - would be from document uploads

  // Generate recent activity from available data
  const recentActivity = React.useMemo(() => {
    const activities = [];
    
    // Add project-based activities
    clientProjects.forEach(project => {
      if (project.status === 'In Progress') {
        activities.push({
          id: `proj-${project.id}`,
          type: 'project_status',
          description: `Project "${project.title}" is in progress`,
          project: project.title,
          projectId: project.id,
          timestamp: '1 day ago'
        });
      }
      
      if (project.progress > 50) {
        activities.push({
          id: `progress-${project.id}`,
          type: 'task_completed',
          description: `Project "${project.title}" is ${project.progress}% complete`,
          project: project.title,
          projectId: project.id,
          timestamp: '2 hours ago'
        });
      }
    });
    
    // Add message-based activities
    conversations.forEach((conv, index) => {
      if (conv.unreadCount && conv.unreadCount > 0) {
        activities.push({
          id: `msg-${conv._id}`,
          type: 'message_received',
          description: `New message from team member`,
          project: 'Team Communication',
          projectId: '',
          timestamp: `${index + 1} hours ago`
        });
      }
    });
    
    return activities.slice(0, 5); // Limit to 5 most recent
  }, [clientProjects, conversations]);
  
  // Calculate next deadline
  const getNextDeadline = () => {
    const activeDates = activeProjects
      .map(p => new Date(p.dueDate))
      .filter(date => date > new Date())
      .sort((a, b) => a.getTime() - b.getTime());
    
    if (activeDates.length === 0) return null;
    
    const nextDate = activeDates[0];
    const today = new Date();
    const diffTime = nextDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return { date: nextDate, daysLeft: diffDays };
  };
  
  const nextDeadline = getNextDeadline();

  const handleRowClick = (projectId: string) => {
    router.push('/client/projects');
  };

  // Loading state
  const isLoading = rawProjects === undefined || conversations === undefined || invoices === undefined;

  // Error handling
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <p className="text-gray-600">Please sign in to view your dashboard.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="mb-2">
          <div className="h-8 bg-gray-200 animate-pulse rounded w-80 mb-2"></div>
          <div className="h-4 bg-gray-200 animate-pulse rounded w-96"></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-6 bg-gray-200 rounded w-32"></div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-48 mb-4"></div>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
      <div className="flex flex-col gap-6 p-6">
        {/* Client-focused header */}
        <div className="mb-2">
          <h1 className="text-2xl font-bold text-gray-900">Your Projects Overview</h1>
          <p className="text-gray-600 mt-1">Stay updated on your project progress and team communications</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
            <div>
                  <p className="text-sm text-[#707070]">Your Active Projects</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientActiveProjectsCount}</p>
                </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <Package className="w-6 h-6 text-[#333333]" />
            </div>
            </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                {nextDeadline ? (
                  <div className={`px-2 py-1 rounded-full ${
                    nextDeadline.daysLeft <= 3 ? 'bg-red-50 text-red-700 border border-red-100' :
                    nextDeadline.daysLeft <= 7 ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                    'bg-green-50 text-green-700 border border-green-100'
                  }`}>
                    Next deadline in {nextDeadline.daysLeft} days
                  </div>
                ) : (
                  <Link href="/client/projects" className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100 hover:bg-blue-100">
                    View all projects
                  </Link>
                )}
            </div>
            </div>
        
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
            <div>
                  <p className="text-sm text-[#707070]">Team Updates</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientUnreadMessages}</p>
            </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <MessageSquare className="w-6 h-6 text-[#333333]" />
            </div>
            </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                {clientUnreadMessages > 0 ? (
                  <div className="bg-purple-50 text-purple-700 px-2 py-1 rounded-full border border-purple-100">
                    Your team has updates for you
                  </div>
                ) : (
                  <Link href="/client/messages" className="bg-purple-50 text-purple-700 px-2 py-1 rounded-full border border-purple-100 hover:bg-purple-100">
                    Message your team
                   </Link>
                )}
            </div>
      </div>

             <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
                    <div className="flex items-center justify-between">
                      <div>
                  <p className="text-sm text-[#707070]">Amount Due</p>
                  <p className="text-2xl font-medium text-[#333333]">
                    {clientPendingInvoices > 0 ? `$${pendingInvoiceAmount.toLocaleString()}` : '$0'}
                  </p>
                      </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <DollarSign className="w-6 h-6 text-[#333333]" />
                      </div>
                    </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                {clientPendingInvoices > 0 ? (
                  <div className="bg-amber-50 text-amber-700 px-2 py-1 rounded-full border border-amber-100">
                    Payment keeps projects on track
                  </div>
                ) : (
                  <Link href="/client/billing" className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100 hover:bg-green-100">
                    View payment history
                   </Link>
                )}
                    </div>
                  </div>
          
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
              <div>
                  <p className="text-sm text-[#707070]">New Files Available</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientFilesShared}</p>
                </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <FileText className="w-6 h-6 text-[#333333]" />
                </div>
              </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                {clientFilesShared > 0 ? (
                  <div className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100">
                    Download latest deliverables
                  </div>
                ) : (
                  <Link href="/client/documents" className="bg-gray-50 text-gray-700 px-2 py-1 rounded-full border border-gray-100 hover:bg-gray-100">
                    View all files
                   </Link>
                )}
              </div>
            </div>
          </div>

        <h2 className="text-xl font-semibold">Your Project Progress</h2>
        <div className="bg-white overflow-hidden border border-gray-200 rounded-lg">
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project Name
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Deadline
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Team
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </TableHead>
                <TableHead className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white divide-y divide-gray-200">
            {clientProjects.map((project) => (
                <TableRow 
                  key={project.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleRowClick(project.id)}
                >
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{project.title}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={project.status} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(project.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <TeamAvatars members={project.teamMemberNames} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <ProgressBar percentage={project.progress} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                     <Button variant="ghost" size="icon" tabIndex={-1} aria-hidden="true"> 
                        <MoreHorizontal className="h-4 w-4 text-gray-400" />
                        <span className="sr-only">View Details (navigates)</span>
                      </Button>
                  </TableCell>
                </TableRow>
              ))}
              {clientProjects.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-48">
                    <div className="flex flex-col items-center justify-center py-8">
                      <div className="w-12 h-12 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <Package className="w-6 h-6 text-black" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No Projects Available</h3>
                      <p className="text-sm text-gray-600 text-center">
                        Your projects will appear here once they are created.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
            </div>
            
        {/* Side by side: Attention needed + Activity feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Items Needing Your Attention */}
          <div className="flex flex-col">
            <h2 className="text-xl font-semibold mb-4">Items Needing Your Attention</h2>
            <div className="bg-white border border-gray-200 rounded-lg p-4 h-80">
              {attentionItems.length > 0 ? (
                <div className="space-y-3 h-full overflow-y-auto scrollbar-hide">
                  {attentionItems.map((item: any) => (
                    <div 
                      key={item.id}
                      className={`flex items-center justify-between p-3 rounded-md border h-16 flex-shrink-0 ${
                        item.priority === 'critical' ? 'bg-red-50 border-red-200' :
                        item.priority === 'high' ? 'bg-amber-50 border-amber-200' :
                        item.priority === 'medium' ? 'bg-purple-50 border-purple-200' :
                        'bg-blue-50 border-blue-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-7 w-7 ${
                          item.priority === 'critical' ? 'text-red-500' :
                          item.priority === 'high' ? 'text-amber-500' :
                          item.priority === 'medium' ? 'text-purple-500' :
                          'text-blue-500'
                        }`}>
                          {item.type === 'task_comments_pending' ? (
                            <MessageCircle className="h-7 w-7" />
                          ) : item.priority === 'critical' ? (
                            <ExclamationTriangleIcon className="h-7 w-7" />
                          ) : item.priority === 'high' ? (
                            <BellAlertIcon className="h-7 w-7" />
                          ) : item.priority === 'medium' ? (
                            <ClockIcon className="h-7 w-7" />
                          ) : (
                            <InformationCircleIcon className="h-7 w-7" />
                          )}
                        </div>
                        <span className="text-sm font-medium text-gray-800">
                          {item.title}
                        </span>
                      </div>
                      <Link 
                        href={item.link}
                        className={`text-sm font-medium ${
                          item.priority === 'critical' ? 'text-red-700 hover:text-red-800' :
                          item.priority === 'high' ? 'text-amber-700 hover:text-amber-800' :
                          item.priority === 'medium' ? 'text-purple-700 hover:text-purple-800' :
                          'text-blue-700 hover:text-blue-800'
                        }`}
                      >
                        {item.priority === 'critical' ? 'Fix →' : 'View →'}
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center max-w-sm mx-auto">
                    <div className="w-12 h-12 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <CheckCircleIcon className="w-6 w-6 text-black" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Everything's On Track</h3>
                    <p className="text-sm text-gray-600">
                      No urgent items require your attention right now.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* What's Happening */}
          <div className="flex flex-col">
            <h2 className="text-xl font-semibold mb-4">What's Happening</h2>
            <div className="bg-white border border-gray-200 rounded-lg p-4 h-80">
              {realActivityFeed.length > 0 ? (
                <div className="space-y-3 h-full overflow-y-auto scrollbar-hide">
                  {realActivityFeed.map((activity: any) => {
                    // Simple time formatting
                    const getTimeAgo = (timestamp: number) => {
                      const seconds = Math.floor((Date.now() - timestamp) / 1000);
                      if (seconds < 60) return "just now";
                      if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
                      if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
                      return `${Math.floor(seconds / 86400)} days ago`;
                    };
                    
                    return (
                      <div key={activity._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-200 h-16 flex-shrink-0">
                        <div className="flex items-center gap-3">
                          <div className={`h-7 w-7 ${
                            activity.type === 'task_completed' ? 'text-green-500' :
                            activity.type === 'task_created' ? 'text-blue-500' :
                            activity.type === 'project_status_changed' ? 'text-purple-500' :
                            activity.type === 'team_member_assigned' ? 'text-orange-500' :
                            activity.type === 'task_commented' ? 'text-blue-500' :
                            'text-gray-400'
                          }`}>
                            {activity.type === 'task_completed' ? (
                              <DocumentCheckIcon className="h-7 w-7" />
                            ) : activity.type === 'task_created' ? (
                              <PlusCircleIcon className="h-7 w-7" />
                            ) : activity.type === 'project_status_changed' ? (
                              <ArrowPathIcon className="h-7 w-7" />
                            ) : activity.type === 'team_member_assigned' ? (
                              <UserPlusIcon className="h-7 w-7" />
                            ) : activity.type === 'task_commented' ? (
                              <MessageCircle className="h-7 w-7" />
                            ) : (
                              <InformationCircleIcon className="h-7 w-7" />
                            )}
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-800">
                              {activity.description}
                            </span>
                            <p className="text-xs text-gray-500 mt-1">
                              {getTimeAgo(activity.timestamp)}
                            </p>
                          </div>
                        </div>
                        {activity.projectId && (
                          <Link 
                            href={`/client/projects?projectId=${activity.projectId}`} 
                            className="text-sm text-gray-600 hover:text-gray-800 font-medium"
                          >
                            View →
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center max-w-sm mx-auto">
                    <div className="w-12 h-12 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <ClipboardDocumentListIcon className="w-6 h-6 text-black" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Activity Yet</h3>
                    <p className="text-sm text-gray-600">
                      Team activities and project updates will appear here as work progresses.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
  );
} 