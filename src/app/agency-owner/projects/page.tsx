"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Download, 
  Filter, 
  Plus, 
  MoreHorizontal as MoreHorizontalIcon,
  X,
  Calendar,
  Building,
  Briefcase
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useProjects } from "@/hooks/useProjects";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { TeamAvatars } from "@/components/projects/TeamAvatars";
import { ProgressBar } from "@/components/projects/ProgressBar";
import { ProjectDetailPanel } from "@/components/projects/ProjectDetailPanel";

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

      <div className="bg-white overflow-hidden border border-gray-200 rounded-lg">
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
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {getClientName(project.clientId)}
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
                  <button 
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent triggering the row's onClick
                      handleOpenProjectDetail(project);
                    }}
                    className="text-gray-400 hover:text-gray-500"
                  >
                    <MoreHorizontalIcon className="h-5 w-5" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Project Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[480px] h-full bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
          slidePanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Minimal Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-base font-semibold text-gray-900">New Project</h3>
          <button 
            onClick={handleClosePanel}
            className="text-gray-400 hover:text-gray-500 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean Form */}
        <div className="flex-1 overflow-y-auto">
          <form id="newProjectForm" onSubmit={handleProjectSubmit}>
            <div className="p-6 space-y-6">
              {/* Essential Fields Section */}
              <div className="space-y-4">
                {/* Project Title */}
                <div>
                  <label htmlFor="title" className="block text-xs font-medium text-gray-600 mb-1.5">
                    PROJECT TITLE
                  </label>
                  <Input
                    type="text"
                    id="title"
                    name="title"
                    value={newProject.title}
                    onChange={handleInputChange}
                    placeholder="Enter project name"
                    className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    autoFocus
                  />
                </div>

                {/* Client */}
                <div>
                  <label htmlFor="client" className="block text-xs font-medium text-gray-600 mb-1.5">
                    CLIENT
                  </label>
                  <Select value={newProject.clientId} onValueChange={handleClientChange}>
                    <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                      <SelectValue placeholder="Choose a client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          <div className="flex items-center">
                            <span>{client.name}</span>
                            {client.type === 'pending' && (
                              <span className="ml-2 text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Pending</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                      {clients.length === 0 && (
                        <SelectItem value="no-clients" disabled>
                          No clients available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Timeline & Settings Grid */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Due Date */}
                  <div>
                    <label htmlFor="dueDate" className="block text-xs font-medium text-gray-600 mb-1.5">
                      DUE DATE
                    </label>
                    <Input
                      type="date"
                      id="dueDate"
                      name="dueDate"
                      value={newProject.dueDate}
                      onChange={handleInputChange}
                      className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  {/* Priority */}
                  <div>
                    <label htmlFor="priority" className="block text-xs font-medium text-gray-600 mb-1.5">
                      PRIORITY
                    </label>
                    <Select value={newProject.priority} onValueChange={handlePriorityChange}>
                      <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Set priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-gray-400 mr-2" />
                            Low
                          </div>
                        </SelectItem>
                        <SelectItem value="medium">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
                            Medium
                          </div>
                        </SelectItem>
                        <SelectItem value="high">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-orange-500 mr-2" />
                            High
                          </div>
                        </SelectItem>
                        <SelectItem value="urgent">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-red-500 mr-2" />
                            Urgent
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label htmlFor="status" className="block text-xs font-medium text-gray-600 mb-1.5">
                    STATUS
                  </label>
                  <Select value={newProject.status} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                      <SelectValue placeholder="Set status" />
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
              </div>

              {/* Divider */}
              <div className="border-t border-gray-100 pt-4">
                {/* Optional Fields Toggle */}
                {!showOptionalFields && (
                  <button
                    type="button"
                    onClick={() => setShowOptionalFields(true)}
                    className="text-sm text-gray-500 hover:text-gray-700 transition-colors flex items-center"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add details
                  </button>
                )}

                {/* Optional Fields */}
                {showOptionalFields && (
                  <div className="space-y-4">
                    {/* Budget */}
                    <div>
                      <label htmlFor="budget" className="block text-xs font-medium text-gray-600 mb-1.5">
                        BUDGET (OPTIONAL)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                        <Input
                          type="number"
                          id="budget"
                          name="budget"
                          value={newProject.budget}
                          onChange={handleInputChange}
                          placeholder="0.00"
                          className="pl-8 w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                          step="0.01"
                          min="0"
                        />
                      </div>
                    </div>

                    {/* Description */}
                    <div>
                      <label htmlFor="description" className="block text-xs font-medium text-gray-600 mb-1.5">
                        DESCRIPTION (OPTIONAL)
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        value={newProject.description}
                        onChange={handleInputChange}
                        placeholder="Describe the project scope, deliverables, and objectives..."
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none text-sm"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowOptionalFields(false)}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      Hide details
                    </button>
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Minimal Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
          <Button 
            variant="ghost" 
            onClick={handleClosePanel}
            className="text-gray-600"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="newProjectForm"
            disabled={!newProject.title.trim() || !newProject.clientId || !newProject.dueDate}
            className="bg-black hover:bg-gray-800 text-white"
          >
            Create Project
          </Button>
        </div>
      </div>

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