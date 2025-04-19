"use client"

import React, { useState } from 'react';
// Remove unused Card imports
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  List, MessageSquare, FileText, Package, DollarSign, MoreHorizontal, X, Calendar, MessageCircle, 
  ListX, FileX, Users 
} from "lucide-react"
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
// Remove Tabs imports
// import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
// Add Tooltip and Separator imports
// import {
//   TooltipProvider,
//   Tooltip,
//   TooltipTrigger,
//   TooltipContent,
// } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

// Mock Data - Enhanced for Table View (Replace with actual data fetching)
interface ClientProject {
  id: string;
  title: string;
  status: 'Planned' | 'In Progress' | 'Completed' | 'On Hold';
  dueDate: string;
  teamMembers: string[]; // Use member IDs or names
  progress: number;
  // Add fields needed for detail panel (adapt from agency owner mock data)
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
    tasks: [], // Example: Empty tasks for testing empty state
    documents: [] // Example: Empty documents for testing empty state
  },
  {
    id: "p3", title: "Brand Identity Refresh", status: "Completed", dueDate: "2024-06-30", 
    teamMembers: [], // Example: Empty team for testing empty state
     progress: 100,
    description: "Complete overhaul of brand assets and guidelines.", startDate: "2024-04-15",
    tasks: [{id:"t7", title:"Logo concepts", completed: true}, {id:"t8", title:"Style guide", completed: true}, {id:"t9", title:"Asset delivery", completed: true}],
    documents: [{id: "d3", name: "Final Logo Pack.zip", url: "#", size: "15MB"}, {id: "d4", name: "Brand Guidelines.pdf", url: "#", size: "4.1MB"}]
  },
];

// Updated Recent Activity Mock Data
const recentActivity = [
  { id: "a1", type: "task_completed", description: "Task 'User Authentication' marked complete.", project: "E-commerce Platform", projectId: "p1", timestamp: "2 hours ago" },
  { id: "a2", type: "file_uploaded", description: "Document 'Initial Wireframes v2' uploaded.", project: "Mobile App Design", projectId: "p2", timestamp: "1 day ago" },
  { id: "a3", type: "message_received", description: "New message from John Doe.", project: "E-commerce Platform", projectId: "p1", timestamp: "2 days ago" },
  { id: "a4", type: "project_status", description: "Project status changed to In Progress.", project: "Mobile App Design", projectId: "p2", timestamp: "3 days ago" }, // Added another type for variety
];

// --- Helper Components Copied from Agency Owner Projects Page --- 

// Status Badge Component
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

// Team Avatars Component
interface TeamAvatarsProps {
  members: string[];
}

const TeamAvatars = ({ members }: TeamAvatarsProps) => {
  const getAvatarUrl = (member: string) => {
    // Use micah style from DiceBear for consistent avatars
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

// Progress Bar Component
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

// --- End Helper Components --- 

export default function ClientDashboardPage() {
  
  // State for project details panel
  const [projectDetailPanelOpen, setProjectDetailPanelOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ClientProject | null>(null);

  // Placeholder data for the recommended client cards
  const clientActiveProjectsCount = clientProjects.filter(p => p.status === 'In Progress' || p.status === 'Planned').length; 
  const clientUnreadMessages = 3; // Example value
  const clientPendingInvoices = 1; // Example value
  const clientFilesShared = recentActivity.filter(a => a.type === 'file_uploaded').length; // Example: Count shared files from activity

  const handleRowClick = (projectId: string) => {
    const project = clientProjects.find(p => p.id === projectId);
    if (project) {
      setSelectedProject(project);
      setProjectDetailPanelOpen(true);
    }
  };

  // Helper function to format date
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    // Remove TooltipProvider as component is missing
    // <TooltipProvider>
      <div className="flex flex-col gap-6 p-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>

        {/* Overview Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Card 1: Active Projects */}
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
              <div>
                  <p className="text-sm text-[#707070]">Active Projects</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientActiveProjectsCount}</p>
                </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <Package className="w-6 h-6 text-[#333333]" />
                </div>
              </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                <Link href="/client/projects" className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100 hover:bg-blue-100">
                  View all projects
                </Link>
              </div>
            </div>
          
            {/* Card 2: Unread Messages */}
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
              <div>
                  <p className="text-sm text-[#707070]">Unread Messages</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientUnreadMessages}</p>
                </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <MessageSquare className="w-6 h-6 text-[#333333]" />
                </div>
              </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                <Link href="/client/messages" className="bg-purple-50 text-purple-700 px-2 py-1 rounded-full border border-purple-100 hover:bg-purple-100">
                  Go to inbox
                 </Link>
              </div>
            </div>
          
             {/* Card 3: Pending Invoices */}
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
              <div>
                  <p className="text-sm text-[#707070]">Pending Invoices</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientPendingInvoices}</p>
                </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <DollarSign className="w-6 h-6 text-[#333333]" />
                </div>
              </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                <Link href="/client/billing" className="bg-amber-50 text-amber-700 px-2 py-1 rounded-full border border-amber-100 hover:bg-amber-100">
                  View billing
                 </Link>
              </div>
            </div>
          
            {/* Card 4: Files Shared */}
            <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
              <div className="flex items-center justify-between">
              <div>
                  <p className="text-sm text-[#707070]">Files Shared</p>
                  <p className="text-2xl font-medium text-[#333333]">{clientFilesShared}</p>
                </div>
                <div className="bg-[#F5F5F5] p-3 rounded-full">
                  <FileText className="w-6 h-6 text-[#333333]" />
                </div>
              </div>
              <div className="mt-2 flex items-center text-xs text-[#707070]">
                <Link href="/client/documents" className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100 hover:bg-green-100">
                  View documents
                 </Link>
              </div>
            </div>
          </div>

        {/* REPLACED SECTION: Ongoing Projects Table (Agency Style) */}
        <h2 className="text-xl font-semibold">Project Overview</h2>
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
                    {formatDate(project.dueDate)}
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <TeamAvatars members={project.teamMembers} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <ProgressBar percentage={project.progress} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                     <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleRowClick(project.id); }}> 
                        <MoreHorizontal className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        <span className="sr-only">View Details</span>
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

        {/* REPLACED: Recent Activity Table */}
        <h2 className="text-xl font-semibold">Recent Activity</h2>
        <div className="bg-white overflow-hidden border border-gray-200 rounded-lg shadow-sm">
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                {/* Icon column - narrow */}
                <TableHead className="px-4 py-3 w-[50px] text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                   <span className="sr-only">Type</span>
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white divide-y divide-gray-200">
              {recentActivity.length > 0 ? (
                recentActivity.map((activity) => (
                  <TableRow key={activity.id} className="hover:bg-gray-50">
                    {/* Icon Cell */}
                    <TableCell className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center">
                         {activity.type === 'task_completed' && <List className="h-4 w-4 text-green-600" />}
                         {activity.type === 'file_uploaded' && <FileText className="h-4 w-4 text-blue-600" />}
                         {activity.type === 'message_received' && <MessageSquare className="h-4 w-4 text-purple-600" />}
                         {activity.type === 'project_status' && <Package className="h-4 w-4 text-orange-600" />}
                      </div>
                    </TableCell>
                    {/* Description Cell */}
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                      {activity.description}
                    </TableCell>
                    {/* Project Cell */}
                    <TableCell className="px-6 py-4 whitespace-nowrap">
                      {activity.project ? (
                          <Link href={`/client/projects/${activity.projectId}`} className="text-sm text-blue-600 hover:underline font-medium">
                             {activity.project}
                           </Link>
                      ) : (
                         <span className="text-sm text-gray-500">-</span> 
                      )}
                    </TableCell>
                    {/* Timestamp Cell */} 
                    <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {activity.timestamp}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    No recent activity.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

         {/* --- ADDED: Project Details Slide Panel (Improved UI/UX) --- */} 
         <div 
           className={`fixed top-0 right-0 w-full md:w-[550px] h-full bg-gray-50 shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${ 
             projectDetailPanelOpen ? 'translate-x-0' : 'translate-x-full' 
           }`} 
         > 
           {selectedProject && ( 
             <div className="h-full flex flex-col"> 
               {/* Sticky Header with border */}
               <div className="px-6 py-4 border-b border-gray-300 bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-100 sticky top-0 z-10"> 
                  <button 
                   onClick={() => setProjectDetailPanelOpen(false)} 
                   className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
                 >
                   <X className="h-5 w-5" />
                 </button>
                 <div className="flex flex-col gap-3"> 
                   <h3 className="text-lg font-semibold text-gray-900">{selectedProject.title}</h3> 
                   <div className="flex justify-between items-center"> 
                     <StatusBadge status={selectedProject.status} /> 
                      <span className="text-sm text-gray-500">{selectedProject.progress}% Complete</span>
                   </div> 
                   <div className="w-full mt-1"> 
                     <Progress value={selectedProject.progress} className="h-2" /> 
                   </div> 
                 </div> 
               </div> 
                
               {/* Scrollable Content - Use space-y-4 and add Separators */} 
               <div className="flex-1 overflow-y-auto p-6 pb-20 space-y-4"> 
                 {/* Details Section (Cards) */} 
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <h4 className="text-base font-semibold text-gray-800 mb-2">Description</h4>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">
                      {selectedProject.description || "No description provided."}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <h4 className="text-base font-semibold text-gray-800 mb-3">Timeline</h4>
                    <div className="divide-y divide-gray-100">
                      <div className="py-2 flex">
                        <div className="w-1/3 text-sm text-gray-500 flex items-center"><Calendar className="h-4 w-4 mr-2" /> Start Date</div>
                        <div className="w-2/3 text-sm font-medium text-gray-700">{formatDate(selectedProject.startDate)}</div>
                      </div>
                      <div className="py-2 flex">
                        <div className="w-1/3 text-sm text-gray-500 flex items-center"><Calendar className="h-4 w-4 mr-2" /> Due Date</div>
                        <div className="w-2/3 text-sm font-medium text-gray-700">{formatDate(selectedProject.dueDate)}</div>
                      </div>
                    </div>
                  </div>

                  {/* Separator - Added */} 
                  <Separator className="my-4" /> 

                  {/* Tasks Section (No Card) */} 
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-base font-semibold text-gray-800">Tasks</h4>
                      {(selectedProject.tasks || []).length > 0 && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                          {(selectedProject.tasks || []).filter(t => t.completed).length}/{(selectedProject.tasks || []).length} Completed
                        </span>
                      )} 
                    </div> 
                    {(selectedProject.tasks || []).length > 0 ? (
                      <div className="space-y-2">
                        {(selectedProject.tasks || []).map((task) => (
                          <div key={task.id} className="flex items-center p-2 bg-white rounded-md border border-gray-100">
                            <List className={`h-4 w-4 mr-2 flex-shrink-0 ${task.completed ? 'text-green-500' : 'text-gray-400'}`} />
                            <span className={`text-sm ${task.completed ? 'text-gray-500 line-through' : 'text-gray-700'}`}>{task.title}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center flex-col gap-2 text-sm text-gray-500 bg-white p-4 rounded-md border border-dashed border-gray-200">
                         <ListX className="h-6 w-6 text-gray-400" />
                         <span>No tasks added yet.</span> 
                      </div>
                     )}
                  </div>

                   {/* Separator - Added */} 
                  <Separator className="my-4" /> 

                  {/* Documents Section (No Card) */} 
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-base font-semibold text-gray-800">Documents</h4>
                      {(selectedProject.documents || []).length > 0 && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                          {(selectedProject.documents || []).length} files
                        </span>
                      )}
                    </div>
                    {(selectedProject.documents || []).length > 0 ? (
                      <div className="space-y-2 mt-2">
                        {(selectedProject.documents || []).map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between p-2 bg-white rounded-md border border-gray-100">
                            <div className="flex items-center flex-1 min-w-0 mr-2">
                              <FileText className="h-4 w-4 text-blue-500 mr-2 flex-shrink-0" />
                              <span className="text-sm text-gray-700 truncate" title={doc.name}>{doc.name}</span>
                            </div>
                            <span className="text-xs text-gray-500 mr-2 flex-shrink-0">{doc.size}</span>
                            <Button variant="outline" size="sm" asChild className="flex-shrink-0">
                              <a href={doc.url} download={doc.name}>Download</a>
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : ( 
                       <div className="flex items-center justify-center flex-col gap-2 text-sm text-gray-500 bg-white p-4 rounded-md border border-dashed border-gray-200">
                          <FileX className="h-6 w-6 text-gray-400" />
                          <span>No documents shared for this project yet.</span> 
                       </div>
                     )}
                  </div>
                   
                  {/* Separator - Added */} 
                  <Separator className="my-4" /> 

                  {/* Team Section (No Card) */}
                  <div> 
                    <div className="flex justify-between items-center mb-3">
                     <h4 className="text-base font-semibold text-gray-800">Assigned Team</h4>
                      {(selectedProject.teamMembers || []).length > 0 && (
                        <Button variant="outline" size="sm"> 
                           <MessageCircle className="h-3 w-3 mr-1.5" />
                            Message Team 
                         </Button> 
                       )}
                    </div>
                    {(selectedProject.teamMembers || []).length > 0 ? (
                      <div className="space-y-3">
                        {(selectedProject.teamMembers || []).map((member) => (
                          <div key={member} className="flex items-center justify-between p-2 bg-white rounded-md border border-gray-100">
                             <div className="flex items-center">
                               <Avatar className="h-10 w-10 mr-3 border border-gray-200">
                                 <AvatarImage src={`https://api.dicebear.com/7.x/micah/svg?seed=${member.toLowerCase().replace(/\s+/g, '-')}`} alt={member} />
                                 <AvatarFallback>{member.charAt(0)}</AvatarFallback>
                               </Avatar>
                               <div><p className="text-sm font-medium text-gray-900">{member}</p></div>
                             </div>
                             <Button variant="outline" size="sm">
                               <MessageCircle className="h-3 w-3 mr-1.5" />
                               Message
                             </Button>
                          </div>
                        ))}
                      </div>
                    ) : ( 
                       <div className="flex items-center justify-center flex-col gap-2 text-sm text-gray-500 bg-white p-4 rounded-md border border-dashed border-gray-200">
                          <Users className="h-6 w-6 text-gray-400" />
                          <span>Team information not available.</span> 
                       </div>
                     )}
                  </div>
               </div> 
             </div> 
           )} 
        </div>

         {/* Overlay */} 
         {projectDetailPanelOpen && ( 
           <div  
             className="fixed inset-0 bg-black/20 z-40" 
             onClick={() => setProjectDetailPanelOpen(false)} 
           /> 
         )} 

      </div>
    // </TooltipProvider>
  )
} 