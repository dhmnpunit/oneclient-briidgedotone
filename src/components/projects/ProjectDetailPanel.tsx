import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { X, Calendar, Users as UsersIcon, CheckCircle, Clock, Info, ListTodo, Building, FileText, Plus, Trash2 } from "lucide-react";
import { PencilSquareIcon, ShareIcon, EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "./StatusBadge";
import { TeamAvatars } from "./TeamAvatars";

interface ProjectDetailPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedProject: any;
  isEditMode: boolean;
  editProject: any;
  setEditProject: (project: any) => void;
  onEditProject: (project: any) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteProject: () => void;
  agencyMembers: any[];
  onAssignTeamMember: (userId: string, role?: string) => Promise<boolean>;
  onRemoveTeamMember: (assignmentId: string) => Promise<boolean>;
  getClientName: (clientId: string) => string;
  getClientAvatar: (clientName: string) => string;
}

export const ProjectDetailPanel = ({
  isOpen,
  onClose,
  selectedProject,
  isEditMode,
  editProject,
  setEditProject,
  onEditProject,
  onSaveEdit,
  onCancelEdit,
  onDeleteProject,
  agencyMembers,
  onAssignTeamMember,
  onRemoveTeamMember,
  getClientName,
  getClientAvatar,
}: ProjectDetailPanelProps) => {
  const { user } = useUser();
  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [selectedRole, setSelectedRole] = useState("Team Member");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Query project assignments to show current team
  const projectAssignments = useQuery(
    api.projectAssignments.getProjectAssignments,
    selectedProject ? { projectId: selectedProject._id } : "skip"
  ) || [];

  // Query tasks for this project
  const projectTasks = useQuery(
    api.tasks.getTasksByProject,
    selectedProject ? { projectId: selectedProject._id } : "skip"
  ) || [];

  // Task mutations
  const createTask = useMutation(api.tasks.createTask);
  const updateTaskStatus = useMutation(api.tasks.updateTaskStatus);
  const updateTask = useMutation(api.tasks.updateTask);

  const handleAddTeamMember = async () => {
    if (!selectedMemberId) return;
    
    const success = await onAssignTeamMember(selectedMemberId, selectedRole);
    if (success) {
      setShowAddMember(false);
      setSelectedMemberId("");
      setSelectedRole("Team Member");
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

  const handleTaskAssignment = async (taskId: string, assignedTo: string) => {
    try {
      await updateTask({
        taskId,
        assignedTo: assignedTo === "unassigned" ? undefined : assignedTo,
      });
    } catch (error) {
      console.error("Failed to assign task:", error);
      alert("Failed to assign task");
    }
  };

  const getAssignedMemberName = (userId?: string) => {
    if (!userId) return "Unassigned";
    const member = agencyMembers.find(m => m.clerkId === userId);
    return member?.name || member?.email?.split('@')[0] || "Unknown";
  };

  if (!selectedProject) return null;

  return (
    <div 
      className={`fixed top-0 right-0 w-full md:w-[550px] h-full bg-gray-50 shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="h-full flex flex-col">
        {/* Fixed Header */}
        <div className="px-6 py-6 border-b border-gray-200 bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-100">
          <button 
            onClick={onClose} 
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
                  onClick={() => onEditProject(selectedProject)}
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
                  <AvatarImage src={getClientAvatar(getClientName(selectedProject.clientId))} alt={getClientName(selectedProject.clientId)} />
                  <AvatarFallback className="bg-blue-100 text-blue-600">
                    <Building className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium text-gray-700">{getClientName(selectedProject.clientId)}</span>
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
          <Tabs defaultValue="details" variant="folder" className="w-full">
            <TabsList className="w-full mb-4">
              <TabsTrigger value="details" className="flex items-center flex-1">
                <Info className="h-4 w-4 mr-2" />
                Details
              </TabsTrigger>
              <TabsTrigger value="team" className="flex items-center flex-1">
                <UsersIcon className="h-4 w-4 mr-2" />
                Team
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
                        
                        {/* Status & Priority Grid */}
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
                              PRIORITY
                            </label>
                            <Select 
                              value={editProject.priority} 
                              onValueChange={(value: any) => setEditProject(prev => ({ ...prev, priority: value }))}
                            >
                              <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                                <SelectValue />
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
                        
                        {/* Due Date & Budget Grid */}
                        <div className="grid grid-cols-2 gap-4">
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
                          
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-2">
                              BUDGET (OPTIONAL)
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                              <Input
                                type="number"
                                value={editProject.budget}
                                onChange={(e) => setEditProject(prev => ({ ...prev, budget: e.target.value }))}
                                placeholder="0.00"
                                step="0.01"
                                min="0"
                                className="pl-8 w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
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
                        onClick={onCancelEdit}
                        className="text-gray-600"
                      >
                        Cancel
                      </Button>
                      <Button 
                        onClick={onSaveEdit}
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
            
            {/* Team tab content */}
            <TabsContent value="team" className="space-y-4">
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Team Members</h4>
                
                {projectAssignments.length > 0 ? (
                  <div className="space-y-3">
                    {projectAssignments.map((assignment) => {
                      const member = agencyMembers.find(m => m.clerkId === assignment.userId);
                      if (!member) return null;
                      
                      return (
                        <div key={assignment._id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md">
                          <div className="flex items-center">
                            <Avatar className="h-10 w-10 mr-3 border border-gray-200">
                              <AvatarImage 
                                src={`https://api.dicebear.com/7.x/micah/svg?seed=${member.name?.toLowerCase().replace(/\s+/g, '-')}`} 
                                alt={member.name} 
                              />
                              <AvatarFallback>{member.name?.[0] || member.email[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{member.name || member.email}</p>
                              <p className="text-xs text-gray-500">{assignment.role}</p>
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-red-500 hover:text-red-700"
                            onClick={() => onRemoveTeamMember(assignment._id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 py-2">No team members assigned to this project yet.</p>
                )}
              </div>
              
              {showAddMember ? (
                <div className="bg-white rounded-lg p-4 border border-gray-200 space-y-4">
                  <h4 className="text-sm font-medium text-gray-700">Add Team Member</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm text-gray-500">Team Member</Label>
                      <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select team member" />
                        </SelectTrigger>
                        <SelectContent>
                          {agencyMembers.map((member) => (
                            <SelectItem key={member.clerkId} value={member.clerkId}>
                              {member.name || member.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label className="text-sm text-gray-500">Role</Label>
                      <Select value={selectedRole} onValueChange={setSelectedRole}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Team Member">Team Member</SelectItem>
                          <SelectItem value="Lead">Lead</SelectItem>
                          <SelectItem value="Developer">Developer</SelectItem>
                          <SelectItem value="Designer">Designer</SelectItem>
                          <SelectItem value="Project Manager">Project Manager</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowAddMember(false)} className="flex-1">
                      Cancel
                    </Button>
                    <Button onClick={handleAddTeamMember} className="flex-1">
                      Add Member
                    </Button>
                  </div>
                </div>
              ) : (
                <Button 
                  className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                  onClick={() => setShowAddMember(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Team Member
                </Button>
              )}
            </TabsContent>
            
            {/* Tasks tab content */}
            <TabsContent value="tasks" className="space-y-6">
              {/* Header Section */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ListTodo className="h-5 w-5 text-gray-600" />
                  <h3 className="text-lg font-semibold text-gray-900">Tasks</h3>
                  <span className="text-sm text-gray-500">
                    ({projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'})
                  </span>
                </div>
                <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                  {projectTasks.length > 0 ? 
                    `${projectTasks.filter(t => t.status === 'completed').length}/${projectTasks.length} completed` : 
                    'No tasks yet'
                  }
                </div>
              </div>

              {/* Add Task Button */}
              <Button 
                onClick={handleCreateTask}
                variant="outline"
                className="w-full h-12 border-2 border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50 text-gray-600 hover:text-blue-600 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Task
              </Button>

              {/* Tasks List */}
              {projectTasks.length > 0 ? (
                <div className="space-y-2">
                  {projectTasks.map((task, index) => (
                    <div key={task._id} className="group relative">
                      <div className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                        {/* Status Icon */}
                        <div className="flex-shrink-0">
                          {task.status === 'completed' ? (
                            <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center">
                              <CheckCircle className="h-3 w-3 text-green-600" />
                            </div>
                          ) : task.status === 'in_progress' ? (
                            <div className="h-5 w-5 rounded-full bg-blue-100 flex items-center justify-center">
                              <Clock className="h-3 w-3 text-blue-600" />
                            </div>
                          ) : task.status === 'blocked' ? (
                            <div className="h-5 w-5 rounded-full bg-red-100 flex items-center justify-center">
                              <X className="h-3 w-3 text-red-600" />
                            </div>
                          ) : (
                            <div className="h-5 w-5 rounded-full border-2 border-gray-300 bg-white"></div>
                          )}
                        </div>

                        {/* Task Content */}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium leading-5 ${
                            task.status === 'completed' 
                              ? 'text-gray-500 line-through' 
                              : 'text-gray-900'
                          }`}>
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-xs text-gray-500 mt-1 truncate">
                              {task.description}
                            </p>
                          )}
                          {task.assignedTo && (
                            <p className="text-xs text-blue-600 mt-1">
                              Assigned to {getAssignedMemberName(task.assignedTo)}
                            </p>
                          )}
                        </div>

                        {/* Assignment Dropdown */}
                        <div className="flex-shrink-0 mr-2">
                          <Select 
                            value={task.assignedTo || "unassigned"} 
                            onValueChange={(value) => handleTaskAssignment(task._id, value)}
                          >
                            <SelectTrigger className="w-24 h-8 text-xs border-gray-200 bg-gray-50 hover:bg-white hover:border-gray-300 transition-colors">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="unassigned">
                                <div className="flex items-center gap-2">
                                  <UsersIcon className="h-3 w-3 text-gray-400" />
                                  <span>Unassigned</span>
                                </div>
                              </SelectItem>
                              {agencyMembers.map((member) => (
                                <SelectItem key={member.clerkId} value={member.clerkId}>
                                  <div className="flex items-center gap-2">
                                    <div className="h-3 w-3 rounded-full bg-blue-100"></div>
                                    <span>{member.name || member.email?.split('@')[0]}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Status Dropdown */}
                        <div className="flex-shrink-0">
                          <Select 
                            value={task.status} 
                            onValueChange={(value) => handleTaskStatusChange(task._id, value)}
                          >
                            <SelectTrigger className="w-28 h-8 text-xs border-gray-200 bg-gray-50 hover:bg-white hover:border-gray-300 transition-colors">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="todo">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-2 rounded-full border border-gray-400"></div>
                                  <span>To Do</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="in_progress">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                                  <span>In Progress</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="completed">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-2 rounded-full bg-green-500"></div>
                                  <span>Completed</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="blocked">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-2 rounded-full bg-red-500"></div>
                                  <span>Blocked</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <ListTodo className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <h4 className="text-sm font-medium text-gray-900 mb-2">No tasks yet</h4>
                  <p className="text-sm text-gray-500">
                    Get started by adding your first task to this project.
                  </p>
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
          <Button className="flex-1 bg-primary hover:bg-primary/90 text-white h-10 space-x-2">
            <PencilSquareIcon className="h-4 w-4" />
            <span>Edit Project</span>
          </Button>
        </div>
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
                  onDeleteProject();
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};