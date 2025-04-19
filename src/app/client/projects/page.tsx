"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Filter,
  ArrowUpDown,
  Clock,
  Calendar,
  Users,
  AlertCircle,
  MoreHorizontal,
  FileText,
  MessageSquare
} from "lucide-react";
import Link from 'next/link';
import { mockClients, mockProjects, mockAgencyMembers } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Get the first client for demonstration
const clientData = mockClients[0];

// Filter projects for this client
const clientProjects = mockProjects.filter(project => 
  project.clientId === clientData.id
);

// Get team member name by ID
const getTeamMemberName = (memberId: string) => {
  const member = mockAgencyMembers.find(member => member.id === memberId);
  return member ? member.name : 'Unassigned';
};

// Get team member avatar by ID
const getTeamMemberAvatar = (memberId: string) => {
  const member = mockAgencyMembers.find(member => member.id === memberId);
  return member ? member.avatar : '/avatars/placeholder.svg';
};

const statusVariantMap: { [key: string]: "default" | "secondary" | "destructive" | "outline" } = {
  "In Progress": "default",
  "Planning": "secondary",
  "Completed": "outline", // Use outline for completed for less visual weight
  "On Hold": "destructive", // Or a more neutral variant if preferred
};

export default function ClientProjectsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Filter and sort projects
  const filteredProjects = clientProjects
    .filter(project => 
      (statusFilter ? project.status === statusFilter : true) &&
      (
        project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getTeamMemberName(project.assignedToId).toLowerCase().includes(searchTerm.toLowerCase())
      )
    )
    .sort((a, b) => {
      if (sortBy === 'dueDate') {
        return sortDirection === 'asc' 
          ? new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
          : new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
      } else if (sortBy === 'name') {
        return sortDirection === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      } else if (sortBy === 'status') {
        return sortDirection === 'asc'
          ? a.status.localeCompare(b.status)
          : b.status.localeCompare(a.status);
      } else if (sortBy === 'assignedTo') {
        return sortDirection === 'asc'
          ? getTeamMemberName(a.assignedToId).localeCompare(getTeamMemberName(b.assignedToId))
          : getTeamMemberName(b.assignedToId).localeCompare(getTeamMemberName(a.assignedToId));
      }
      return 0;
    });
  
  // Function to format date
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };
  
  // Get days until due
  const getDaysUntilDue = (dueDate: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };
  
  // Get project progress - mock implementation
  const getProjectProgress = (project: typeof mockProjects[0]) => {
    // In a real app, this would calculate based on completed tasks
    switch (project.status) {
      case 'completed':
        return 100;
      case 'in-progress':
        // Deterministic value based on project id instead of random
        const projectIdNum = parseInt(project.id, 10);
        return 25 + ((projectIdNum % 10) * 5); // Values between 25-70%
      case 'not-started':
        return 0;
      default:
        return 0;
    }
  };
  
  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Completed</Badge>;
      case 'in-progress':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">In Progress</Badge>;
      case 'not-started':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">Not Started</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };
  
  // Toggle sort function
  const toggleSort = (column: string) => {
    if (sortBy === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortDirection('asc');
    }
  };
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Projects</h1>
          <p className="text-muted-foreground">View and manage all your projects</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild>
            <Link href="/client/messages/new">
              <MessageSquare className="h-4 w-4 mr-2" /> Request New Project
            </Link>
          </Button>
        </div>
      </div>
      
      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search projects..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Filter className="h-4 w-4 mr-2" />
                {statusFilter ? (
                  <>Filter: {statusFilter.replace('-', ' ').charAt(0).toUpperCase() + statusFilter.replace('-', ' ').slice(1)}</>
                ) : (
                  <>Filter</>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setStatusFilter(null)}>
                All Projects
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('in-progress')}>
                In Progress
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('completed')}>
                Completed
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('not-started')}>
                Not Started
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Projects grid - small screens */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
        {filteredProjects.length > 0 ? (
          filteredProjects.map(project => {
            const progress = getProjectProgress(project);
            const daysUntilDue = getDaysUntilDue(project.dueDate);
            const isOverdue = daysUntilDue < 0 && project.status !== 'completed';
            
            return (
              <Card key={project.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-6">
                    <div className="flex justify-between items-start">
                      <h3 className="font-medium">{project.name}</h3>
                      <StatusBadge status={project.status} />
                    </div>
                    
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{project.description}</p>
                    
                    <div className="mt-4">
                      <div className="flex justify-between items-center text-sm">
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="h-2 mt-1" />
                    </div>
                    
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          Managed by: {getTeamMemberName(project.assignedToId)}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className={cn(
                          "text-muted-foreground",
                          isOverdue && "text-red-500 font-medium"
                        )}>
                          Due {formatDate(project.dueDate)}
                          {isOverdue && ' (Overdue)'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="border-t p-3 bg-muted/30 flex justify-end gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/client/messages?project=${project.id}`}>
                        <MessageSquare className="h-4 w-4 mr-2" /> Message
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/client/projects/${project.id}`}>
                        View Details
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card className="col-span-2 p-8 text-center">
            <div className="flex flex-col items-center">
              <Clock className="h-10 w-10 text-muted-foreground/60 mb-4" />
              <h3 className="text-lg font-medium">No projects found</h3>
              <p className="text-muted-foreground">No projects matching your search criteria.</p>
            </div>
          </Card>
        )}
      </div>
      
      {/* Projects table - large screens */}
      <Card className="hidden lg:block">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px] cursor-pointer" onClick={() => toggleSort('name')}>
                  <div className="flex items-center">
                    Project Name
                    {sortBy === 'name' && (
                      <ArrowUpDown className={cn(
                        "ml-2 h-4 w-4", 
                        sortDirection === 'desc' && "transform rotate-180"
                      )} />
                    )}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => toggleSort('assignedTo')}>
                  <div className="flex items-center">
                    Assigned To
                    {sortBy === 'assignedTo' && (
                      <ArrowUpDown className={cn(
                        "ml-2 h-4 w-4", 
                        sortDirection === 'desc' && "transform rotate-180"
                      )} />
                    )}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => toggleSort('status')}>
                  <div className="flex items-center">
                    Status
                    {sortBy === 'status' && (
                      <ArrowUpDown className={cn(
                        "ml-2 h-4 w-4", 
                        sortDirection === 'desc' && "transform rotate-180"
                      )} />
                    )}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => toggleSort('dueDate')}>
                  <div className="flex items-center">
                    Due Date
                    {sortBy === 'dueDate' && (
                      <ArrowUpDown className={cn(
                        "ml-2 h-4 w-4", 
                        sortDirection === 'desc' && "transform rotate-180"
                      )} />
                    )}
                  </div>
                </TableHead>
                <TableHead>Progress</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProjects.length > 0 ? (
                filteredProjects.map(project => {
                  const progress = getProjectProgress(project);
                  const daysUntilDue = getDaysUntilDue(project.dueDate);
                  const isOverdue = daysUntilDue < 0 && project.status !== 'completed';
                  
                  return (
                    <TableRow key={project.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{project.name}</p>
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {project.description}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-muted overflow-hidden">
                            <Image 
                              src={getTeamMemberAvatar(project.assignedToId)} 
                              alt={getTeamMemberName(project.assignedToId)}
                              width={32}
                              height={32}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <span>{getTeamMemberName(project.assignedToId)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariantMap[project.status] || 'secondary'}>{project.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className={cn(
                          isOverdue && "text-red-500 font-medium"
                        )}>
                          {formatDate(project.dueDate)}
                          {isOverdue && (
                            <div className="flex items-center text-xs mt-1">
                              <AlertCircle className="h-3 w-3 mr-1" />
                              <span>Overdue</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="w-[100px]">
                          <div className="flex justify-between text-xs mb-1">
                            <span>{progress}%</span>
                          </div>
                          <Progress value={progress} className="h-2" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/client/projects/${project.id}`}>
                              View
                            </Link>
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="ml-2">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/client/messages?project=${project.id}`}>
                                  Message Team
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/client/invoices?project=${project.id}`}>
                                  View Invoices
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/client/files?project=${project.id}`}>
                                  View Files
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Clock className="h-8 w-8 text-muted-foreground/60 mb-2" />
                      <h3 className="font-medium">No projects found</h3>
                      <p className="text-sm text-muted-foreground">
                        No projects matching your search criteria.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
} 