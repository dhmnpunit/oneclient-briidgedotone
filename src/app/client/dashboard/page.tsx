"use client"

import React from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { List, MessageSquare, FileText, Package, DollarSign, MoreHorizontal } from "lucide-react"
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

const clientProjects: ClientProject[] = [
  {
    id: "p1", title: "E-commerce Platform", status: "In Progress", dueDate: "2024-09-15", 
    teamMembers: ["Alice Smith", "Bob Johnson", "Charlie Brown"], progress: 75,
    description: "Full-featured e-commerce platform with custom checkout.", startDate: "2024-06-01",
    tasks: [{id:"t1", title:"Setup project", completed: true}, {id:"t2", title:"Design homepage", completed: true}, {id:"t3", title:"Develop cart", completed: false}],
    documents: [{id: "d1", name: "Project Brief v1.pdf", url: "#", size: "1.2MB"}, {id: "d2", name: "Wireframes.fig", url: "#", size: "3.5MB"}]
  },
  {
    id: "p2", title: "Mobile App Design", status: "Planned", dueDate: "2024-11-01", 
    teamMembers: ["David Williams", "Eve Davis"], progress: 30,
    description: "UI/UX design phase for a new iOS and Android application.", startDate: "2024-08-01",
    tasks: [],
    documents: []
  },
  {
    id: "p3", title: "Brand Identity Refresh", status: "Completed", dueDate: "2024-06-30", 
    teamMembers: [],
     progress: 100,
    description: "Complete overhaul of brand assets and guidelines.", startDate: "2024-04-15",
    tasks: [{id:"t7", title:"Logo concepts", completed: true}, {id:"t8", title:"Style guide", completed: true}, {id:"t9", title:"Asset delivery", completed: true}],
    documents: [{id: "d3", name: "Final Logo Pack.zip", url: "#", size: "15MB"}, {id: "d4", name: "Brand Guidelines.pdf", url: "#", size: "4.1MB"}]
  },
];

const recentActivity = [
  { id: "a1", type: "task_completed", description: "Task 'User Authentication' marked complete.", project: "E-commerce Platform", projectId: "p1", timestamp: "2 hours ago" },
  { id: "a2", type: "file_uploaded", description: "Document 'Initial Wireframes v2' uploaded.", project: "Mobile App Design", projectId: "p2", timestamp: "1 day ago" },
  { id: "a3", type: "message_received", description: "New message from John Doe.", project: "E-commerce Platform", projectId: "p1", timestamp: "2 days ago" },
  { id: "a4", type: "project_status", description: "Project status changed to In Progress.", project: "Mobile App Design", projectId: "p2", timestamp: "3 days ago" },
];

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

  const activeProjects = clientProjects.filter(p => p.status === 'In Progress' || p.status === 'Planned');
  const clientActiveProjectsCount = activeProjects.length; 
  const clientUnreadMessages = 3;
  const clientPendingInvoices = 1;
  const pendingInvoiceAmount = 2400; // Mock amount - in real app would come from invoice data
  const clientFilesShared = recentActivity.filter(a => a.type === 'file_uploaded').length;
  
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
    router.push(`/client/projects?projectId=${projectId}`);
  };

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
        <div className="bg-white overflow-hidden border border-gray-200 rounded-lg shadow-sm">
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
                    <TeamAvatars members={project.teamMembers} />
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
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No projects found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
            </div>
            
        {/* Side by side: Attention needed + Activity feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Items Needing Your Attention */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Items Needing Your Attention</h2>
            {(nextDeadline && nextDeadline.daysLeft <= 7) || clientUnreadMessages > 0 || clientPendingInvoices > 0 ? (
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">
                <div className="space-y-3">
                  {nextDeadline && nextDeadline.daysLeft <= 7 && (
                    <div className="flex items-center justify-between p-3 bg-amber-50 rounded-md border border-amber-200">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 bg-amber-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium text-gray-800">
                          Upcoming deadline in {nextDeadline.daysLeft} days
                        </span>
                      </div>
                      <Link href="/client/projects" className="text-sm text-amber-700 hover:text-amber-800 font-medium">
                        View →
                      </Link>
                    </div>
                  )}
                  {clientUnreadMessages > 0 && (
                    <div className="flex items-center justify-between p-3 bg-purple-50 rounded-md border border-purple-200">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 bg-purple-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium text-gray-800">
                          {clientUnreadMessages} unread team updates
                        </span>
                      </div>
                      <Link href="/client/messages" className="text-sm text-purple-700 hover:text-purple-800 font-medium">
                        Read →
                      </Link>
                    </div>
                  )}
                  {clientPendingInvoices > 0 && (
                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-md border border-red-200">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium text-gray-800">
                          Payment due: ${pendingInvoiceAmount.toLocaleString()}
                        </span>
                      </div>
                      <Link href="/client/billing" className="text-sm text-red-700 hover:text-red-800 font-medium">
                        Pay →
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6">
                <div className="text-center">
                  <div className="text-green-500 text-3xl mb-3">✅</div>
                  <p className="text-lg font-medium text-gray-900">All Caught Up!</p>
                  <p className="text-sm text-gray-600 mt-1">No urgent items need your attention.</p>
                </div>
              </div>
            )}
          </div>

          {/* What's Happening */}
          <div>
            <h2 className="text-xl font-semibold mb-4">What's Happening</h2>
            <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">
              {recentActivity.length > 0 ? (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {recentActivity.map((activity) => {
                    // Transform activity descriptions to be client-focused
                    const getClientFriendlyDescription = (activity: any) => {
                      switch (activity.type) {
                        case 'task_completed':
                          return `Team completed: ${activity.description.replace('Task ', '').replace(' marked complete.', '')}`;
                        case 'file_uploaded':
                          return `New file ready: ${activity.description.replace('Document ', '').replace(' uploaded.', '')}`;
                        case 'message_received':
                          return `${activity.description.replace('New message from ', '')} sent you a message`;
                        case 'project_status':
                          return `Project moved to ${activity.description.replace('Project status changed to ', '')}`;
                        default:
                          return activity.description;
                      }
                    };

                    // Get activity styling matching attention section
                    const getActivityStyle = (type: string) => {
                      switch (type) {
                        case 'task_completed':
                          return { bg: 'bg-green-50', border: 'border-green-200', dot: 'bg-green-500' };
                        case 'file_uploaded':
                          return { bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-500' };
                        case 'message_received':
                          return { bg: 'bg-purple-50', border: 'border-purple-200', dot: 'bg-purple-500' };
                        case 'project_status':
                          return { bg: 'bg-orange-50', border: 'border-orange-200', dot: 'bg-orange-500' };
                        default:
                          return { bg: 'bg-gray-50', border: 'border-gray-200', dot: 'bg-gray-500' };
                      }
                    };

                    const style = getActivityStyle(activity.type);
                    
                    return (
                      <div key={activity.id} className={`flex items-center justify-between p-3 ${style.bg} rounded-md border ${style.border}`}>
                        <div className="flex items-center gap-3">
                          <div className={`h-2 w-2 ${style.dot} rounded-full`}></div>
                          <span className="text-sm font-medium text-gray-800">
                            {getClientFriendlyDescription(activity)}
                          </span>
                        </div>
                        {activity.project && (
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
                <div className="p-6">
                  <div className="text-center">
                    <div className="text-gray-400 text-3xl mb-3">📭</div>
                    <p className="text-lg font-medium text-gray-900">No Activity Yet</p>
                    <p className="text-sm text-gray-600 mt-1">Your team's updates will appear here.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
  );
} 