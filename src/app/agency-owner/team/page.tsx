"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MoreHorizontal, Plus, X, Briefcase, Mail, Clock, Award, Calendar, Download } from "lucide-react";
import { cn } from '@/lib/utils';
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { InvitationForm, PendingInvitations } from '@/components/invitations';
import { useUser } from "@clerk/nextjs";
import { AgencyBillingInfo } from '@/components/AgencyBillingInfo';
import { BillingPreview } from '@/components/BillingPreview';
import { RemoveMemberModal } from '@/components/RemoveMemberModal';

// Define the team member type to match Convex data structure
interface TeamMember {
  _id: string;
  name?: string;
  businessRole?: string;
  email?: string;
  avatar?: string;
  clerkId: string;
  agencyId?: string;
  createdAt?: number;
  updatedAt?: number;
}

// Team members will be loaded from Convex via agencyMembers query

// Available roles for new team members - Commented out as unused
// const availableRoles = [
//   "UI/UX Designer",
//   "Frontend Developer",
//   "Backend Developer",
//   "Full Stack Developer",
//   "QA Engineer",
//   "DevOps Engineer",
//   "Project Manager",
//   "Product Manager",
//   "Technical Writer"
// ];

// Team role types for filtering
type Role = "All" | "Designers" | "Developers" | "Managers";

export default function TeamPage() {
  const { isLoaded } = useUser();
  const currentUser = useQuery(api.users.getCurrentUser);
  const agencyMembers = useQuery(
    api.customAgencies.getCustomAgencyMembers,
    currentUser?.customAgencyId ? { agencyId: currentUser.customAgencyId } : "skip"
  );

  const [filter, setFilter] = useState<Role>("All");
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null);
  const [showInvitationForm, setShowInvitationForm] = useState(false);
  const [showProfileDetailSlider, setShowProfileDetailSlider] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<TeamMember | null>(null);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);

  // Generate Dicebear avatar URL - Commented out as unused
  // const getAvatarUrl = (seed: string) => {
  //   return `https://api.dicebear.com/7.x/micah/svg?seed=${encodeURIComponent(seed)}`;
  // };


  // Filter team members using real Convex data
  const filteredTeamMembers = (agencyMembers || [])
    .filter(member => {
      // Apply role filter - Note: using businessRole field from Convex
      if (filter === "All") return true;
      if (filter === "Designers") return member.businessRole?.includes("Designer") || false;
      if (filter === "Developers") return member.businessRole?.includes("Developer") || member.businessRole?.includes("Engineer") || false;
      if (filter === "Managers") return member.businessRole?.includes("Manager") || false;
      return true;
    });

  // Add a new function to handle opening the team member profile details slider
  const handleViewMemberProfile = (member: TeamMember) => {
    setSelectedTeamMember(member);
    setShowProfileDetailSlider(true);
  };

  // Add a function to close the profile details slider
  const handleCloseProfileSlider = () => {
    setShowProfileDetailSlider(false);
  };

  // Handle remove member
  const handleRemoveMember = (member: TeamMember) => {
    setMemberToRemove(member);
    setShowRemoveModal(true);
    setShowActionMenu(null);
  };

  const confirmRemoveMember = () => {
    if (memberToRemove) {
      // TODO: Implement actual member removal via Convex mutation
      alert(`Member ${memberToRemove.name} removal functionality will be implemented soon`);
      setShowRemoveModal(false);
      setMemberToRemove(null);
    }
  };

  const cancelRemoveMember = () => {
    setShowRemoveModal(false);
    setMemberToRemove(null);
  };

  // Show loading state while data is being fetched
  if (!isLoaded || !currentUser) {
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
          <h1 className="text-2xl font-bold">Team Members</h1>
          <p className="text-muted-foreground text-sm">Manage your team members and their access</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="default"
            onClick={() => setShowInvitationForm(true)}
          >
            <Plus className="h-4 w-4 mr-2" /> Add Team Member
          </Button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="mb-6 flex flex-col md:flex-row justify-between gap-4">
        <div className="border-b w-full md:w-auto">
          <div className="flex -mb-px">
            {(["All", "Designers", "Developers", "Managers"] as Role[]).map((role) => (
              <button
                key={role}
                onClick={() => setFilter(role)}
                className={cn(
                  "py-2 px-4 text-sm font-medium transition-colors",
                  filter === role
                    ? "border-b-2 border-primary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Agency Billing Info */}
      <AgencyBillingInfo />

      {/* Pending Invitations */}
      <PendingInvitations />

      {/* Team members grid */}
      {filteredTeamMembers.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No team members found matching your criteria. Try adjusting your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeamMembers.map((member) => (
            <Card key={member._id} className="overflow-hidden">
              <CardContent>
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 rounded-full overflow-hidden mr-3 bg-muted flex items-center justify-center">
                      {member.avatar && member.avatar.trim() && member.avatar.startsWith('http') ? (
                        <img 
                          src={member.avatar} 
                          alt={member.name || 'Team Member'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            target.parentElement!.innerHTML = `<div class="flex items-center justify-center w-full h-full text-lg font-semibold">${(member.name || 'U').charAt(0)}</div>`;
                          }}
                        />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full text-lg font-semibold">
                          {(member.name || 'U').charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">{member.name || 'Unnamed User'}</h3>
                      <p className="text-sm text-muted-foreground">{member.businessRole || 'Team Member'}</p>
                    </div>
                  </div>
                  <div className="relative">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => setShowActionMenu(showActionMenu === member._id ? null : member._id)}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    
                    {showActionMenu === member._id && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                        <div className="py-1">
                          <button 
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            onClick={() => {
                              alert(`Edit ${member.name}`);
                              setShowActionMenu(null);
                            }}
                          >
                            Edit
                          </button>
                          <button 
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            onClick={() => handleRemoveMember(member)}
                          >
                            Delete
                          </button>
                          <button 
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            onClick={() => {
                              alert(`Change role for ${member.name}`);
                              setShowActionMenu(null);
                            }}
                          >
                            Change role
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Email</span>
                    <span className="text-sm">{member.email || 'No email'}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Role</span>
                    <span className="text-sm">{member.businessRole || 'Team Member'}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Joined</span>
                    <span className="text-sm">{new Date(member.createdAt || Date.now()).toLocaleDateString()}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <span className="text-sm text-green-600">Active</span>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleViewMemberProfile(member)}
                    >
                      View Profile
                    </Button>
                    <Button 
                      variant="secondary" 
                      className="flex-1"
                      onClick={() => window.location.href = `/agency-owner/messages?user=${member._id}`}
                    >
                      Send Message
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Invitation Form */}
      <InvitationForm 
        isOpen={showInvitationForm}
        onClose={() => setShowInvitationForm(false)}
      />

      {/* Remove Member Modal */}
      <RemoveMemberModal
        isOpen={showRemoveModal}
        memberName={memberToRemove?.name || 'this member'}
        onConfirm={confirmRemoveMember}
        onCancel={cancelRemoveMember}
      />
      
      {/* Team Member Profile Details Slider */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[500px] h-full bg-[#EFEFEF] shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
          showProfileDetailSlider ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedTeamMember && (
          <div className="p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Team Member Profile</h2>
              <button onClick={handleCloseProfileSlider} className="text-gray-500 hover:text-gray-700">
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {/* Member profile header */}
              <div className="flex flex-col items-center mb-6">
                <div className="h-24 w-24 rounded-full overflow-hidden mb-4 bg-white flex items-center justify-center border border-gray-200">
                  {selectedTeamMember.avatar && selectedTeamMember.avatar.trim() && selectedTeamMember.avatar.startsWith('http') ? (
                    <img 
                      src={selectedTeamMember.avatar} 
                      alt={selectedTeamMember.name || 'Team Member'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.parentElement!.innerHTML = `<div class="flex items-center justify-center w-full h-full text-lg font-semibold">${(selectedTeamMember.name || 'U').charAt(0)}</div>`;
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-center w-full h-full text-2xl font-semibold">
                      {(selectedTeamMember.name || 'U').charAt(0)}
                    </div>
                  )}
                </div>
                <h3 className="text-xl font-bold text-gray-900">{selectedTeamMember.name || 'Team Member'}</h3>
                <p className="text-sm text-gray-500 mb-2">{selectedTeamMember.businessRole || 'Team Member'}</p>
                
                {/* Status badge */}
                <div className="mb-3">
                  <span className="px-3 py-1 text-sm rounded-full bg-green-100 text-green-800 font-medium">
                    Active
                  </span>
                </div>
                
                <div className="flex items-center space-x-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-lg text-gray-300">
                      ★
                    </span>
                  ))}
                  <span className="text-sm text-gray-700 ml-1">(New Member)</span>
                </div>
              </div>
              
              {/* Tabbed content */}
              <Tabs defaultValue="info" className="w-full">
                <TabsList className="grid grid-cols-3 mb-4">
                  <TabsTrigger value="info" className="text-xs py-2">Basic Info</TabsTrigger>
                  <TabsTrigger value="performance" className="text-xs py-2">Performance</TabsTrigger>
                  <TabsTrigger value="projects" className="text-xs py-2">Projects</TabsTrigger>
                </TabsList>
                
                {/* Basic Info Tab */}
                <TabsContent value="info" className="space-y-4">
                  {/* Personal Information */}
                  <div className="bg-white rounded-lg p-4 border border-[#E0E0E0]">
                    <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                      <Briefcase className="h-4 w-4 mr-2 text-gray-500" />
                      Basic Information
                    </h4>
                    
                    <div className="divide-y divide-gray-100">
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Full Name</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.name}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Position</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.businessRole || 'Team Member'}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Department</span>
                        <span className="w-2/3 text-sm font-medium">
                          {selectedTeamMember.businessRole?.includes("Developer") || selectedTeamMember.businessRole?.includes("Engineer") 
                            ? "Engineering" 
                            : selectedTeamMember.businessRole?.includes("Designer") 
                              ? "Design" 
                              : "Operations"}
                        </span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Join Date</span>
                        <span className="w-2/3 text-sm font-medium">January 15, 2023</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Status</span>
                        <span className="w-2/3 text-sm font-medium">Full-time</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Employee ID</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember._id?.slice(-8) || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Contact Information */}
                  <div className="bg-white rounded-lg p-4 border border-[#E0E0E0]">
                    <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                      <Mail className="h-4 w-4 mr-2 text-gray-500" />
                      Contact Information
                    </h4>
                    
                    <div className="divide-y divide-gray-100">
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Email</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.email}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Phone</span>
                        <span className="w-2/3 text-sm font-medium">+90 555 123 4567</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Slack</span>
                        <span className="w-2/3 text-sm font-medium">@{selectedTeamMember.name.split(' ')[0].toLowerCase()}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Location</span>
                        <span className="w-2/3 text-sm font-medium">Istanbul, Turkey</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Availability */}
                  <div className="bg-white rounded-lg p-4 border border-[#E0E0E0]">
                    <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                      <Clock className="h-4 w-4 mr-2 text-gray-500" />
                      Availability & Schedule
                    </h4>
                    
                    <div className="divide-y divide-gray-100">
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Status</span>
                        <span className="w-2/3">
                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">Available</span>
                        </span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Work Hours</span>
                        <span className="w-2/3 text-sm font-medium">9:00 AM - 6:00 PM (GMT+3)</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Time Zone</span>
                        <span className="w-2/3 text-sm font-medium">Istanbul (GMT+3)</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Next Time Off</span>
                        <span className="w-2/3 text-sm font-medium">No scheduled time off</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Capacity</span>
                        <span className="w-2/3 text-sm font-medium">Available</span>
                      </div>
                    </div>
                    
                    {/* Weekly availability visualization */}
                    <div className="mt-3">
                      <h5 className="text-xs font-medium text-gray-500 mb-2">Weekly Availability</h5>
                      <div className="grid grid-cols-5 gap-1 text-center">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => (
                          <div key={day} className="text-xs">
                            <div className="mb-1 font-medium">{day}</div>
                            <div className="h-6 bg-green-100 text-green-800 rounded text-[10px] flex items-center justify-center">
                              Available
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </TabsContent>
                
                {/* Performance Tab */}
                <TabsContent value="performance" className="space-y-4">
                  {/* Performance Metrics */}
                  <div className="bg-white rounded-lg p-4 border border-[#E0E0E0]">
                    <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                      <Award className="h-4 w-4 mr-2 text-gray-500" />
                      Performance Metrics
                    </h4>
                    
                    <div className="divide-y divide-gray-100">
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Active Projects</span>
                        <span className="w-2/3 text-sm font-medium">0</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Rating</span>
                        <span className="w-2/3 text-sm font-medium">New Member</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Status</span>
                        <span className="w-2/3 text-sm font-medium">Active</span>
                      </div>
                    </div>
                    
                    {/* Performance Chart - Simplified version */}
                    <div className="mt-4">
                      <h5 className="text-xs font-medium text-gray-500 mb-2">Monthly Task Completion</h5>
                      <div className="h-[100px] flex items-end space-x-2">
                        {[65, 80, 45, 90, 75, 60].map((height, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center">
                            <div
                              className="w-full bg-blue-500 rounded-t"
                              style={{ height: `${height}%` }}
                            ></div>
                            <span className="text-xs mt-1">{['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][i]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Skills Assessment Visualization */}
                    <div className="mt-5">
                      <h5 className="text-xs font-medium text-gray-500 mb-3">Skills Assessment</h5>
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span>Technical Skills</span>
                            <span>85%</span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500" style={{ width: '85%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span>Communication</span>
                            <span>90%</span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500" style={{ width: '90%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span>Problem Solving</span>
                            <span>78%</span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500" style={{ width: '78%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
                
                {/* Projects Tab */}
                <TabsContent value="projects" className="space-y-4">
                  {/* Projects Assignments */}
                  <div className="bg-white rounded-lg p-4 border border-[#E0E0E0]">
                    <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                      <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                      Project Assignments
                    </h4>
                    
                    <div className="space-y-3">
                      {/* Show placeholder message for new members */}
                      <div className="text-center py-8">
                        <p className="text-sm text-gray-500">No projects assigned yet</p>
                        <p className="text-xs text-gray-400 mt-1">Projects will appear here once assigned</p>
                      </div>
                      
                      {/* This section will be populated when project assignment is implemented */}
                      {[].map((_, i) => (
                        <div key={i} className="p-3 border border-gray-100 rounded-md hover:bg-gray-50">
                          <div className="flex justify-between items-start">
                            <div>
                              <h5 className="text-sm font-medium">Project {i + 1}</h5>
                              <p className="text-xs text-gray-500">Client: Example Client {i + 1}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                Role: {
                                  ["Lead Developer", "UI Designer", "QA Engineer"][i] || selectedTeamMember.role
                                }
                              </p>
                            </div>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              ['bg-blue-100 text-blue-800', 'bg-green-100 text-green-800', 'bg-amber-100 text-amber-800'][i]
                            }`}>
                              {['In Progress', 'Completed', 'On Hold'][i]}
                            </span>
                          </div>
                          <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1">
                              <span>Progress</span>
                              <span>{[75, 100, 40][i]}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${['bg-blue-500', 'bg-green-500', 'bg-amber-500'][i]}`}
                                style={{ width: `${[75, 100, 40][i]}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
            
            {/* Action buttons */}
            <div className="mt-6 space-y-3">
              <div className="flex gap-2">
                <Button className="flex-1 bg-black hover:bg-gray-800 text-white h-10">
                  Assign to Project
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1 h-10"
                  onClick={() => window.location.href = `/agency-owner/messages?user=${selectedTeamMember._id}`}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Message
                </Button>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1 h-10"
                  onClick={() => {
                    alert("Edit team member functionality would go here");
                    handleCloseProfileSlider();
                  }}
                >
                  Edit Profile
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1 h-10"
                  onClick={() => {
                    alert("Download profile as PDF functionality would go here");
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Overlay for sliders */}
      {showProfileDetailSlider && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => {
            if (showProfileDetailSlider) setShowProfileDetailSlider(false);
          }}
        />
      )}
    </div>
  );
} 