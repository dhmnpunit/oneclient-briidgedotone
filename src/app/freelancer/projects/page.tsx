"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Plus,
  Calendar as CalendarIcon,
  Filter,
  GridIcon,
  ListIcon,
  ArrowUpDown,
  ChevronRight,
  Clock,
  MoreHorizontal
} from "lucide-react";
import Link from 'next/link';
import { mockFreelancer, mockProjects, mockClients } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";

export default function FreelancerProjectsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortOption, setSortOption] = useState<string>('newest');
  
  const freelancerData = mockFreelancer;
  
  // Filter projects for this freelancer
  const freelancerProjects = mockProjects.filter(
    project => project.assignees && project.assignees.some(assignee => assignee.id === freelancerData.id)
  );

  // Format date function
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  // Calculate days until due
  const getDaysUntilDue = (dueDate: Date) => {
    const today = new Date();
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Calculate project progress
  const getProjectProgress = (project: any) => {
    const { completedTasks, totalTasks } = project;
    if (!totalTasks) return 0;
    return Math.round((completedTasks / totalTasks) * 100);
  };

  // Filter projects by search term and status
  let filteredProjects = freelancerProjects.filter(project => 
    (project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (statusFilter === 'all' || project.status === statusFilter)
  );

  // Sort projects
  if (sortOption === 'newest') {
    filteredProjects.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } else if (sortOption === 'oldest') {
    filteredProjects.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  } else if (sortOption === 'due-soon') {
    filteredProjects.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.getTime() - b.dueDate.getTime();
    });
  } else if (sortOption === 'budget-high') {
    filteredProjects.sort((a, b) => (b.budget || 0) - (a.budget || 0));
  } else if (sortOption === 'budget-low') {
    filteredProjects.sort((a, b) => (a.budget || 0) - (b.budget || 0));
  }

  // Get client name by id
  const getClientName = (clientId: string) => {
    const client = mockClients.find(c => c.id === clientId);
    return client ? client.name : 'Unknown Client';
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    let className = '';
    let displayText = status.replace(/-/g, ' ');
    
    switch(status) {
      case 'completed':
        className = 'bg-green-50 text-green-700 border-green-200';
        break;
      case 'in-progress':
        className = 'bg-blue-50 text-blue-700 border-blue-200';
        break;
      case 'planning':
        className = 'bg-orange-50 text-orange-700 border-orange-200';
        break;
      default:
        className = 'bg-gray-50 text-gray-700 border-gray-200';
    }
    
    return (
      <Badge variant="outline" className={cn(className, 'capitalize')}>
        {displayText}
      </Badge>
    );
  };
  
  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
        <div className="flex items-center gap-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Project
          </Button>
        </div>
      </div>

      {/* Filters and search */}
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
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="planning">Planning</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="due-soon">Due Soon</option>
            <option value="budget-high">Budget: High to Low</option>
            <option value="budget-low">Budget: Low to High</option>
          </select>
          
          <div className="flex items-center border rounded-md overflow-hidden">
            <button 
              className={cn(
                "p-2 h-10 w-10 flex items-center justify-center",
                viewMode === 'grid' ? "bg-muted" : "bg-transparent"
              )}
              onClick={() => setViewMode('grid')}
            >
              <GridIcon className="h-4 w-4" />
            </button>
            <button 
              className={cn(
                "p-2 h-10 w-10 flex items-center justify-center",
                viewMode === 'table' ? "bg-muted" : "bg-transparent"
              )}
              onClick={() => setViewMode('table')}
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.length > 0 ? (
            filteredProjects.map(project => {
              const progress = getProjectProgress(project);
              const daysUntilDue = project.dueDate ? getDaysUntilDue(project.dueDate) : null;
              
              return (
                <Card key={project.id} className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="p-6">
                      <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-lg">{project.name}</h3>
                        {getStatusBadge(project.status)}
                      </div>
                      
                      <p className="mt-2 text-muted-foreground text-sm line-clamp-2">
                        {project.description || "No description provided"}
                      </p>
                      
                      <div className="mt-4">
                        <div className="flex justify-between text-sm mb-2">
                          <span>Progress</span>
                          <span>{progress}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                      
                      <div className="mt-4 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Client:</span>
                          <span>{getClientName(project.clientId)}</span>
                        </div>
                        
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Budget:</span>
                          <span>${project.budget?.toLocaleString() || "—"}</span>
                        </div>
                        
                        {project.dueDate && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Due:</span>
                            <span className={daysUntilDue && daysUntilDue < 0 ? "text-red-500" : ""}>
                              {formatDate(project.dueDate)}
                              {daysUntilDue && daysUntilDue > 0 && (
                                <span className="text-muted-foreground ml-1">
                                  ({daysUntilDue} days left)
                                </span>
                              )}
                              {daysUntilDue && daysUntilDue < 0 && (
                                <span className="text-red-500 ml-1">
                                  (Overdue)
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="border-t p-3 bg-muted/30 flex justify-end">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/freelancer/projects/${project.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          ) : (
            <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-12 rounded-lg border bg-muted/30">
              <CalendarIcon className="h-10 w-10 text-muted-foreground/60 mx-auto mb-4" />
              <h3 className="text-lg font-medium">No projects found</h3>
              <p className="text-muted-foreground">No projects matching your search criteria.</p>
              <Button className="mt-4" asChild>
                <Link href="/freelancer/projects/new">
                  <Plus className="h-4 w-4 mr-2" />
                  Start a New Project
                </Link>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProjects.length > 0 ? (
                  filteredProjects.map(project => {
                    const progress = getProjectProgress(project);
                    const daysUntilDue = project.dueDate ? getDaysUntilDue(project.dueDate) : null;
                    
                    return (
                      <TableRow key={project.id}>
                        <TableCell>
                          <div className="font-medium">{project.name}</div>
                          <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                            {project.description || "No description"}
                          </div>
                        </TableCell>
                        <TableCell>{getClientName(project.clientId)}</TableCell>
                        <TableCell>{getStatusBadge(project.status)}</TableCell>
                        <TableCell>
                          {project.dueDate ? (
                            <div className={daysUntilDue && daysUntilDue < 0 ? "text-red-500" : ""}>
                              {formatDate(project.dueDate)}
                              <div className="text-xs text-muted-foreground">
                                {daysUntilDue && daysUntilDue > 0 && `${daysUntilDue} days left`}
                                {daysUntilDue && daysUntilDue < 0 && (
                                  <span className="text-red-500">Overdue</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>${project.budget?.toLocaleString() || "—"}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={progress} className="h-2 w-[60px]" />
                            <span className="text-sm">{progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/freelancer/projects/${project.id}`}>
                              View <ChevronRight className="ml-1 h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10">
                      <CalendarIcon className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                      <h3 className="text-base font-medium">No projects found</h3>
                      <p className="text-muted-foreground">No projects matching your search criteria.</p>
                      <Button className="mt-4" asChild>
                        <Link href="/freelancer/projects/new">
                          <Plus className="h-4 w-4 mr-2" />
                          Start a New Project
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 