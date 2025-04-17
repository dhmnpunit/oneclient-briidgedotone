"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  ChevronRight, 
  Calendar, 
  Users, 
  FileText, 
  Briefcase,
  BarChart3,
  Clock,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import Link from 'next/link';
import { mockAgencyMembers, mockProjects, mockTasks, mockClients } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

// Get the first member for demonstration
const memberData = mockAgencyMembers[0];

// Filter projects and tasks for this member
const memberProjects = mockProjects.filter(project => project.assignedToId === memberData.id);
const memberTasks = mockTasks.filter(task => task.assignedToId === memberData.id);
const memberClients = mockClients.filter(client => 
  memberData.clientIds && memberData.clientIds.includes(client.id)
);

// Count tasks by status
const tasksCompleted = memberTasks.filter(task => task.status === 'completed').length;
const tasksInProgress = memberTasks.filter(task => task.status === 'in-progress').length;
const tasksTodo = memberTasks.filter(task => task.status === 'todo').length;

// Project stats
const projectsActive = memberProjects.filter(project => 
  project.status === 'in-progress' || project.status === 'not-started'
).length;
const projectsCompleted = memberProjects.filter(project => project.status === 'completed').length;

// Upcoming deadlines - tasks due in the next 7 days
const today = new Date();
const nextWeek = new Date(today);
nextWeek.setDate(today.getDate() + 7);

const upcomingTasks = memberTasks
  .filter(task => 
    task.status !== 'completed' && 
    task.dueDate && 
    task.dueDate > today && 
    task.dueDate <= nextWeek
  )
  .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime());

export default function AgencyMemberDashboardPage() {
  // Function to format date
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };

  // Calculate completion percentage for projects
  const getProjectProgress = (projectId: string) => {
    const projectTasksTotal = memberTasks.filter(task => task.projectId === projectId).length;
    const projectTasksCompleted = memberTasks.filter(
      task => task.projectId === projectId && task.status === 'completed'
    ).length;
    
    return projectTasksTotal > 0
      ? Math.round((projectTasksCompleted / projectTasksTotal) * 100)
      : 0;
  };

  // Get project status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Completed</Badge>;
      case 'in-progress':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">In Progress</Badge>;
      case 'not-started':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">Not Started</Badge>;
      case 'on-hold':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">On Hold</Badge>;
      default:
        return null;
    }
  };
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/agency-member/tasks">
              View All Tasks
            </Link>
          </Button>
          <Button asChild>
            <Link href="/agency-member/projects">
              View All Projects
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Projects</p>
                <h2 className="text-3xl font-bold">{projectsActive}</h2>
              </div>
              <div className="p-3 bg-primary/10 rounded-full">
                <Briefcase className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Assigned Clients</p>
                <h2 className="text-3xl font-bold">{memberClients.length}</h2>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tasks In Progress</p>
                <h2 className="text-3xl font-bold">{tasksInProgress}</h2>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed Tasks</p>
                <h2 className="text-3xl font-bold">{tasksCompleted}</h2>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="col-span-1">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Current Projects</CardTitle>
              <Button variant="ghost" size="sm" asChild className="gap-1">
                <Link href="/agency-member/projects">
                  View All <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <CardDescription>Your active projects and their status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {memberProjects
                .filter(project => project.status !== 'completed')
                .slice(0, 3)
                .map(project => {
                  const progress = getProjectProgress(project.id);
                  const client = mockClients.find(c => c.id === project.clientId);
                  
                  return (
                    <div key={project.id} className="border rounded-md p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold">{project.name}</h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{client?.name}</span>
                            <span>•</span>
                            <span>Due {formatDate(project.dueDate)}</span>
                          </div>
                        </div>
                        {getStatusBadge(project.status)}
                      </div>
                      
                      <div className="mt-4">
                        <div className="flex justify-between items-center mb-1 text-sm">
                          <span>Progress</span>
                          <span className="font-medium">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-primary rounded-full h-2" 
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              
              {memberProjects.filter(project => project.status !== 'completed').length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <p>No active projects found.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="col-span-1">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Deadlines</CardTitle>
              <Button variant="ghost" size="sm" asChild className="gap-1">
                <Link href="/agency-member/tasks">
                  View All <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <CardDescription>Tasks due in the next 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingTasks.slice(0, 5).map(task => {
                const project = memberProjects.find(p => p.id === task.projectId);
                const dueDate = task.dueDate;
                const isOverdue = dueDate && dueDate < today;
                
                return (
                  <div key={task.id} className="flex items-start gap-3 border-b last:border-0 pb-4 last:pb-0">
                    <div className={cn(
                      "w-2 h-2 mt-2 rounded-full flex-shrink-0",
                      isOverdue ? "bg-red-500" : 
                      task.priority === 'high' ? "bg-orange-500" : 
                      task.priority === 'medium' ? "bg-blue-500" : "bg-green-500"
                    )} />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium truncate">{task.title}</h4>
                        <span className={cn(
                          "text-xs font-medium ml-2",
                          isOverdue ? "text-red-500" : "text-muted-foreground"
                        )}>
                          {isOverdue ? 'Overdue' : formatDate(dueDate!)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {project?.name}
                      </p>
                    </div>
                  </div>
                );
              })}
              
              {upcomingTasks.length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <p>No upcoming deadlines for the next 7 days.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clients */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle>Your Clients</CardTitle>
            <Button variant="ghost" size="sm" asChild className="gap-1">
              <Link href="/agency-member/clients">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <CardDescription>Clients assigned to you</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {memberClients.slice(0, 3).map(client => (
              <Card key={client.id} className="bg-muted/40 hover:bg-muted/60 transition">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <img src={client.avatar} alt={client.name} />
                    </Avatar>
                    <div className="min-w-0">
                      <h4 className="font-medium truncate">{client.name}</h4>
                      <p className="text-sm text-muted-foreground truncate">{client.companyName}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Projects</p>
                      <p className="font-medium">
                        {memberProjects.filter(p => p.clientId === client.id).length}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Tasks</p>
                      <p className="font-medium">
                        {memberTasks.filter(t => {
                          const project = memberProjects.find(p => p.id === t.projectId);
                          return project && project.clientId === client.id;
                        }).length}
                      </p>
                    </div>
                    <div className="text-center">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/agency-member/clients/${client.id}`}>
                          <span className="sr-only">View {client.name}</span>
                          View
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 