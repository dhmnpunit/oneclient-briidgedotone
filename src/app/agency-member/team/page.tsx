"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Mail, Calendar, Briefcase, Award, Clock, User, AtSign, CheckCircle, UserPlus, MapPin, Building } from "lucide-react";
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";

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
                  <Image 
                    src={getAvatarUrl(selectedTeamMember.name || selectedTeamMember.email)} 
                    alt={selectedTeamMember.name || selectedTeamMember.email}
                    width={96}
                    height={96}
                    style={{ width: '100%', height: 'auto' }}
                    className="object-cover"
                    onError={(e) => {
                      // Fallback to first letter of name if image fails
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.parentElement!.innerHTML = `<div class="flex items-center justify-center w-full h-full text-lg font-semibold">${(selectedTeamMember.name || selectedTeamMember.email).charAt(0)}</div>`;
                    }}
                  />
                </div>
                <h3 className="text-xl font-bold text-gray-900">{selectedTeamMember.name || selectedTeamMember.email}</h3>
                <p className="text-sm text-gray-500 mb-2">{selectedTeamMember.jobTitle || selectedTeamMember.businessRole}</p>
                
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
                  <span className="text-sm text-gray-700 ml-1">(Rating not available)</span>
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
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.name || selectedTeamMember.email}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Position</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.jobTitle || selectedTeamMember.businessRole}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Department</span>
                        <span className="w-2/3 text-sm font-medium">
                          {(selectedTeamMember.jobTitle || selectedTeamMember.businessRole || "").includes("Developer") || 
                           (selectedTeamMember.jobTitle || selectedTeamMember.businessRole || "").includes("Engineer") 
                            ? "Engineering" 
                            : (selectedTeamMember.jobTitle || selectedTeamMember.businessRole || "").includes("Designer") 
                              ? "Design" 
                              : "Operations"}
                        </span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Join Date</span>
                        <span className="w-2/3 text-sm font-medium">{new Date(selectedTeamMember.joinedAt || selectedTeamMember.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Status</span>
                        <span className="w-2/3 text-sm font-medium">Full-time</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Employee ID</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.clerkId}</span>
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
                      {selectedTeamMember.phone && (
                        <div className="py-2 flex">
                          <span className="w-1/3 text-sm text-gray-500">Phone</span>
                          <span className="w-2/3 text-sm font-medium">{selectedTeamMember.phone}</span>
                        </div>
                      )}
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Slack</span>
                        <span className="w-2/3 text-sm font-medium">@{(selectedTeamMember.name || selectedTeamMember.email).split(' ')[0].toLowerCase()}</span>
                      </div>
                      {selectedTeamMember.location && (
                        <div className="py-2 flex">
                          <span className="w-1/3 text-sm text-gray-500">Location</span>
                          <span className="w-2/3 text-sm font-medium">{selectedTeamMember.location}</span>
                        </div>
                      )}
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
                        <span className="w-2/3 text-sm font-medium">
                          Available for new assignments
                        </span>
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
                        <span className="w-1/3 text-sm text-gray-500">Status</span>
                        <span className="w-2/3 text-sm font-medium">Active Team Member</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Role</span>
                        <span className="w-2/3 text-sm font-medium">{selectedTeamMember.jobTitle || selectedTeamMember.businessRole}</span>
                      </div>
                      <div className="py-2 flex">
                        <span className="w-1/3 text-sm text-gray-500">Department</span>
                        <span className="w-2/3 text-sm font-medium">
                          {(selectedTeamMember.jobTitle || selectedTeamMember.businessRole || "").includes("Developer") || 
                           (selectedTeamMember.jobTitle || selectedTeamMember.businessRole || "").includes("Engineer") 
                            ? "Engineering" 
                            : (selectedTeamMember.jobTitle || selectedTeamMember.businessRole || "").includes("Designer") 
                              ? "Design" 
                              : "Operations"}
                        </span>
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
                      <p className="text-sm text-gray-500 text-center py-4">
                        Project assignments are managed by agency owners.
                        <br />
                        Contact your agency owner to view project details.
                      </p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
            
            {/* Action buttons - View only for agency members */}
            <div className="mt-6">
              <Button 
                variant="outline" 
                className="w-full h-10 cursor-pointer"
                onClick={() => window.location.href = `/agency-member/messages?user=${selectedTeamMember.clerkId}`}
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Message
              </Button>
            </div>
          </div>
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