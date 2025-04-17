"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Plus,
  Calendar,
  Filter,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  MoreHorizontal
} from "lucide-react";
import Link from 'next/link';
import { mockFreelancer, mockProjects, mockTasks } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Helper type for tasks
interface Task {
  id: string;
  title: string;
  description?: string;
  projectId: string;
  status: 'to-do' | 'in-progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  dueDate?: Date;
  assigneeId?: string;
  createdAt: Date;
  completedAt?: Date;
}

export default function FreelancerTasksPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [sortOption, setSortOption] = useState<string>('dueDate');
  
  const freelancerData = mockFreelancer;
  
  // Filter tasks for this freelancer
  const freelancerTasks = mockTasks.filter(task => 
    task.assigneeId === freelancerData.id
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

  // Get project details by ID
  const getProjectById = (projectId: string) => {
    return mockProjects.find(project => project.id === projectId);
  };

  // Filter tasks by search, status, and priority
  let filteredTasks = freelancerTasks.filter(task => 
    (task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()))) &&
    (statusFilter === 'all' || task.status === statusFilter) &&
    (priorityFilter === 'all' || task.priority === priorityFilter)
  );

  // Sort tasks 
  if (sortOption === 'dueDate') {
    filteredTasks.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.getTime() - b.dueDate.getTime();
    });
  } else if (sortOption === 'priority') {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    filteredTasks.sort((a, b) => {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  } else if (sortOption === 'status') {
    const statusOrder = { 'to-do': 0, 'in-progress': 1, 'completed': 2 };
    filteredTasks.sort((a, b) => {
      return statusOrder[a.status] - statusOrder[b.status];
    });
  }

  // Get priority badge color
  const getPriorityBadge = (priority: string) => {
    let className = '';
    
    switch(priority) {
      case 'high':
        className = 'bg-red-50 text-red-700 border-red-200';
        break;
      case 'medium':
        className = 'bg-yellow-50 text-yellow-700 border-yellow-200';
        break;
      case 'low':
        className = 'bg-green-50 text-green-700 border-green-200';
        break;
      default:
        className = 'bg-gray-50 text-gray-700 border-gray-200';
    }
    
    return (
      <Badge variant="outline" className={cn(className, 'capitalize')}>
        {priority}
      </Badge>
    );
  };
  
  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
        <div className="flex items-center gap-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Task
          </Button>
        </div>
      </div>

      {/* Filters and search */}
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
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="to-do">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
          >
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      {/* Tasks list */}
      <Card>
        <CardContent className="p-4">
          {filteredTasks.length > 0 ? (
            <div className="space-y-4">
              {filteredTasks.map(task => {
                const project = getProjectById(task.projectId);
                const daysUntilDue = task.dueDate ? getDaysUntilDue(task.dueDate) : null;
                
                return (
                  <div 
                    key={task.id} 
                    className={cn(
                      "border rounded-lg p-4 transition-colors",
                      task.status === 'completed' ? "bg-muted/50" : "hover:bg-muted/20"
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <Checkbox 
                            checked={task.status === 'completed'}
                            className={cn(
                              task.status === 'completed' ? "text-green-500" : ""
                            )}
                          />
                        </div>
                        <div>
                          <h3 className={cn(
                            "font-medium text-base",
                            task.status === 'completed' && "line-through text-muted-foreground"
                          )}>
                            {task.title}
                          </h3>
                          
                          {task.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {task.description}
                            </p>
                          )}
                          
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge variant="secondary" className="bg-muted">
                              {project?.name || "Unknown Project"}
                            </Badge>
                            {getPriorityBadge(task.priority)}
                            {task.dueDate && (
                              <Badge variant={daysUntilDue && daysUntilDue < 0 ? "destructive" : "outline"} className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>
                                  {formatDate(task.dueDate)}
                                  {daysUntilDue && daysUntilDue < 0 && " (Overdue)"}
                                </span>
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>
                            {task.status === 'completed' ? 'Mark as Incomplete' : 'Mark as Complete'}
                          </DropdownMenuItem>
                          <DropdownMenuItem>Edit Task</DropdownMenuItem>
                          <DropdownMenuItem>View Project</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600">Delete Task</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10">
              <Circle className="h-10 w-10 text-muted-foreground/60 mx-auto mb-4" />
              <h3 className="text-lg font-medium">No tasks found</h3>
              <p className="text-muted-foreground">No tasks matching your search criteria.</p>
              <Button className="mt-4">
                <Plus className="h-4 w-4 mr-2" />
                Add New Task
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Task statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Task Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Completed</span>
                  <span className="font-medium">
                    {freelancerTasks.filter(t => t.status === 'completed').length}/{freelancerTasks.length}
                  </span>
                </div>
                <Progress 
                  value={(freelancerTasks.filter(t => t.status === 'completed').length / freelancerTasks.length) * 100} 
                  className="h-2" 
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">In Progress</span>
                  <span className="font-medium">
                    {freelancerTasks.filter(t => t.status === 'in-progress').length}/{freelancerTasks.length}
                  </span>
                </div>
                <Progress 
                  value={(freelancerTasks.filter(t => t.status === 'in-progress').length / freelancerTasks.length) * 100} 
                  className="h-2" 
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">To Do</span>
                  <span className="font-medium">
                    {freelancerTasks.filter(t => t.status === 'to-do').length}/{freelancerTasks.length}
                  </span>
                </div>
                <Progress 
                  value={(freelancerTasks.filter(t => t.status === 'to-do').length / freelancerTasks.length) * 100} 
                  className="h-2" 
                />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Priority Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-red-600">High Priority</span>
                  <span className="font-medium">
                    {freelancerTasks.filter(t => t.priority === 'high').length}/{freelancerTasks.length}
                  </span>
                </div>
                <Progress 
                  value={(freelancerTasks.filter(t => t.priority === 'high').length / freelancerTasks.length) * 100} 
                  className="h-2 bg-red-100" 
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-yellow-600">Medium Priority</span>
                  <span className="font-medium">
                    {freelancerTasks.filter(t => t.priority === 'medium').length}/{freelancerTasks.length}
                  </span>
                </div>
                <Progress 
                  value={(freelancerTasks.filter(t => t.priority === 'medium').length / freelancerTasks.length) * 100} 
                  className="h-2 bg-yellow-100" 
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-green-600">Low Priority</span>
                  <span className="font-medium">
                    {freelancerTasks.filter(t => t.priority === 'low').length}/{freelancerTasks.length}
                  </span>
                </div>
                <Progress 
                  value={(freelancerTasks.filter(t => t.priority === 'low').length / freelancerTasks.length) * 100} 
                  className="h-2 bg-green-100" 
                />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                  {freelancerTasks.filter(t => 
                    t.dueDate && getDaysUntilDue(t.dueDate) < 0 && t.status !== 'completed'
                  ).length}
                </Badge>
                <span>Overdue tasks</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                  {freelancerTasks.filter(t => 
                    t.dueDate && getDaysUntilDue(t.dueDate) >= 0 && getDaysUntilDue(t.dueDate) <= 3 && t.status !== 'completed'
                  ).length}
                </Badge>
                <span>Due in next 3 days</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  {freelancerTasks.filter(t => 
                    t.dueDate && getDaysUntilDue(t.dueDate) > 3 && getDaysUntilDue(t.dueDate) <= 7 && t.status !== 'completed'
                  ).length}
                </Badge>
                <span>Due in next week</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  {freelancerTasks.filter(t => t.status === 'completed').length}
                </Badge>
                <span>Completed tasks</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 