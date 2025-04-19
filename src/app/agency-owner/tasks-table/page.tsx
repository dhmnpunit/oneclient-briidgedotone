"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Download, 
  Clock,
  CheckCircle,
  AlertCircle,
  MoreHorizontal
} from "lucide-react";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";

// Define types
interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  status: 'todo' | 'in-progress' | 'review' | 'completed';
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  assignedToId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  estimatedHours?: number;
  actualHours?: number;
  progress: number;
}

interface Project {
  id: string;
  name: string;
  client: string;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
}

// Mock data
const projects: Project[] = [
  { id: "1", name: "Website Redesign", client: "Acme Corp" },
  { id: "2", name: "Mobile App Development", client: "TechStart" },
  { id: "3", name: "Brand Identity Package", client: "GreenLife" },
  { id: "4", name: "Marketing Campaign", client: "InnovateTech" },
  { id: "5", name: "E-commerce Platform", client: "FashionForward" }
];

const teamMembers: TeamMember[] = [
  { id: "1", name: "Ali Demir", email: "ali.demir@example.com", role: "designer", avatar: "/avatars/ali-demir.jpg" },
  { id: "2", name: "Zeynep Ozturk", email: "zeynep.ozturk@example.com", role: "developer", avatar: "/avatars/zeynep-ozturk.jpg" },
  { id: "3", name: "Ahmet Yilmaz", email: "ahmet.yilmaz@example.com", role: "manager", avatar: "/avatars/ahmet-yilmaz.jpg" },
  { id: "4", name: "Sercan Yayla", email: "sercan.yayla@example.com", role: "developer", avatar: "/avatars/sercan-yayla.jpg" }
];

// Mock tasks data
const tasks: Task[] = [
  {
    id: "task-1",
    title: "Wireframe Homepage",
    description: "Create wireframes for the homepage based on client feedback",
    projectId: "1",
    status: "completed",
    priority: "high",
    dueDate: "2023-08-25",
    assignedToId: "1",
    createdBy: "3",
    createdAt: "2023-08-15",
    updatedAt: "2023-08-23",
    completedAt: "2023-08-23",
    estimatedHours: 8,
    actualHours: 10,
    progress: 100
  },
  {
    id: "task-2",
    title: "Develop Navigation Component",
    description: "Implement the responsive navigation component",
    projectId: "1",
    status: "in-progress",
    priority: "medium",
    dueDate: "2023-09-05",
    assignedToId: "2",
    createdBy: "3",
    createdAt: "2023-08-20",
    updatedAt: "2023-08-30",
    estimatedHours: 12,
    actualHours: 6,
    progress: 50
  },
  {
    id: "task-3",
    title: "Design App Icons",
    description: "Create icon set for the mobile application",
    projectId: "2",
    status: "review",
    priority: "medium",
    dueDate: "2023-09-10",
    assignedToId: "1",
    createdBy: "3",
    createdAt: "2023-08-25",
    updatedAt: "2023-09-05",
    estimatedHours: 16,
    actualHours: 14,
    progress: 85
  },
  {
    id: "task-4",
    title: "Implement Authentication Flow",
    description: "Develop user authentication and authorization flows",
    projectId: "2",
    status: "in-progress",
    priority: "high",
    dueDate: "2023-09-15",
    assignedToId: "4",
    createdBy: "3",
    createdAt: "2023-08-30",
    updatedAt: "2023-09-05",
    estimatedHours: 24,
    actualHours: 18,
    progress: 75
  },
  {
    id: "task-5",
    title: "Logo Design Variations",
    description: "Create 3-5 logo variations based on approved concept",
    projectId: "3",
    status: "todo",
    priority: "high",
    dueDate: "2023-09-20",
    assignedToId: "1",
    createdBy: "3",
    createdAt: "2023-09-01",
    updatedAt: "2023-09-01",
    estimatedHours: 10,
    actualHours: 0,
    progress: 0
  },
  {
    id: "task-6",
    title: "Social Media Content Calendar",
    description: "Develop content calendar for Q4 campaign",
    projectId: "4",
    status: "todo",
    priority: "medium",
    dueDate: "2023-09-25",
    assignedToId: "3",
    createdBy: "3",
    createdAt: "2023-09-05",
    updatedAt: "2023-09-05",
    estimatedHours: 12,
    actualHours: 0,
    progress: 0
  },
  {
    id: "task-7",
    title: "Product Catalog Integration",
    description: "Integrate product catalog with e-commerce platform",
    projectId: "5",
    status: "in-progress",
    priority: "high",
    dueDate: "2023-09-30",
    assignedToId: "4",
    createdBy: "3",
    createdAt: "2023-09-10",
    updatedAt: "2023-09-15",
    estimatedHours: 30,
    actualHours: 12,
    progress: 40
  }
];

// Helper functions
function getStatusBadge(status: Task['status']) {
  switch (status) {
    case 'todo':
      return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">To Do</Badge>;
    case 'in-progress':
      return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">In Progress</Badge>;
    case 'review':
      return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">In Review</Badge>;
    case 'completed':
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Completed</Badge>;
    default:
      return <Badge>Unknown</Badge>;
  }
}

function getPriorityBadge(priority: Task['priority']) {
  switch (priority) {
    case 'low':
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Low</Badge>;
    case 'medium':
      return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Medium</Badge>;
    case 'high':
      return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">High</Badge>;
    default:
      return <Badge>Unknown</Badge>;
  }
}

// Main component
export default function TasksTablePage() {
  const [projectFilter, setProjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'all' | 'my-tasks' | 'overdue'>('all');

  // Get team member by ID
  const getTeamMember = (id: string) => {
    return teamMembers.find(member => member.id === id) || { name: 'Unknown', avatar: '' };
  };

  // Get project by ID
  const getProject = (id: string) => {
    return projects.find(project => project.id === id) || { name: 'Unknown Project', client: 'Unknown' };
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Calculate days remaining or overdue
  const getDaysRemaining = (dueDateString: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(dueDateString);
    dueDate.setHours(0, 0, 0, 0);
    
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return `${Math.abs(diffDays)} days overdue`;
    } else if (diffDays === 0) {
      return 'Due today';
    } else if (diffDays === 1) {
      return 'Due tomorrow';
    } else {
      return `${diffDays} days left`;
    }
  };

  // Determine if a task is overdue
  const isOverdue = (task: Task) => {
    if (task.status === 'completed') return false;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(task.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    return dueDate < today;
  };

  // Filter tasks based on filters
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      // Filter by active tab
      if (activeTab === 'my-tasks' && task.assignedToId !== '3') { // Assuming agency owner is id 3
        return false;
      }
      if (activeTab === 'overdue' && !isOverdue(task)) {
        return false;
      }
      
      // Filter by project
      const matchesProject = projectFilter === 'all' || task.projectId === projectFilter;
      
      // Filter by status
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      
      return matchesProject && matchesStatus;
    });
  }, [projectFilter, statusFilter, activeTab]);

  // Group tasks by project
  const tasksByProject = useMemo(() => {
    const groupedTasks: Record<string, Task[]> = {};
    
    filteredTasks.forEach(task => {
      if (!groupedTasks[task.projectId]) {
        groupedTasks[task.projectId] = [];
      }
      groupedTasks[task.projectId].push(task);
    });
    
    return groupedTasks;
  }, [filteredTasks]);

  return (
    <div className="p-6 space-y-6">
      {/* Header with compact filter controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Tasks</h1>
          <p className="text-muted-foreground">Manage and track all tasks across your projects</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map(project => (
                <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {projects.map(project => (
                <DropdownMenuItem key={project.id}>
                  Add task to {project.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex justify-between items-center">
        <Tabs defaultValue="all" value={activeTab} onValueChange={(value) => setActiveTab(value as 'all' | 'my-tasks' | 'overdue')}>
          <TabsList>
            <TabsTrigger value="all">All Tasks</TabsTrigger>
            <TabsTrigger value="my-tasks">My Tasks</TabsTrigger>
            <TabsTrigger value="overdue">Overdue</TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="review">In Review</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Task Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border p-4 flex items-center justify-between">
          <div>
            <div className="text-sm text-muted-foreground">Total Tasks</div>
            <div className="text-2xl font-bold">{filteredTasks.length}</div>
          </div>
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <CheckCircle className="h-6 w-6 text-primary" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-4 flex items-center justify-between">
          <div>
            <div className="text-sm text-muted-foreground">In Progress</div>
            <div className="text-2xl font-bold">
              {filteredTasks.filter(t => t.status === 'in-progress').length}
            </div>
          </div>
          <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
            <Clock className="h-6 w-6 text-blue-800" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-4 flex items-center justify-between">
          <div>
            <div className="text-sm text-muted-foreground">Overdue</div>
            <div className="text-2xl font-bold">
              {filteredTasks.filter(t => isOverdue(t)).length}
            </div>
          </div>
          <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
            <AlertCircle className="h-6 w-6 text-red-800" />
          </div>
        </div>
      </div>

      {/* Tasks tables by project */}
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
          {Object.entries(tasksByProject).map(([projectId, projectTasks]) => (
            <div key={projectId} className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">{getProject(projectId).name}</h2>
                <Badge variant="outline">
                  {projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'}
                </Badge>
              </div>
              
              <div className="rounded-md border overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assignee</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                      <th scope="col" className="relative px-6 py-3">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {projectTasks.map(task => {
                      const assignee = getTeamMember(task.assignedToId);
                      const isTaskOverdue = isOverdue(task);
                      
                      return (
                        <tr key={task.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <div className="text-sm font-medium text-gray-900">{task.title}</div>
                              <div className="text-sm text-gray-500 truncate max-w-md">{task.description}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(task.status)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getPriorityBadge(task.priority)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <Avatar className="h-8 w-8 mr-2">
                                <AvatarImage src={assignee.avatar} alt={assignee.name} />
                                <AvatarFallback>{assignee.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm text-gray-900">{assignee.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{formatDate(task.dueDate)}</div>
                            <div className={`text-xs ${isTaskOverdue ? 'text-red-600' : 'text-gray-500'}`}>
                              {getDaysRemaining(task.dueDate)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="w-full">
                              <Progress value={task.progress} className="h-2" />
                              <div className="text-xs text-gray-500 mt-1">{task.progress}%</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>View Details</DropdownMenuItem>
                                <DropdownMenuItem>Edit Task</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>Change Status</DropdownMenuItem>
                                <DropdownMenuItem>Reassign</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-red-600">Delete Task</DropdownMenuItem>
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
          ))}
        </div>
      )}
      
      {/* Link to Kanban view */}
      <div className="flex justify-center pt-4">
        <Link href="/agency-owner/tasks">
          <Button variant="outline">
            Switch to Kanban View
          </Button>
        </Link>
      </div>
    </div>
  )
} 