"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Mail, Calendar, Briefcase, Award, Clock, User, AtSign, CheckCircle, UserPlus, MapPin, Building, Plus, Hash, FolderOpen, ListTodo, CircleCheckBig, UserCheck } from "lucide-react";
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";

// Helper function to format business roles for display
const formatRole = (role: string | undefined) => {
  const roleMap: Record<string, string> = {
    'agency_owner': 'Agency Owner',
    'agency_member': 'Agency Member', 
    'freelancer': 'Freelancer',
    'client': 'Client',
    'UI/UX Designer': 'UI/UX Designer',
    'Frontend Developer': 'Frontend Developer',
    'Backend Developer': 'Backend Developer',
    'Full Stack Developer': 'Full Stack Developer',
    'QA Engineer': 'QA Engineer',
    'DevOps Engineer': 'DevOps Engineer',
    'Project Manager': 'Project Manager',
    'Product Manager': 'Product Manager',
    'Technical Writer': 'Technical Writer'
  };
  
  return roleMap[role || ''] || role || 'Team Member';
};

// Define the team member type to match Convex data structure
interface TeamMember {
  _id: string;
  clerkId: string;
  name?: string;
  email: string;
  avatar?: string;
  businessRole: string;
  jobTitle?: string;
  company?: string;
  location?: string;
  phone?: string;
  customAgencyId?: string;
  createdAt: number;
  updatedAt?: number;
  membershipRole?: string;
  joinedAt?: number;
  invitedBy?: string;
}

// Helper function to format role labels
const formatRole = (role?: string) => {
  if (!role) return 'Team Member';
  
  const roleMap: { [key: string]: string } = {
    'agency_owner': 'Agency Owner',
    'agency_member': 'Team Member',
    'UI/UX Designer': 'UI/UX Designer',
    'Frontend Developer': 'Frontend Developer',
    'Backend Developer': 'Backend Developer',
    'Full Stack Developer': 'Full Stack Developer',
    'QA Engineer': 'QA Engineer',
    'DevOps Engineer': 'DevOps Engineer',
    'Project Manager': 'Project Manager',
    'Product Manager': 'Product Manager',
    'Technical Writer': 'Technical Writer'
  };
  
  return roleMap[role] || role;
};





export default function TeamPage() {
  const { user, isLoaded } = useUser();
  
  // Get user's agency membership to get the custom agency
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Get agency members using custom agency system
  const agencyMembers = useQuery(
    api.customAgencies.getCustomAgencyMembers,
    userMembership?.agency?.id ? { agencyId: userMembership.agency.id } : "skip"
  );

  const [showProfileDetailSlider, setShowProfileDetailSlider] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<TeamMember | null>(null);

  // Get real data for selected team member
  const memberAssignments = useQuery(
    api.projectAssignments.getUserAssignments,
    selectedTeamMember ? { userId: selectedTeamMember.clerkId } : "skip"
  );
  
  // Get project details for assignments
  const assignedProjects = useQuery(
    api.projects.getProjectsForUser,
    selectedTeamMember ? { userId: selectedTeamMember.clerkId } : "skip"
  );
  
  // Get clients related to the selected team member's projects
  const memberClients = useQuery(
    api.projects.getClientsForUser,
    selectedTeamMember ? { userId: selectedTeamMember.clerkId } : "skip"
  );
  
  // Get tasks for the selected team member
  const memberTasks = useQuery(
    api.tasks.getTasksForUser,
    selectedTeamMember ? { userId: selectedTeamMember.clerkId } : "skip"
  );

  // Generate Dicebear avatar URL
  const getAvatarUrl = (seed: string) => {
    return `https://api.dicebear.com/7.x/micah/svg?seed=${encodeURIComponent(seed)}`;
  };


  // Get all team members without filtering
  const teamMembers = agencyMembers || [];

  // Add a new function to handle opening the team member profile details slider
  const handleViewMemberProfile = (member: TeamMember) => {
    setSelectedTeamMember(member);
    setShowProfileDetailSlider(true);
  };

  // Add a function to close the profile details slider
  const handleCloseProfileSlider = () => {
    setShowProfileDetailSlider(false);
  };

  // Show loading state while data is being fetched
  if (!isLoaded || !user || userMembership === undefined) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading team members...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Add Team Member Modal - Replace with Slider */}
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Team Directory</h1>
          <p className="text-muted-foreground text-sm">View your team members and collaborate</p>
        </div>
      </div>


      {/* Team members grid */}
      {teamMembers.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No team members found</h3>
          <p className="text-gray-500">Your team directory will appear here once members join.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teamMembers.map((member) => (
            <Card key={member._id} className="overflow-hidden border-gray-200">
              <CardContent>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-14 h-14 rounded-full overflow-hidden mr-3 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center border-2 border-white shadow-sm">
                      <Image 
                        src={getAvatarUrl(member.name || member.email)} 
                        alt={member.name || member.email}
                        width={56}
                        height={56}
                        style={{ width: '100%', height: 'auto' }}
                        className="object-cover"
                        onError={(e) => {
                          // Fallback to first letter of name if image fails
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const fallbackLetter = (member.name || member.email).charAt(0).toUpperCase();
                          target.parentElement!.innerHTML = `<div class="flex items-center justify-center w-full h-full text-lg font-semibold text-indigo-600">${fallbackLetter}</div>`;
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-base text-gray-900 mb-1">{member.name || member.email}</h3>
                      <p className="text-sm text-muted-foreground">{formatRole(member.jobTitle || member.businessRole)}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center py-1">
                    <div className="flex items-center">
                      <AtSign className="w-4 h-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-500 font-medium">Email</span>
                    </div>
                    <span className="text-sm text-gray-900 font-medium truncate max-w-[180px]" title={member.email}>{member.email}</span>
                  </div>

                  {member.company && (
                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center">
                        <Building className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-500 font-medium">Company</span>
                      </div>
                      <span className="text-sm text-gray-900 font-medium">{member.company}</span>
                    </div>
                  )}

                  {member.location && (
                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-500 font-medium">Location</span>
                      </div>
                      <span className="text-sm text-gray-900 font-medium">{member.location}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center py-1">
                    <div className="flex items-center">
                      <UserPlus className="w-4 h-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-500 font-medium">Member Since</span>
                    </div>
                    <span className="text-sm text-gray-900 font-medium">{new Date(member.joinedAt || member.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="flex justify-between items-center py-1">
                    <div className="flex items-center">
                      <CheckCircle className="w-4 h-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-500 font-medium">Status</span>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5"></div>
                      Active
                    </span>
                  </div>

                  <div className="pt-2">
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        className="flex-1 cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={() => handleViewMemberProfile(member)}
                      >
                        View Profile
                      </Button>
                      <Button 
                        className="flex-1 cursor-pointer bg-black hover:bg-gray-800 text-white transition-colors"
                        onClick={() => window.location.href = `/agency-member/messages?user=${member.clerkId}`}
                      >
                        Send Message
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      
      {/* Team Member Profile Details Slider */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[450px] h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
          showProfileDetailSlider ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedTeamMember && (
          <>
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">Team Member Details</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCloseProfileSlider} title="Close Panel">
                <X className="h-5 w-5 text-gray-500" />
              </Button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Member profile header */}
              <div className="text-center">
                <div className="inline-flex h-20 w-20 rounded-full overflow-hidden mb-4 bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-gray-200 shadow-sm">
                  <Image 
                    src={getAvatarUrl(selectedTeamMember.name || selectedTeamMember.email)} 
                    alt={selectedTeamMember.name || selectedTeamMember.email}
                    width={80}
                    height={80}
                    style={{ width: '100%', height: 'auto' }}
                    className="object-cover"
                    onError={(e) => {
                      // Fallback to first letter of name if image fails
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.parentElement!.innerHTML = `<div class="flex items-center justify-center w-full h-full text-xl font-semibold text-indigo-600">${(selectedTeamMember.name || selectedTeamMember.email).charAt(0)}</div>`;
                    }}
                  />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">{selectedTeamMember.name || selectedTeamMember.email}</h4>
                <span className="inline-flex px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                  Active
                </span>
              </div>

              {/* Contact Information */}
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-3">CONTACT INFORMATION</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Email</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{selectedTeamMember.email || 'No email'}</span>
                  </div>
                </div>
              </div>
              
              {/* Team Member Information */}
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-3">MEMBER INFORMATION</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Role</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{formatRole(selectedTeamMember.businessRole)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Date Joined</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{new Date(selectedTeamMember.createdAt || Date.now()).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Hash className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Member ID</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900 font-mono">{selectedTeamMember._id?.slice(-8) || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Current Work */}
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-3">CURRENT WORKLOAD</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Active Projects</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {assignedProjects ? assignedProjects.length : 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <ListTodo className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Pending Tasks</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {memberTasks ? memberTasks.filter(task => task.status === 'todo' || task.status === 'in_progress').length : 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CircleCheckBig className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">Availability Status</span>
                    </div>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      (assignedProjects && assignedProjects.length > 2) || (memberTasks && memberTasks.filter(task => task.status === 'todo' || task.status === 'in_progress').length > 5)
                        ? 'bg-yellow-100 text-yellow-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {(assignedProjects && assignedProjects.length > 2) || (memberTasks && memberTasks.filter(task => task.status === 'todo' || task.status === 'in_progress').length > 5)
                        ? 'Busy' 
                        : 'Available'
                      }
                    </span>
                  </div>
                </div>
              </div>

              {/* Project Assignments */}
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-3">PROJECT ASSIGNMENTS</h5>
                <div className="space-y-3">
                  {assignedProjects && assignedProjects.length > 0 ? (
                    assignedProjects.map((project: any) => (
                      <div key={project._id} className="py-2 px-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0">
                            <FolderOpen className="h-5 w-5 text-gray-500" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{project.title}</p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Status: <span className="capitalize">{project.status?.replace('_', ' ')}</span>
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-gray-500">
                                  {project.progress || 0}% complete
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-3 px-3 bg-gray-50 rounded-lg text-center">
                      <span className="text-sm text-gray-500">No active project assignments</span>
                      <p className="text-xs text-gray-400 mt-1">Ready for new project assignments</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Client Relationships */}
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-3">CLIENT RELATIONSHIPS</h5>
                <div className="space-y-3">
                  {memberClients && memberClients.length > 0 ? (
                    memberClients.slice(0, 3).map((client: any) => (
                      <div key={client.id} className="py-2 px-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0">
                            <User className="h-5 w-5 text-gray-500" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{client.name}</p>
                            <p className="text-xs text-gray-500">{client.email}</p>
                          </div>
                          <div className="text-xs text-gray-500">
                            {client.projectCount} project{client.projectCount !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-3 px-3 bg-gray-50 rounded-lg text-center">
                      <span className="text-sm text-gray-500">No client relationships</span>
                      <p className="text-xs text-gray-400 mt-1">Client relationships will appear as projects are assigned</p>
                    </div>
                  )}
                  {memberClients && memberClients.length > 3 && (
                    <div className="py-2 px-3 bg-gray-50 rounded-lg text-center">
                      <span className="text-xs text-gray-500">
                        +{memberClients.length - 3} more client{memberClients.length - 3 !== 1 ? 's' : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Button 
                  variant="outline"
                  onClick={() => {
                    alert('View shared projects functionality coming soon');
                  }}
                >
                  <Calendar className="h-4 w-4 mr-1" />
                  Projects
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    alert('Request collaboration functionality coming soon');
                  }}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Collaborate
                </Button>
              </div>
              <Button 
                className="w-full bg-black hover:bg-gray-800 text-white"
                onClick={() => window.location.href = `/agency-member/messages?user=${selectedTeamMember.clerkId}`}
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Message
              </Button>
            </div>
          </>
        )}
      </div>
      
      {/* Overlay for profile slider */}
      {showProfileDetailSlider && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => setShowProfileDetailSlider(false)}
        />
      )}
    </div>
  );
} 