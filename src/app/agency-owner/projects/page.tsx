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
  Building,
  Briefcase,
  Eye,
  Edit,
  Trash2
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BoringAvatar from "boring-avatars";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useProjects } from "@/hooks/useProjects";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { TeamAvatars } from "@/components/projects/TeamAvatars";
import { ProgressBar } from "@/components/projects/ProgressBar";
import { ProjectDetailPanel } from "@/components/projects/ProjectDetailPanel";
import { AddProjectForm } from "@/components/projects/AddProjectForm";

// Define types - Commented out as using database types
// interface Project {
//   id: string;
//   title: string;
//   client: string;
//   status: 'Planned' | 'In Progress' | 'Completed' | 'On Hold';
//   dueDate: string;
//   teamMembers: string[];
//   progress: number;
//   description: string;
//   startDate: string;
//   tasks: Task[];
// }

// interface Task {
//   id: string;
//   title: string;
//   completed: boolean;
// }

export default function ProjectsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [slidePanelOpen, setSlidePanelOpen] = useState(false);
  const [projectDetailPanelOpen, setProjectDetailPanelOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  
  // Use the custom hook for project management
  const {
    projects,
    clients,
    agencyMembers,
    // user,
    isEditMode,
    editProject,
    setEditProject,
    newProject,
    handleEditProject,
    handleSaveEdit,
    handleCancelEdit,
    handleDeleteProject,
    handleAssignTeamMember,
    handleRemoveTeamMember,
    handleInputChange,
    handleStatusChange,
    handleClientChange,
    handlePriorityChange,
    handleSubmit,
    getClientName,
    getClientAvatar,
    getProjectTeamMembers,
  } = useProjects();
  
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

  const handleProjectSubmit = async (e: React.FormEvent) => {
    const success = await handleSubmit(e);
    if (success) {
      setSlidePanelOpen(false);
      setShowOptionalFields(false);
    }
  };

  const handleProjectSaveEdit = async () => {
    const success = await handleSaveEdit(selectedProject);
    if (success) {
      // Optionally refresh or update UI
    }
  };

  const handleProjectDelete = async () => {
    if (!selectedProject) return;
    const success = await handleDeleteProject(selectedProject._id);
    if (success) {
      setProjectDetailPanelOpen(false);
      setSelectedProject(null);
    }
  };

  const handleProjectAssignTeamMember = async (userId: string, role?: string) => {
    if (!selectedProject) return false;
    return await handleAssignTeamMember(selectedProject._id, userId, role);
  };

  const handleProjectRemoveTeamMember = async (assignmentId: string) => {
    return await handleRemoveTeamMember(assignmentId);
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
          <p className="text-muted-foreground">Manage and track all your agency projects</p>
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
          <p className="text-2xl font-semibold text-[#444]">{projects?.length || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">In Progress</p>
          <p className="text-2xl font-semibold text-[#444]">
            {projects?.filter(p => p.status === 'in_progress').length || 0}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Completed</p>
          <p className="text-2xl font-semibold text-[#444]">
            {projects?.filter(p => p.status === 'completed').length || 0}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Avg. Completion</p>
          <p className="text-2xl font-semibold text-[#444]">
            {projects?.length ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length) : 0}%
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
                Team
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
                        name={getClientName(project.clientId)}
                        variant="beam"
                        colors={["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"]}
                        size={32}
                      />
                    </div>
                    <div className="text-sm text-gray-900">
                      {getClientName(project.clientId)}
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
                  <TeamAvatars members={getProjectTeamMembers(project._id).map(m => m.name)} />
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
                            handleEditProject(project);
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
                            handleProjectDelete();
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
        onSubmit={handleProjectSubmit}
        clients={clients}
        showBudgetField={true}
      />

      {/* Project Details Slide Panel */}
      <ProjectDetailPanel
        isOpen={projectDetailPanelOpen}
        onClose={() => setProjectDetailPanelOpen(false)}
        selectedProject={selectedProject}
        isEditMode={isEditMode}
        editProject={editProject}
        setEditProject={setEditProject}
        onEditProject={handleEditProject}
        onSaveEdit={handleProjectSaveEdit}
        onCancelEdit={handleCancelEdit}
        onDeleteProject={handleProjectDelete}
        agencyMembers={agencyMembers}
        onAssignTeamMember={handleProjectAssignTeamMember}
        onRemoveTeamMember={handleProjectRemoveTeamMember}
        getClientName={getClientName}
        getClientAvatar={getClientAvatar}
      />
      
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