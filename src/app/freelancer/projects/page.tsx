"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Download, 
  Filter, 
  Plus,
  MoreHorizontal as MoreHorizontalIcon,
  X,
  Calendar,
  CheckCircle,
  Clock,
  Info,
  ListTodo,
  Building,
  FileText,
  Briefcase,
  Trash2,
  Eye,
  Edit
} from "lucide-react";
import { PencilSquareIcon, ShareIcon, EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BoringAvatar from "boring-avatars";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { AddProjectForm } from '@/components/projects/AddProjectForm';

// Define types
interface Project {
  id: string;
  title: string;
  client: string;
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold' | 'cancelled';
  dueDate: string;
  progress: number;
  description: string;
  startDate: string;
  tasks: Task[];
}

interface Task {
  id: string;
  title: string;
  completed: boolean;
}

// Mock data removed - now using real Convex data

// Status Badge Component
interface StatusBadgeProps {
  status: string;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const getStatusStyles = () => {
    switch (status) {
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "on_hold":
        return "bg-amber-100 text-amber-800";
      case "planned":
        return "bg-purple-100 text-purple-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getDisplayText = () => {
    switch (status) {
      case "in_progress":
        return "In Progress";
      case "completed":
        return "Completed";
      case "on_hold":
        return "On Hold";
      case "planned":
        return "Planned";
      case "cancelled":
        return "Cancelled";
      default:
        return status;
    }
  };

  return (
    <Badge className={`${getStatusStyles()} font-medium`}>
      {getDisplayText()}
    </Badge>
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

// Generate a consistent avatar URL for clients
const getClientAvatar = (clientName: string) => {
  const seed = clientName.replace(/\s+/g, '-').toLowerCase();
  return `https://api.dicebear.com/7.x/lorelei/svg?seed=${seed}`;
};

// Renamed function to FreelancerProjectsPage
export default function FreelancerProjectsPage() { 
  const { user } = useUser();
  
  // Get real projects from Convex
  const projects = useQuery(
    api.projects.getProjectsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];

  // Get clients for project creation dropdown
  const clients = useQuery(
    api.projects.getClientsForOwner,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];

  // Convex mutations for creating, updating and deleting projects
  const createProject = useMutation(api.projects.createProject);
  const updateProjectMutation = useMutation(api.projects.updateProject);
  const deleteProjectMutation = useMutation(api.projects.deleteProject);
  
  // Task mutations
  const createTask = useMutation(api.tasks.createTask);
  const updateTaskStatus = useMutation(api.tasks.updateTaskStatus);
  
  const [statusFilter, setStatusFilter] = useState("all");
  const [slidePanelOpen, setSlidePanelOpen] = useState(false);
  const [projectDetailPanelOpen, setProjectDetailPanelOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editProject, setEditProject] = useState({
    title: "",
    description: "",
    status: "planned" as const,
    dueDate: "",
  });
  const [newProject, setNewProject] = useState({
    title: "",
    clientId: "",
    status: "planned" as const,
    priority: "medium" as const,
    dueDate: "",
    budget: "",
    description: "",
    startDate: new Date().toISOString().split('T')[0]
  });

  // Get tasks for the selected project
  const projectTasks = useQuery(
    api.tasks.getTasksByProject,
    selectedProject ? { projectId: selectedProject._id } : "skip"
  ) || [];
  
  // Filter projects based on status
  const filteredProjects = statusFilter === "all" 
    ? projects 
    : projects.filter(project => project.status === statusFilter);
  
  const handleOpenProjectDetail = (project: Project) => {
    setSelectedProject(project);
    setProjectDetailPanelOpen(true);
  };

  const handleAddNewProject = () => {
    setSlidePanelOpen(true);
  };

  const handleClosePanel = () => {
    setSlidePanelOpen(false);
    setShowOptionalFields(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewProject(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleStatusChange = (status: 'planned' | 'in_progress' | 'completed' | 'on_hold' | 'cancelled') => {
    setNewProject(prev => ({ ...prev, status }));
  };

  const handleClientChange = (clientId: string) => {
    setNewProject(prev => ({ ...prev, client: clientId }));
  };

  const handlePriorityChange = (priority: string) => {
    setNewProject(prev => ({ ...prev, priority }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isCreating) return; // Prevent multiple submissions

    if (!user?.id) {
      console.error("User not authenticated");
      return;
    }

    if (!newProject.title.trim()) {
      console.error("Project title is required");
      return;
    }

    if (!newProject.clientId) {
      console.error("Please select a client");
      return;
    }

    setIsCreating(true);
    try {
      await createProject({
        title: newProject.title.trim(),
        description: newProject.description || undefined,
        clientId: newProject.clientId,
        ownerId: user.id,
        status: newProject.status,
        dueDate: newProject.dueDate ? new Date(newProject.dueDate).getTime() : undefined,
      });

      // Reset form and close panel on success
      setNewProject({
        title: "",
        clientId: "",
        status: "planned",
        priority: "medium",
        dueDate: "",
        budget: "",
        description: "",
        startDate: new Date().toISOString().split('T')[0]
      });
      setSlidePanelOpen(false);
      setShowOptionalFields(false);
      
    } catch (error) {
      console.error("Failed to create project:", error);
      // TODO: Show user-friendly error message
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProject?._id) return;
    
    try {
      await deleteProjectMutation({ projectId: selectedProject._id });
      setProjectDetailPanelOpen(false);
      setSelectedProject(null);
    } catch (error) {
      console.error("Failed to delete project:", error);
      alert("Failed to delete project");
    }
  };

  const handleEditProject = (project: any) => {
    setEditProject({
      title: project.title,
      description: project.description || "",
      status: project.status,
      dueDate: project.dueDate ? new Date(project.dueDate).toISOString().split('T')[0] : "",
    });
    setIsEditMode(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedProject?._id) return;
    
    try {
      await updateProjectMutation({
        projectId: selectedProject._id,
        title: editProject.title,
        description: editProject.description,
        status: editProject.status,
        dueDate: editProject.dueDate ? new Date(editProject.dueDate).getTime() : undefined,
      });
      setIsEditMode(false);
    } catch (error) {
      console.error("Failed to update project:", error);
      alert("Failed to update project");
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
  };

  const handleTaskStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await updateTaskStatus({
        taskId,
        status: newStatus as "todo" | "in_progress" | "completed" | "blocked",
      });
    } catch (error) {
      console.error("Failed to update task status:", error);
      alert("Failed to update task status");
    }
  };

  const handleCreateTask = async () => {
    if (!selectedProject || !user?.id) return;
    
    const taskTitle = prompt("Enter task title:");
    if (!taskTitle || taskTitle.trim() === "") return;
    
    try {
      await createTask({
        title: taskTitle.trim(),
        projectId: selectedProject._id,
        createdBy: user.id,
      });
    } catch (error) {
      console.error("Failed to create task:", error);
      alert("Failed to create task");
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeDropdown && !(event.target as Element).closest('.relative')) {
        setActiveDropdown(null);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeDropdown]);
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          {/* Adjusted subtitle for freelancer */}
          <p className="text-muted-foreground">Manage and track all your projects</p> 
        </div>
        <div className="flex gap-2 items-center">
          <Select
            value={statusFilter}
            onValueChange={setStatusFilter}
          >
            <SelectTrigger className="w-[180px]">
              <div className="flex items-center">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="planned">Planned</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleAddNewProject}>
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        </div>
      </div>

      {/* Project statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Total Projects</p>
          <p className="text-2xl font-semibold text-[#444]">{projects.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">In Progress</p>
          <p className="text-2xl font-semibold text-[#444]">
            {projects.filter(p => p.status === 'in_progress').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Completed</p>
          <p className="text-2xl font-semibold text-[#444]">
            {projects.filter(p => p.status === 'completed').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Avg. Completion</p>
          <p className="text-2xl font-semibold text-[#444]">
            {projects.length > 0 ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length) : 0}%
          </p>
        </div>
      </div>

      <div className="bg-white overflow-visible border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Project Name
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Client
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Deadline
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Progress
              </th>
              <th scope="col" className="relative px-6 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
          {filteredProjects.map((project) => (
              <tr 
              key={project._id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => handleOpenProjectDetail(project)}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{project.title}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full overflow-hidden mr-3">
                      <BoringAvatar 
                        name={project.clientName || project.clientId || 'Unknown Client'}
                        variant="beam"
                        colors={["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"]}
                        size={32}
                      />
                    </div>
                    <div className="text-sm text-gray-900">
                      {project.clientName || project.clientId || 'Unknown Client'}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <StatusBadge status={project.status} />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {project.dueDate ? new Date(project.dueDate).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                  }) : 'No due date'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <ProgressBar percentage={project.progress} />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="relative">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDropdown(activeDropdown === project._id ? null : project._id);
                      }}
                      className="text-gray-400 hover:text-gray-500"
                    >
                      <MoreHorizontalIcon className="h-5 w-5" aria-hidden="true" />
                    </button>
                    
                    {activeDropdown === project._id && (
                      <div 
                        className="absolute right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-10 w-48"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left flex items-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenProjectDetail(project);
                            setActiveDropdown(null);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-2 text-gray-500" />
                          <span>View Details</span>
                        </button>
                        
                        <button
                          className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left flex items-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProject(project);
                            handleEditProject(project);
                            setProjectDetailPanelOpen(true);
                            setActiveDropdown(null);
                          }}
                        >
                          <Edit className="h-4 w-4 mr-2 text-gray-500" />
                          <span>Edit Project</span>
                        </button>
                        
                        <div className="border-t border-gray-100 my-1"></div>
                        
                        <button
                          className="px-4 py-2 text-sm text-red-600 hover:bg-gray-50 w-full text-left flex items-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProject(project);
                            setShowDeleteConfirm(true);
                            setActiveDropdown(null);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2 text-red-500" />
                          <span>Delete Project</span>
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Project Form Component */}
      <AddProjectForm
        isOpen={slidePanelOpen}
        onClose={handleClosePanel}
        newProject={newProject}
        onInputChange={handleInputChange}
        onClientChange={handleClientChange}
        onStatusChange={handleStatusChange}
        onPriorityChange={handlePriorityChange}
        onSubmit={handleSubmit}
        clients={clients}
        isSubmitting={isCreating}
        showBudgetField={false}
      />

      {/* Project Details Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[550px] h-full bg-gray-50 shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
          projectDetailPanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedProject && (
          <div className="h-full flex flex-col">
            {/* Fixed Header */}
            <div className="px-6 py-6 border-b border-gray-200 bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-100">
              {/* Close overlay when clicking outside on mobile */}
              <button 
                onClick={() => setProjectDetailPanelOpen(false)} 
                className="absolute top-4 left-4 md:hidden text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
              
              <div className="flex flex-col gap-4">
                      <div className="flex justify-between items-start">
                  <h3 className="text-xl font-bold text-gray-900">{selectedProject.title}</h3>
                  <div className="flex items-center space-x-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                      onClick={() => handleEditProject(selectedProject)}
                    >
                      <PencilSquareIcon className="h-5 w-5" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
                
                <div className="flex items-center mt-1 mb-2">
                        <div className="flex items-center">
                    <Avatar className="h-9 w-9 mr-2 border border-gray-200 bg-white">
                      <AvatarImage src={getClientAvatar(selectedProject.clientName || selectedProject.clientId)} alt={selectedProject.clientName || selectedProject.clientId} />
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        <Building className="h-4 w-4" />
                              </AvatarFallback>
                            </Avatar>
                    <span className="text-sm font-medium text-gray-700">{selectedProject.clientName || selectedProject.clientId || 'Unknown Client'}</span>
                  </div>
                      </div>
                      
                <div className="flex justify-between items-center">
                  <StatusBadge status={selectedProject.status} />
                  <span className="text-sm text-gray-500">
                    {selectedProject.progress}% Complete
                  </span>
                </div>
                
                <div className="w-full mt-1">
                  <Progress value={selectedProject.progress} className="h-2" />
                </div>
              </div>
                        </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 pb-24">
              {/* Tabs for project information */}
              <Tabs defaultValue="details" variant="folder" className="w-full">
                <TabsList className="w-full mb-4">
                  <TabsTrigger value="details" className="flex items-center flex-1">
                    <Info className="h-4 w-4 mr-2" />
                    Details
                  </TabsTrigger>
                  <TabsTrigger value="tasks" className="flex items-center flex-1">
                    <ListTodo className="h-4 w-4 mr-2" />
                    Tasks
                  </TabsTrigger>
                  <TabsTrigger value="documents" className="flex items-center flex-1 hidden">
                    <FileText className="h-4 w-4 mr-2" />
                    Documents
                  </TabsTrigger>
                </TabsList>
                
                {/* Details tab content */}
                <TabsContent value="details" className="space-y-4">
                  {isEditMode ? (
                    /* Edit Mode Form - Clean Modern Design */
                    <div className="space-y-6">
                      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                        {/* Clean Header */}
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                          <h4 className="text-base font-semibold text-gray-900">Edit Project</h4>
                          <p className="text-xs text-gray-500 mt-1">Update project information and settings</p>
                        </div>
                        
                        {/* Form Content */}
                        <div className="p-6">
                          <div className="space-y-6">
                            {/* Project Title */}
                            <div>
                              <label htmlFor="edit-title" className="block text-xs font-medium text-gray-600 mb-2">
                                PROJECT TITLE
                              </label>
                              <Input
                                id="edit-title"
                                value={editProject.title}
                                onChange={(e) => setEditProject(prev => ({ ...prev, title: e.target.value }))}
                                placeholder="Enter project name"
                                className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            
                            {/* Status & Due Date Grid */}
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-2">
                                  STATUS
                                </label>
                                <Select 
                                  value={editProject.status} 
                                  onValueChange={(value: any) => setEditProject(prev => ({ ...prev, status: value }))}
                                >
                                  <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="planned">
                                      <div className="flex items-center">
                                        <div className="w-2 h-2 rounded-full bg-gray-400 mr-2" />
                                        Planned
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="in_progress">
                                      <div className="flex items-center">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
                                        In Progress
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="on_hold">
                                      <div className="flex items-center">
                                        <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2" />
                                        On Hold
                                      </div>
                                    </SelectItem>
                                    <SelectItem value="completed">
                                      <div className="flex items-center">
                                        <div className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                                        Completed
                                      </div>
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-2">
                                  DUE DATE
                                </label>
                                <Input
                                  type="date"
                                  value={editProject.dueDate}
                                  onChange={(e) => setEditProject(prev => ({ ...prev, dueDate: e.target.value }))}
                                  className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                />
                              </div>
                            </div>
                            
                            {/* Description */}
                            <div>
                              <label htmlFor="edit-description" className="block text-xs font-medium text-gray-600 mb-2">
                                DESCRIPTION (OPTIONAL)
                              </label>
                              <textarea
                                id="edit-description"
                                value={editProject.description}
                                onChange={(e) => setEditProject(prev => ({ ...prev, description: e.target.value }))}
                                placeholder="Describe the project scope, deliverables, and objectives..."
                                rows={4}
                                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none text-sm placeholder:text-gray-400"
                              />
                            </div>
                          </div>
                        </div>
                        
                        {/* Clean Footer */}
                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
                          <Button 
                            variant="outline" 
                            onClick={handleCancelEdit}
                            className="text-gray-600"
                          >
                            Cancel
                          </Button>
                          <Button 
                            onClick={handleSaveEdit}
                            className="bg-black hover:bg-gray-800 text-white"
                          >
                            Save Changes
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* View Mode */
                    <>
                      {/* Project description */}
                      <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Description</h4>
                        <p className="text-sm text-gray-600">
                          {selectedProject.description || "No description provided."}
                        </p>
                      </div>
                        
                      {/* Project details */}
                      <div className="bg-white rounded-lg p-4 mb-2 border border-gray-200">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">Project Details</h4>
                        
                        <div className="divide-y divide-gray-100">
                          <div className="py-2 flex">
                            <div className="w-1/3 text-sm text-gray-500 flex items-center">
                              <Calendar className="h-4 w-4 mr-2" />
                              Timeline
                            </div>
                            <div className="w-2/3 text-sm font-medium text-gray-700">
                              {selectedProject.startDate ? new Date(selectedProject.startDate).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric', 
                                year: 'numeric' 
                              }) : "Not set"} - {selectedProject.dueDate ? new Date(selectedProject.dueDate).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric', 
                                year: 'numeric' 
                              }) : "No due date"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </TabsContent>
                
                {/* Tasks tab content */}
                <TabsContent value="tasks" className="space-y-4">
                  {/* Simple Add Task Button */}
                  <Button 
                    onClick={handleCreateTask}
                    variant="outline"
                    className="w-full h-10 border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-600"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Task
                  </Button>

                  {/* Clean Tasks List */}
                  {projectTasks.length > 0 ? (
                    <div className="space-y-2">
                      {projectTasks.map((task) => (
                        <div key={task._id} className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                          {/* Simple Status Checkbox */}
                          <button 
                            className="flex-shrink-0"
                            onClick={() => {
                              handleTaskStatusChange(task._id, task.status === 'completed' ? 'todo' : 'completed');
                            }}
                          >
                            {task.status === 'completed' ? (
                              <div className="h-4 w-4 rounded bg-gray-600"></div>
                            ) : (
                              <div className="h-4 w-4 rounded border-2 border-gray-300 hover:border-gray-400 transition-colors"></div>
                            )}
                          </button>

                          {/* Task Content */}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm ${
                              task.status === 'completed'
                                ? 'text-gray-500 line-through' 
                                : 'text-gray-900'
                            }`}>
                              {task.title}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <ListTodo className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">No tasks yet</p>
                    </div>
                  )}
                </TabsContent>
                
                {/* Documents tab content */}
                <TabsContent value="documents" className="space-y-4">
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-sm font-medium text-gray-700">Project Documents</h4>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        3 files
                      </span>
                    </div>
                    
                    <div className="space-y-2 mt-2">
                      <div className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md">
                        <div className="flex items-center">
                          <FileText className="h-4 w-4 text-blue-500 mr-2 flex-shrink-0" />
                          <span className="text-sm text-gray-700">Project Brief.pdf</span>
                        </div>
                        <span className="text-xs text-gray-500">2.4 MB</span>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md">
                        <div className="flex items-center">
                          <FileText className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                          <span className="text-sm text-gray-700">Client Requirements.xlsx</span>
                        </div>
                        <span className="text-xs text-gray-500">1.8 MB</span>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md">
                        <div className="flex items-center">
                          <FileText className="h-4 w-4 text-purple-500 mr-2 flex-shrink-0" />
                          <span className="text-sm text-gray-700">Contract.docx</span>
                        </div>
                        <span className="text-xs text-gray-500">782 KB</span>
                      </div>
                    </div>
                      </div>

                  <Button className="w-full bg-primary hover:bg-primary/90 text-white h-10">
                  <Plus className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </TabsContent>
              </Tabs>
                      </div>

            {/* Fixed Footer */}
            <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 bg-white px-6 py-4 flex gap-4">
              <Button variant="outline" className="flex-1 h-10 space-x-2">
                <FileText className="h-4 w-4" />
                <span>Generate Report</span>
              </Button>
              <Button 
                className="flex-1 bg-primary hover:bg-primary/90 text-white h-10 space-x-2"
                onClick={() => handleEditProject(selectedProject)}
              >
                <PencilSquareIcon className="h-4 w-4" />
                <span>Edit Project</span>
              </Button>
                      </div>
            </div>
          )}
        </div>
      
      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Project</h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete "{selectedProject?.title}"? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <Button 
                variant="outline" 
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </Button>
              <Button 
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  handleDeleteProject();
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay for slide panels */}
      {(slidePanelOpen || projectDetailPanelOpen) && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => {
            if (slidePanelOpen) setSlidePanelOpen(false);
            if (projectDetailPanelOpen) setProjectDetailPanelOpen(false);
          }}
        />
      )}
    </div>
  );
} 