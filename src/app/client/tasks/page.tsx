"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Filter,
  ArrowUpDown,
  CheckCircle,
  Clock,
  Calendar,
  AlertCircle,
  MoreHorizontal,
  ClipboardList,
  Inbox,
  Loader2,
  MessageSquare,
  Folder
} from "lucide-react";
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';

export default function ClientTasksPage() {
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('status');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Get tasks for current client
  const tasks = useQuery(
    api.tasks.getTasksForClient,
    user?.id ? { clientId: user.id } : "skip"
  );
  
  const isLoading = tasks === undefined;
  
  // Filter and sort tasks
  const filteredTasks = useMemo(() => {
    if (!tasks || tasks.length === 0) return [];
    
    return tasks
      .filter(task => 
        (statusFilter ? task.status === statusFilter : true) &&
        (
          task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          task.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          task.projectTitle.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
      .sort((a, b) => {
        let comparison = 0;
        
        if (sortBy === 'dueDate') {
          if (!a.dueDate && !b.dueDate) comparison = 0;
          else if (!a.dueDate) comparison = 1;
          else if (!b.dueDate) comparison = -1;
          else comparison = a.dueDate - b.dueDate;
        } else if (sortBy === 'title') {
          comparison = a.title.localeCompare(b.title);
        } else if (sortBy === 'status') {
          const statusOrder = { 'in_progress': 0, 'todo': 1, 'blocked': 2, 'completed': 3 };
          comparison = (statusOrder[a.status as keyof typeof statusOrder] ?? 4) - 
                      (statusOrder[b.status as keyof typeof statusOrder] ?? 4);
        } else if (sortBy === 'project') {
          comparison = a.projectTitle.localeCompare(b.projectTitle);
        } else if (sortBy === 'priority') {
          const priorityOrder = { 'high': 0, 'medium': 1, 'low': 2 };
          comparison = (priorityOrder[a.priority as keyof typeof priorityOrder] ?? 3) - 
                      (priorityOrder[b.priority as keyof typeof priorityOrder] ?? 3);
        }
        
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [tasks, statusFilter, searchTerm, sortBy, sortDirection]);

  // Group tasks by project (same as agency owner)
  const tasksByProject = useMemo(() => {
    const groupedTasks: Record<string, typeof filteredTasks> = {};
    
    filteredTasks.forEach(task => {
      const projectKey = `${task.projectId}-${task.projectTitle}`;
      if (!groupedTasks[projectKey]) {
        groupedTasks[projectKey] = [];
      }
      groupedTasks[projectKey].push(task);
    });
    
    return groupedTasks;
  }, [filteredTasks]);
  
  // Format date
  const formatDate = (timestamp: number | undefined) => {
    if (!timestamp) return 'No due date';
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(timestamp));
  };
  
  // Get days until due
  const getDaysUntilDue = (dueDate: number | undefined) => {
    if (!dueDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };
  
  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Completed</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">In Progress</Badge>;
      case 'todo':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">To Do</Badge>;
      case 'blocked':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">Blocked</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };
  
  // Priority badge component
  const PriorityBadge = ({ priority }: { priority?: string }) => {
    if (!priority) return <span className="text-muted-foreground">Normal</span>;
    
    switch (priority) {
      case 'high':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Medium</Badge>;
      case 'low':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Low</Badge>;
      default:
        return <Badge variant="secondary">{priority}</Badge>;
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
  
  // Get task status icon for mobile
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'blocked':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-600" />;
    }
  };
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Tasks</h1>
          <p className="text-muted-foreground">Track progress on your project tasks</p>
        </div>
      </div>
      
      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search tasks..."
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
                  <>Filter: {statusFilter.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</>
                ) : (
                  <>Filter</>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setStatusFilter(null)}>
                All Tasks
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('in_progress')}>
                In Progress
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('todo')}>
                To Do
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('completed')}>
                Completed
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('blocked')}>
                Blocked
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}
      
      {/* Tasks list - mobile view */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
          {filteredTasks.length > 0 ? (
            filteredTasks.map(task => {
              const daysUntilDue = getDaysUntilDue(task.dueDate);
              const isOverdue = daysUntilDue !== null && daysUntilDue < 0 && task.status !== 'completed';
              
              return (
                <Card key={task._id} className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(task.status)}
                          <StatusBadge status={task.status} />
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      
                      <h3 className="font-medium mb-2">{task.title}</h3>
                      {task.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{task.description}</p>
                      )}
                      
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <ClipboardList className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">{task.projectTitle}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className={cn(
                            "text-muted-foreground",
                            isOverdue && "text-red-500 font-medium"
                          )}>
                            {formatDate(task.dueDate)}
                            {isOverdue && ' (Overdue)'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="border-t p-3 bg-muted/30 flex justify-between items-center">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/client/projects`}>
                          View Project
                        </Link>
                      </Button>
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/client/messages?task=${task._id}`}>
                          <MessageSquare className="h-4 w-4 mr-1" />
                          Discuss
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
                <Inbox className="h-12 w-12 text-muted-foreground/60 mb-4" />
                <h3 className="text-lg font-medium">No tasks found</h3>
                <p className="text-muted-foreground">No tasks matching your search criteria.</p>
              </div>
            </Card>
          )}
        </div>
      )}
      
      {/* Tasks tables by project - desktop view */}
      {!isLoading && (
        <div className="hidden lg:block">
          {Object.keys(tasksByProject).length === 0 ? (
            <div className="text-center py-10">
              <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                <CheckCircle className="h-12 w-12" />
              </div>
              <h3 className="text-lg font-medium">No tasks found</h3>
              <p className="text-gray-500 mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(tasksByProject).map(([projectKey, projectTasks]) => {
                const projectTitle = projectTasks[0]?.projectTitle || 'Unknown Project';
                
                return (
                  <div key={projectKey} className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center">
                        <Folder className="h-5 w-5 text-gray-500 mr-2" />
                        <h2 className="text-base font-medium">{projectTitle}</h2>
                      </div>
                      <Badge variant="outline">
                        {projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'}
                      </Badge>
                    </div>
                    
                    <div className="rounded-md border overflow-hidden">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[30%]">Task</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Status</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Priority</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Due Date</th>
                            <th scope="col" className="relative px-6 py-3 w-[5%]">
                              <span className="sr-only">Actions</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {projectTasks.map(task => {
                            const daysUntilDue = getDaysUntilDue(task.dueDate);
                            const isOverdue = daysUntilDue !== null && daysUntilDue < 0 && task.status !== 'completed';

                            return (
                              <tr key={task._id} className="hover:bg-gray-50">
                                <td className="px-6 py-3">
                                  <div className="text-sm font-medium text-gray-900 truncate" title={task.title}>{task.title}</div>
                                  {task.description && (
                                    <div className="text-sm text-gray-500 line-clamp-1 mt-1" title={task.description}>
                                      {task.description}
                                    </div>
                                  )}
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-center">
                                  <StatusBadge status={task.status} />
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-center">
                                  <PriorityBadge priority={task.priority} />
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap">
                                  <div className={`text-sm ${isOverdue ? 'text-red-600' : 'text-gray-500'}`}>
                                    {formatDate(task.dueDate)}
                                    {isOverdue && (
                                      <div className="flex items-center text-xs mt-1">
                                        <AlertCircle className="h-3 w-3 mr-1" />
                                        <span>Overdue</span>
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8">
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem asChild>
                                        <Link href={`/client/projects`}>
                                          View Project
                                        </Link>
                                      </DropdownMenuItem>
                                      <DropdownMenuItem asChild>
                                        <Link href={`/client/messages?task=${task._id}`}>
                                          <MessageSquare className="h-4 w-4 mr-2" />
                                          Discuss Task
                                        </Link>
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}