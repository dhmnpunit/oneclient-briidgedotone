"use client";

import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { 
  CheckCircle,
  Clock,
  Calendar,
  AlertCircle,
  MoreHorizontal,
  ClipboardList,
  Inbox,
  Loader2,
  MessageSquare,
  Folder,
  X,
  User,
  FileText,
  Info
} from "lucide-react";
import { 
  ClipboardDocumentListIcon,
  ClockIcon,
  CalendarDaysIcon,
  CheckCircleIcon
} from "@heroicons/react/24/outline";
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ClientTasksPage() {
  const { user } = useUser();
  
  // Get tasks for current client
  const tasks = useQuery(
    api.tasks.getTasksForClient,
    user?.id ? { clientId: user.id } : "skip"
  );
  
  const isLoading = tasks === undefined;
  
  // Task detail panel state
  const [taskDetailPanelOpen, setTaskDetailPanelOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  
  // Comment state
  const [newComment, setNewComment] = useState("");
  const commentsContainerRef = useRef<HTMLDivElement>(null);
  
  // Query comments for selected task
  const selectedTaskComments = useQuery(
    api.taskComments.getCommentsByTask,
    selectedTask?._id ? { taskId: selectedTask._id } : "skip"
  );
  
  // Comment mutation
  const createCommentMutation = useMutation(api.taskComments.createComment);

  // Auto-scroll to bottom when comments change
  useEffect(() => {
    if (commentsContainerRef.current && selectedTaskComments) {
      commentsContainerRef.current.scrollTop = commentsContainerRef.current.scrollHeight;
    }
  }, [selectedTaskComments]);
  
  // Use all tasks (no filtering/searching for client)
  const allTasks = tasks || [];
  
  // Handler to open task detail panel
  const handleOpenTaskDetail = (task: any) => {
    setSelectedTask(task);
    setTaskDetailPanelOpen(true);
    setNewComment(""); // Reset comment field when opening new task
  };

  // Add comment handler
  const handleAddComment = async () => {
    if (!selectedTask || !newComment.trim() || !user?.id) return;
    
    try {
      await createCommentMutation({
        taskId: selectedTask._id,
        userId: user.id,
        content: newComment.trim(),
      });
      setNewComment("");
      // No need to update local state - Convex will update in real-time
    } catch (error) {
      console.error("Failed to create comment:", error);
      alert("Failed to add comment. Please try again.");
    }
  };

  // Get team member name from task data or fallback
  const getTeamMemberName = (task: any, userId?: string) => {
    // If we have assignee name in the task data (from enriched query), use it
    if (task?.assigneeName) {
      return task.assigneeName;
    }
    // Fallback for unassigned tasks
    if (!userId && !task?.assignedTo) return 'Unassigned';
    // Generic fallback
    return 'Team Member';
  };

  // Group tasks by project
  const tasksByProject = useMemo(() => {
    const groupedTasks: Record<string, typeof allTasks> = {};
    
    allTasks.forEach(task => {
      const projectKey = `${task.projectId}-${task.projectTitle}`;
      if (!groupedTasks[projectKey]) {
        groupedTasks[projectKey] = [];
      }
      groupedTasks[projectKey].push(task);
    });
    
    return groupedTasks;
  }, [allTasks]);

  // Calculate stats for the client
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const oneWeekFromNow = useMemo(() => { const d = new Date(today); d.setDate(d.getDate() + 7); return d; }, [today]);

  const stats = useMemo(() => {
    const allOpen = allTasks.filter(t => t.status !== 'completed');
    const allOverdue = allTasks.filter(t => {
      if (!t.dueDate || t.status === 'completed') return false;
      const dueDate = new Date(t.dueDate); 
      dueDate.setHours(0, 0, 0, 0);
      return dueDate < today;
    });
    const allDueThisWeek = allTasks.filter(t => {
      if (!t.dueDate || t.status === 'completed') return false;
      const dueDate = new Date(t.dueDate); 
      dueDate.setHours(0, 0, 0, 0);
      return dueDate >= today && dueDate < oneWeekFromNow;
    });
    const allCompleted = allTasks.filter(t => t.status === 'completed');

    return {
      total: allTasks.length,
      open: allOpen.length,
      overdue: allOverdue.length,
      dueThisWeek: allDueThisWeek.length,
      completed: allCompleted.length
    };
  }, [allTasks, today, oneWeekFromNow]);
  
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
      
      {/* Task Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Total Tasks <ClipboardDocumentListIcon className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Active Tasks <ClockIcon className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{stats.open}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Due This Week <CalendarDaysIcon className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{stats.dueThisWeek}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Completed <CheckCircleIcon className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{stats.completed}</div>
        </div>
      </div>
      
      {stats.overdue > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <div>
              <div className="text-sm font-medium text-red-800">
                {stats.overdue} {stats.overdue === 1 ? 'task is' : 'tasks are'} overdue
              </div>
              <div className="text-xs text-red-600">
                Please check with your team about upcoming deadlines
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}
      
      {/* Tasks list - mobile view */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
          {allTasks.length > 0 ? (
            allTasks.map(task => {
              const daysUntilDue = getDaysUntilDue(task.dueDate);
              const isOverdue = daysUntilDue !== null && daysUntilDue < 0 && task.status !== 'completed';
              
              return (
                <div key={task._id} className="bg-white border rounded-lg overflow-hidden">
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
                </div>
              );
            })
          ) : (
            <div className="col-span-2 p-8 text-center bg-white border rounded-lg">
              <div className="flex flex-col items-center">
                <Inbox className="h-12 w-12 text-muted-foreground/60 mb-4" />
                <h3 className="text-lg font-medium">No tasks found</h3>
                <p className="text-muted-foreground">You don't have any tasks assigned yet.</p>
              </div>
            </div>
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
                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">Status</th>
                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">Priority</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[18%]">Assigned To</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[18%]">Due Date</th>
                            <th scope="col" className="relative px-6 py-3 w-[10%]">
                              <span className="sr-only">Actions</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {projectTasks.map(task => {
                            const daysUntilDue = getDaysUntilDue(task.dueDate);
                            const isOverdue = daysUntilDue !== null && daysUntilDue < 0 && task.status !== 'completed';

                            return (
                              <tr key={task._id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleOpenTaskDetail(task)}>
                                <td className="px-6 py-3 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900 truncate" title={task.title}>
                                    {task.title}
                                  </div>
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-center">
                                  <StatusBadge status={task.status} />
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-center">
                                  <PriorityBadge priority={task.priority} />
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap">
                                  <div className="flex items-center space-x-2">
                                    <Avatar className="h-6 w-6">
                                      <AvatarImage src={`https://api.dicebear.com/8.x/micah/svg?seed=${encodeURIComponent(getTeamMemberName(task))}`} alt={getTeamMemberName(task)} />
                                      <AvatarFallback className="text-xs">{getTeamMemberName(task).charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <span className="text-sm text-gray-600 truncate" title={getTeamMemberName(task)}>{getTeamMemberName(task)}</span>
                                  </div>
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap">
                                  <div className="flex items-center">
                                    <CalendarDaysIcon className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                                    <div className={`text-sm ${isOverdue ? 'text-red-600' : 'text-gray-500'}`}>
                                      {formatDate(task.dueDate)}
                                      {isOverdue && (
                                        <div className="flex items-center text-xs mt-1">
                                          <AlertCircle className="h-3 w-3 mr-1" />
                                          <span>Overdue</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                      <DropdownMenuItem onClick={() => handleOpenTaskDetail(task)}>
                                        View Details
                                      </DropdownMenuItem>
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

      {/* Task Detail Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[450px] h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
          taskDetailPanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedTask && (
          <>
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedTask.title}
                  </h3>
                  <StatusBadge status={selectedTask.status} />
                  <PriorityBadge priority={selectedTask.priority} />
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setTaskDetailPanelOpen(false)}>
                  <X className="h-5 w-5 text-gray-500" />
                </Button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Task Overview */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Task Overview</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Folder className="h-4 w-4 text-gray-500 mr-2" />
                      <span className="text-sm text-gray-600">Project</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{selectedTask.projectTitle}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <User className="h-4 w-4 text-gray-500 mr-2" />
                      <span className="text-sm text-gray-600">Assigned To</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={`https://api.dicebear.com/8.x/micah/svg?seed=${encodeURIComponent(getTeamMemberName(selectedTask))}`} alt={getTeamMemberName(selectedTask)} />
                        <AvatarFallback className="text-xs">{getTeamMemberName(selectedTask).charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium text-gray-900">{getTeamMemberName(selectedTask)}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-500 mr-2" />
                      <span className="text-sm text-gray-600">Due Date</span>
                    </div>
                    <span className={`text-sm font-medium ${getDaysUntilDue(selectedTask.dueDate) !== null && getDaysUntilDue(selectedTask.dueDate)! < 0 && selectedTask.status !== 'completed' ? 'text-red-600' : 'text-gray-900'}`}>
                      {formatDate(selectedTask.dueDate)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Description</h5>
                <div className="py-3 px-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {selectedTask.description || "No description provided."}
                  </p>
                </div>
              </div>

              {/* Task Information */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Task Information</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-500 mr-2" />
                      <span className="text-sm text-gray-600">Created Date</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{formatDate(selectedTask.createdAt)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 text-gray-500 mr-2" />
                      <span className="text-sm text-gray-600">Last Updated</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{formatDate(selectedTask.updatedAt)}</span>
                  </div>
                </div>
              </div>

              {/* Comments Section */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Comments ({(selectedTaskComments || []).length})</h5>
                
                {/* Comments Container with max height and scrolling */}
                <div ref={commentsContainerRef} className="max-h-64 overflow-y-auto space-y-3 border border-gray-200 rounded-lg p-3 bg-gray-50">
                  {selectedTaskComments && selectedTaskComments.length > 0 ? (
                    <div className="space-y-3">
                      {selectedTaskComments.map(comment => (
                        <div key={comment._id} className="flex items-start justify-between py-2 px-3 bg-white rounded-lg border border-gray-100">
                          <div className="flex items-start space-x-3 flex-1">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={`https://api.dicebear.com/8.x/micah/svg?seed=${encodeURIComponent(comment.userName || 'User')}`} alt={comment.userName || 'User'} />
                              <AvatarFallback className="text-xs">{(comment.userName || 'U').charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="text-sm font-medium text-gray-900">{comment.userName || 'Unknown User'}</span>
                                <span className="text-xs text-gray-500">{formatDate(comment.createdAt)}</span>
                              </div>
                              <p className="text-sm text-gray-600">{comment.content}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 text-center">
                      <p className="text-sm text-gray-500">No comments yet</p>
                    </div>
                  )}
                </div>

                {/* Add Comment */}
                <div className="mt-4">
                  <div className="space-y-3">
                    <Textarea
                      placeholder="Add a comment..."
                      className="w-full text-sm"
                      rows={3}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                    />
                    <div className="flex justify-end">
                      <Button size="sm" onClick={handleAddComment} disabled={!newComment.trim()}>
                        Add Comment
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <div className="space-y-3">
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/client/projects`}>
                    <Folder className="h-4 w-4 mr-2" />
                    View Project
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/client/messages?task=${selectedTask._id}`}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Discuss Task
                  </Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Overlay */}
      {taskDetailPanelOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40" 
          onClick={() => setTaskDetailPanelOpen(false)}
        />
      )}
    </div>
  );
}