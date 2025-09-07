import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { X, Calendar, Users as UsersIcon, CheckCircle, Clock, Info, ListTodo, Building, FileText, Plus, Trash2, DollarSign, Briefcase, AlertCircle } from "lucide-react";
import { PencilSquareIcon, ShareIcon, EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BoringAvatar from "boring-avatars";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "./StatusBadge";
import { TeamAvatars } from "./TeamAvatars";

interface Project {
  _id: string;
  title: string;
  description?: string;
  clientId: string;
  ownerId: string;
  agencyId?: string;
  status: "planned" | "in_progress" | "on_hold" | "completed" | "cancelled";
  priority?: "low" | "medium" | "high" | "urgent";
  startDate?: number;
  dueDate?: number;
  budget?: number;
  progress: number;
  createdAt: number;
  updatedAt: number;
}

interface AgencyMember {
  _id: string;
  clerkId: string;
  email: string;
  name?: string;
  businessRole: string;
}

interface ProjectDetailPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedProject: Project | null;
  isEditMode: boolean;
  editProject: Project | null;
  setEditProject: (project: Project | null) => void;
  onEditProject: (project: Project) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteProject: () => void;
  agencyMembers: AgencyMember[];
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");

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
    
    const success = await onAssignTeamMember(selectedMemberId);
    if (success) {
      setShowAddMember(false);
      setSelectedMemberId("");
    }
  };

  const handleCreateTask = async () => {
    if (!newTaskTitle.trim() || !selectedProject || !user?.id) return;
    
    try {
      await createTask({
        title: newTaskTitle.trim(),
        projectId: selectedProject._id,
        createdBy: user.id,
      });
      setNewTaskTitle("");
      setShowAddTask(false);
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
          {isEditMode ? (
            /* Edit Mode Form - Inspired by client/task edit patterns */
            <div className="space-y-5">
              {/* Project Header - Centered like client edit */}
              <div className="text-center">
                <div className="inline-flex h-20 w-20 rounded-full overflow-hidden mb-4 bg-gray-50 border-2 border-gray-200 shadow-sm">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={getClientAvatar(getClientName(selectedProject.clientId))} alt={getClientName(selectedProject.clientId)} />
                    <AvatarFallback className="bg-blue-100 text-blue-600">
                      <Building className="h-6 w-6" />
                    </AvatarFallback>
                  </Avatar>
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">{selectedProject.title}</h4>
                <p className="text-sm text-gray-600 mb-3">for {getClientName(selectedProject.clientId)}</p>
                <StatusBadge status={editProject?.status} />
              </div>

              {/* Project Title */}
              <div>
                <label htmlFor="edit-title" className="block text-sm font-medium text-gray-700 mb-1">
                  Project Title <span className="text-red-500">*</span>
                </label>
                <Input
                  id="edit-title"
                  type="text"
                  value={editProject?.title || ''}
                  onChange={(e) => setEditProject(prev => prev ? { ...prev, title: e.target.value } : null)}
                  placeholder="Enter project title"
                  required
                  autoFocus
                />
              </div>

              {/* Project Description */}
              <div>
                <label htmlFor="edit-description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <Textarea
                  id="edit-description"
                  value={editProject?.description || ''}
                  onChange={(e) => setEditProject(prev => prev ? { ...prev, description: e.target.value } : null)}
                  placeholder="Describe the project scope and objectives..."
                  rows={4}
                />
              </div>

              {/* Status and Priority - Grid layout like task edit */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-status" className="block text-sm font-medium text-gray-700 mb-1">
                    Status <span className="text-red-500">*</span>
                  </label>
                  <Select 
                    value={editProject?.status} 
                    onValueChange={(value: any) => setEditProject(prev => prev ? { ...prev, status: value } : null)}
                  >
                    <SelectTrigger id="edit-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Planned</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="on_hold">On Hold</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label htmlFor="edit-priority" className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <Select 
                    value={editProject?.priority} 
                    onValueChange={(value: any) => setEditProject(prev => prev ? { ...prev, priority: value } : null)}
                  >
                    <SelectTrigger id="edit-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Timeline and Budget */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-duedate" className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <Input
                    id="edit-duedate"
                    type="date"
                    value={editProject?.dueDate ? new Date(editProject.dueDate).toISOString().split('T')[0] : ''}
                    onChange={(e) => setEditProject(prev => prev ? { ...prev, dueDate: new Date(e.target.value).getTime() } : null)}
                  />
                </div>
                
                <div>
                  <label htmlFor="edit-budget" className="block text-sm font-medium text-gray-700 mb-1">
                    Budget
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                    <Input
                      id="edit-budget"
                      type="number"
                      value={editProject?.budget || ''}
                      onChange={(e) => setEditProject(prev => prev ? { ...prev, budget: parseFloat(e.target.value) || 0 } : null)}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="pl-7"
                    />
                  </div>
                </div>
              </div>

              {/* Team Members */}
              {projectAssignments.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Team Members ({projectAssignments.length})
                  </label>
                  <div className="space-y-2">
                    {projectAssignments.slice(0, 3).map((assignment) => {
                      const member = agencyMembers.find(m => m.clerkId === assignment.userId);
                      if (!member) return null;
                      
                      return (
                        <div key={assignment._id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div className="flex items-center">
                            <Avatar className="h-6 w-6 mr-2">
                              <AvatarImage 
                                src={`https://api.dicebear.com/7.x/micah/svg?seed=${member.name?.toLowerCase().replace(/\s+/g, '-')}`} 
                                alt={member.name} 
                              />
                              <AvatarFallback className="text-xs">{member.name?.[0] || member.email[0]}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-gray-900">{member.name || member.email}</span>
                          </div>
                          <span className="text-xs text-gray-500">{assignment.role}</span>
                        </div>
                      );
                    })}
                    {projectAssignments.length > 3 && (
                      <p className="text-xs text-gray-500 pl-2">
                        +{projectAssignments.length - 3} more members
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Task Progress Summary */}
              {projectTasks.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Tasks ({projectTasks.length} total)
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    <div className="text-center p-2 bg-blue-50 rounded">
                      <div className="text-lg font-semibold text-blue-600">
                        {projectTasks.filter(t => t.status === 'todo').length}
                      </div>
                      <div className="text-xs text-gray-600">To Do</div>
                    </div>
                    <div className="text-center p-2 bg-yellow-50 rounded">
                      <div className="text-lg font-semibold text-yellow-600">
                        {projectTasks.filter(t => t.status === 'in_progress').length}
                      </div>
                      <div className="text-xs text-gray-600">Active</div>
                    </div>
                    <div className="text-center p-2 bg-green-50 rounded">
                      <div className="text-lg font-semibold text-green-600">
                        {projectTasks.filter(t => t.status === 'completed').length}
                      </div>
                      <div className="text-xs text-gray-600">Done</div>
                    </div>
                    <div className="text-center p-2 bg-red-50 rounded">
                      <div className="text-lg font-semibold text-red-600">
                        {projectTasks.filter(t => t.status === 'blocked').length}
                      </div>
                      <div className="text-xs text-gray-600">Blocked</div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          ) : (
            /* Normal Tab View */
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
                          {agencyMembers
                            .filter((member) => 
                              !projectAssignments.some((assignment) => assignment.userId === member.clerkId)
                            )
                            .map((member) => (
                              <SelectItem key={member.clerkId} value={member.clerkId}>
                                {member.name || member.email}
                              </SelectItem>
                            ))
                          }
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
                agencyMembers.filter((member) => 
                  !projectAssignments.some((assignment) => assignment.userId === member.clerkId)
                ).length > 0 ? (
                  <Button 
                    className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                    onClick={() => setShowAddMember(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Team Member
                  </Button>
                ) : (
                  <div className="text-center py-3 text-sm text-gray-500">
                    All team members are already assigned to this project
                  </div>
                )
              )}
            </TabsContent>
            
            {/* Tasks tab content */}
            <TabsContent value="tasks" className="space-y-4">
              {/* Add Task Form or Button */}
              {showAddTask ? (
                <div className="bg-white rounded-lg p-4 border border-gray-200 space-y-4">
                  <h4 className="text-sm font-medium text-gray-700">Add New Task</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm text-gray-500">Task Title</Label>
                      <Input
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Enter task title"
                        className="mt-1"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && newTaskTitle.trim()) {
                            handleCreateTask();
                          }
                        }}
                      />
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setShowAddTask(false);
                        setNewTaskTitle("");
                      }} 
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleCreateTask}
                      disabled={!newTaskTitle.trim()}
                      className="flex-1 bg-black hover:bg-gray-800 text-white"
                    >
                      Add Task
                    </Button>
                  </div>
                </div>
              ) : (
                <Button 
                  onClick={() => setShowAddTask(true)}
                  variant="outline"
                  className="w-full h-10 border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-600"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Task
                </Button>
              )}

              {/* Clean Tasks List */}
              {projectTasks.length > 0 ? (
                <div className="space-y-2">
                  {projectTasks.map((task) => (
                    <div key={task._id} className="group flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                      {/* Simple Status Checkbox */}
                      <button
                        onClick={() => handleTaskStatusChange(task._id, task.status === 'completed' ? 'todo' : 'completed')}
                        className="flex-shrink-0"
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

                      {/* Assigned Member Avatar - Always visible */}
                      {task.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full overflow-hidden">
                            <BoringAvatar 
                              name={getAssignedMemberName(task.assignedTo)}
                              variant="beam"
                              colors={["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"]}
                              size={24}
                            />
                          </div>
                          <span className="text-xs text-gray-600 hidden sm:block">
                            {getAssignedMemberName(task.assignedTo)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 hidden sm:block">Unassigned</span>
                      )}

                      {/* Simple Action Button - Hidden by default, show on hover */}
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {/* Assignment */}
                        <Select 
                          value={task.assignedTo || "unassigned"} 
                          onValueChange={(value) => handleTaskAssignment(task._id, value)}
                        >
                          <SelectTrigger className="w-7 h-7 border-0 bg-transparent hover:bg-gray-100">
                            <UsersIcon className="h-3 w-3 text-gray-400" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unassigned">Unassigned</SelectItem>
                            {agencyMembers.map((member) => (
                              <SelectItem key={member.clerkId} value={member.clerkId}>
                                {member.name || member.email?.split('@')[0]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
          )}
        </div>

        {/* Fixed Footer */}
        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 bg-white px-6 py-4">
          {isEditMode ? (
            /* Edit Mode Actions */
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={onCancelEdit}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={onSaveEdit}
                disabled={!editProject?.title?.trim()}
                className="flex-1 bg-primary hover:bg-primary/90 text-white"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          ) : (
            /* Normal Mode - Edit Button */
            <Button 
              className="w-full bg-primary hover:bg-primary/90 text-white h-10 space-x-2"
              onClick={() => onEditProject(selectedProject!)}
            >
              <PencilSquareIcon className="h-4 w-4" />
              <span>Edit Project</span>
            </Button>
          )}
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