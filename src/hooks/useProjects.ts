import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";

export const useProjects = () => {
  const { user } = useUser();
  
  // State management
  const [isEditMode, setIsEditMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const [editProject, setEditProject] = useState({
    title: "",
    description: "",
    status: "planned" as const,
    priority: "medium" as const,
    dueDate: "",
    budget: "",
  });
  
  const [newProject, setNewProject] = useState({
    title: "",
    clientId: "",
    status: "planned" as const,
    priority: "medium" as const,
    dueDate: "",
    description: "",
    budget: "",
  });

  // Get current user data to determine role
  const currentUser = useQuery(api.users.getCurrentUser);
  
  // Queries and mutations
  const projects = useQuery(
    api.projects.getProjectsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];
  
  // Use different client queries based on user role
  const clientsForOwner = useQuery(
    api.projects.getClientsForOwner,
    user?.id && currentUser?.businessRole !== "agency_member" ? { ownerId: user.id } : "skip"
  ) || [];
  
  const clientsForUser = useQuery(
    api.projects.getClientsForUser,
    user?.id && currentUser?.businessRole === "agency_member" ? { userId: user.id } : "skip"
  ) || [];
  
  // Use appropriate clients based on role
  const clients = currentUser?.businessRole === "agency_member" ? clientsForUser : clientsForOwner;

  // Get user's agency membership first
  const userAgencyMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );

  // Get agency members for team assignment using custom agency system
  const agencyMembers = useQuery(
    api.customAgencies.getCustomAgencyMembers,
    userAgencyMembership?.agency?.id ? { agencyId: userAgencyMembership.agency.id } : "skip"
  ) || [];

  // Get all project assignments for team avatar display
  const allProjectAssignments = useQuery(
    api.projectAssignments.getAllProjectAssignments,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];
  
  const createProject = useMutation(api.projects.createProject);
  const updateProject = useMutation(api.projects.updateProject);
  const deleteProject = useMutation(api.projects.deleteProject);
  const assignTeamMember = useMutation(api.projectAssignments.assignTeamMember);
  const removeTeamMember = useMutation(api.projectAssignments.removeTeamMember);

  // Helper functions
  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    return client ? `${client.name} (${client.email})` : clientId;
  };

  const getClientAvatar = (clientName: string) => {
    const seed = clientName.replace(/\s+/g, '-').toLowerCase();
    return `https://api.dicebear.com/7.x/lorelei/svg?seed=${seed}`;
  };

  const getProjectTeamMembers = (projectId: string) => {
    const assignments = allProjectAssignments.filter(a => a.projectId === projectId);
    return assignments.map(assignment => {
      const member = agencyMembers.find(m => m.clerkId === assignment.userId);
      return {
        id: assignment.userId,
        name: member?.name || member?.email || 'Unknown',
        role: assignment.role,
        email: member?.email,
      };
    }).filter(member => member.name !== 'Unknown');
  };

  // Edit handlers
  const handleEditProject = (project: any) => {
    setEditProject({
      title: project.title,
      description: project.description || "",
      status: project.status,
      priority: project.priority || "medium",
      dueDate: project.dueDate ? new Date(project.dueDate).toISOString().split('T')[0] : "",
      budget: project.budget ? project.budget.toString() : "",
    });
    setIsEditMode(true);
  };

  const handleSaveEdit = async (selectedProject: any) => {
    if (!selectedProject) return;
    
    setError(null);
    setIsLoading(true);
    try {
      await updateProject({
        projectId: selectedProject._id,
        title: editProject.title,
        description: editProject.description,
        status: editProject.status,
        priority: editProject.priority,
        dueDate: editProject.dueDate ? new Date(editProject.dueDate).getTime() : undefined,
        budget: editProject.budget ? parseFloat(editProject.budget) : undefined,
      });
      setIsEditMode(false);
      return true;
    } catch (error: any) {
      setError(error.message || "Operation failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
  };

  const handleDeleteProject = async (projectId: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await deleteProject({ projectId });
      return true;
    } catch (error: any) {
      setError(error.message || "Operation failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignTeamMember = async (projectId: string, userId: string, role?: string) => {
    if (!user?.id) return false;
    
    setError(null);
    setIsLoading(true);
    try {
      await assignTeamMember({
        projectId,
        userId,
        role,
        assignedBy: user.id,
      });
      return true;
    } catch (error: any) {
      setError(error.message || "Operation failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveTeamMember = async (assignmentId: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await removeTeamMember({ assignmentId });
      return true;
    } catch (error: any) {
      setError(error.message || "Operation failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Create project handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewProject(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleStatusChange = (status: 'planned' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled') => {
    setNewProject(prev => ({ ...prev, status }));
  };

  const handleClientChange = (clientId: string) => {
    setNewProject(prev => ({ ...prev, clientId }));
  };

  const handlePriorityChange = (priority: 'low' | 'medium' | 'high' | 'urgent') => {
    setNewProject(prev => ({ ...prev, priority }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id || !newProject.title || !newProject.clientId || newProject.clientId === "no-clients") {
      setError("Please fill in all required fields");
      return false;
    }
    
    setError(null);
    setIsLoading(true);
    try {
      await createProject({
        title: newProject.title,
        description: newProject.description,
        clientId: newProject.clientId,
        ownerId: user.id,
        agencyId: user.organizationMemberships?.[0]?.organization?.id || undefined,
        status: newProject.status,
        priority: newProject.priority,
        dueDate: newProject.dueDate ? new Date(newProject.dueDate).getTime() : undefined,
        budget: newProject.budget ? parseFloat(newProject.budget) : undefined,
      });
      
      // Reset form
      setNewProject({
        title: "",
        clientId: "",
        status: "planned" as const,
        priority: "medium" as const,
        dueDate: "",
        description: "",
        budget: "",
      });
      return true;
    } catch (error: any) {
      setError(error.message || "Operation failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    // Data
    projects,
    clients,
    agencyMembers,
    user,
    currentUser,
    
    // State
    isEditMode,
    editProject,
    setEditProject,
    newProject,
    error,
    isLoading,
    setError,
    
    // Handlers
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
    
    // Helpers
    getClientName,
    getClientAvatar,
    getProjectTeamMembers,
  };
};