"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Download, ChevronRight, Search, Plus, X } from "lucide-react";
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Define the team member type
interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  avatarSeed: string;
  projects: number;
  rating: number;
  completionRate: number;
}

// Team members data
const teamMembers: TeamMember[] = [
  {
    id: "1",
    name: "Ali Demir",
    role: "QA Engineer",
    email: "ali@mail.com",
    avatarSeed: "Ali-Demir",
    projects: 13,
    rating: 4.9,
    completionRate: 94
  },
  {
    id: "2",
    name: "Zeynep Öztürk",
    role: "UI/UX Designer",
    email: "zeynep@mail.com",
    avatarSeed: "Zeynep-Ozturk",
    projects: 11,
    rating: 4.4,
    completionRate: 86
  },
  {
    id: "3",
    name: "Ahmet Yılmaz",
    role: "Frontend Developer",
    email: "ahmet@mail.com",
    avatarSeed: "Ahmet-Yilmaz",
    projects: 9,
    rating: 4.1,
    completionRate: 79
  },
  {
    id: "4",
    name: "Sercan Yayla",
    role: "Backend Developer",
    email: "sercan@mail.com",
    avatarSeed: "Sercan-Yayla",
    projects: 7,
    rating: 4.3,
    completionRate: 82
  },
  {
    id: "5",
    name: "Yusuf Hilmi",
    role: "DevOps Engineer",
    email: "yusuf@mail.com",
    avatarSeed: "Yusuf-Hilmi",
    projects: 10,
    rating: 4.7,
    completionRate: 91
  },
  {
    id: "6",
    name: "Emre Kara",
    role: "Full Stack Developer",
    email: "emre@mail.com",
    avatarSeed: "Emre-Kara",
    projects: 12,
    rating: 4.5,
    completionRate: 88
  }
];

// Available roles for new team members
const availableRoles = [
  "UI/UX Designer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "QA Engineer",
  "DevOps Engineer",
  "Project Manager",
  "Product Manager",
  "Technical Writer"
];

// Team role types for filtering
type Role = "All" | "Designers" | "Developers" | "Managers";

export default function TeamPage() {
  const [filter, setFilter] = useState<Role>("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [teamMembersList, setTeamMembersList] = useState<TeamMember[]>(teamMembers);
  const [newMember, setNewMember] = useState({
    name: "",
    email: "",
    role: ""
  });
  const [formErrors, setFormErrors] = useState({
    name: "",
    email: "",
    role: ""
  });

  // Generate Dicebear avatar URL
  const getAvatarUrl = (seed: string) => {
    return `https://api.dicebear.com/7.x/micah/svg?seed=${encodeURIComponent(seed)}`;
  };

  // Download CSV of team members
  const downloadTeamCSV = () => {
    const header = "ID,Name,Role,Email,Projects,Rating,Completion Rate\n";
    const csv = filteredAndSearchedMembers.reduce((acc, member) => {
      return acc + `${member.id},"${member.name}","${member.role}","${member.email}",${member.projects},${member.rating},${member.completionRate}%\n`;
    }, header);
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'team-members.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Form validation
  const validateForm = () => {
    let valid = true;
    const errors = {
      name: "",
      email: "",
      role: ""
    };

    if (!newMember.name.trim()) {
      errors.name = "Name is required";
      valid = false;
    }

    if (!newMember.email.trim()) {
      errors.email = "Email is required";
      valid = false;
    } else if (!/^\S+@\S+\.\S+$/.test(newMember.email)) {
      errors.email = "Email is invalid";
      valid = false;
    }

    if (!newMember.role) {
      errors.role = "Role is required";
      valid = false;
    }

    setFormErrors(errors);
    return valid;
  };

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewMember({
      ...newMember,
      [name]: value
    });
  };

  // Handle role selection
  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setNewMember({
      ...newMember,
      role: e.target.value
    });
  };

  // Add new team member
  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    const avatarSeed = newMember.name.replace(/\s+/g, '-');
    const newTeamMember: TeamMember = {
      id: (teamMembersList.length + 1).toString(),
      name: newMember.name,
      role: newMember.role,
      email: newMember.email,
      avatarSeed,
      projects: 0, // New members start with 0 projects
      rating: 0, // New members don't have ratings yet
      completionRate: 0 // New members don't have completion rates yet
    };
    
    setTeamMembersList([...teamMembersList, newTeamMember]);
    setShowAddMemberModal(false);
    setNewMember({ name: "", email: "", role: "" });
  };

  // Filter and search team members
  const filteredAndSearchedMembers = teamMembersList
    .filter(member => {
      // Apply role filter
      if (filter === "All") return true;
      if (filter === "Designers") return member.role.includes("Designer");
      if (filter === "Developers") return member.role.includes("Developer") || member.role.includes("Engineer");
      if (filter === "Managers") return member.role.includes("Manager");
      return true;
    })
    .filter(member => {
      // Apply search filter
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        member.name.toLowerCase().includes(searchLower) ||
        member.role.toLowerCase().includes(searchLower) ||
        member.email.toLowerCase().includes(searchLower)
      );
    });

  return (
    <div className="p-6">
      {/* Add Team Member Modal */}
      {showAddMemberModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Add New Team Member</h2>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowAddMemberModal(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleAddMember}>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="Enter full name"
                    value={newMember.name}
                    onChange={handleInputChange}
                  />
                  {formErrors.name && (
                    <p className="text-sm text-red-500">{formErrors.name}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter email address"
                    value={newMember.email}
                    onChange={handleInputChange}
                  />
                  {formErrors.email && (
                    <p className="text-sm text-red-500">{formErrors.email}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <select
                    id="role"
                    name="role"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={newMember.role}
                    onChange={handleRoleChange}
                  >
                    <option value="" disabled>Select a role</option>
                    {availableRoles.map(role => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  {formErrors.role && (
                    <p className="text-sm text-red-500">{formErrors.role}</p>
                  )}
                </div>
                
                <div className="pt-4 flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAddMemberModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    Add Member
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Team Members</h1>
          <p className="text-muted-foreground text-sm">Manage your team members and their access</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-9 w-9"
              onClick={downloadTeamCSV}
              title="Download as CSV"
            >
              <Download className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-9 w-9 mr-2"
              onClick={() => window.location.reload()}
              title="Refresh list"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
          <Button 
            variant="default"
            onClick={() => setShowAddMemberModal(true)}
          >
            <Plus className="h-4 w-4 mr-2" /> Add Team Member
          </Button>
        </div>
      </div>

      {/* Search and filter row */}
      <div className="mb-6 flex flex-col md:flex-row justify-between gap-4">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search team members..."
            className="pl-9 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {/* Filter tabs */}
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

      {/* Team members grid */}
      {filteredAndSearchedMembers.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No team members found matching your criteria. Try adjusting your search or filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSearchedMembers.map((member) => (
            <Card key={member.id} className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 rounded-full overflow-hidden mr-3 bg-muted flex items-center justify-center">
                      <Image 
                        src={getAvatarUrl(member.avatarSeed)} 
                        alt={member.name}
                        width={48}
                        height={48}
                        style={{ width: '100%', height: 'auto' }}
                        className="object-cover"
                        onError={(e) => {
                          // Fallback to first letter of name if image fails
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          target.parentElement!.innerHTML = `<div class="flex items-center justify-center w-full h-full text-lg font-semibold">${member.name.charAt(0)}</div>`;
                        }}
                      />
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">{member.name}</h3>
                      <p className="text-sm text-muted-foreground">{member.role}</p>
                    </div>
                  </div>
                  <div className="relative">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => setShowActionMenu(showActionMenu === member.id ? null : member.id)}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    
                    {showActionMenu === member.id && (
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
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete ${member.name}?`)) {
                                setTeamMembersList(teamMembersList.filter(m => m.id !== member.id));
                              }
                              setShowActionMenu(null);
                            }}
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
                    <span className="text-sm">{member.email}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Projects</span>
                    <span className="text-sm">{member.projects}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Rating</span>
                    <span className="text-sm">{member.rating || "N/A"}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Completion Rate</span>
                    <span className="text-sm">{member.completionRate}%</span>
                  </div>

                  {/* Circular progress indicator */}
                  <div className="flex justify-center mt-4 mb-4">
                    <div className="relative w-24 h-24">
                      {/* Background circle */}
                      <svg className="w-full h-full" viewBox="0 0 100 100">
                        <circle
                          className="text-muted-foreground/20"
                          strokeWidth="8"
                          stroke="currentColor"
                          fill="transparent"
                          r="40"
                          cx="50"
                          cy="50"
                        />
                        {/* Progress circle */}
                        <circle
                          className="text-gray-600"
                          strokeWidth="8"
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="transparent"
                          r="40"
                          cx="50"
                          cy="50"
                          strokeDasharray={`${2 * Math.PI * 40}`}
                          strokeDashoffset={`${2 * Math.PI * 40 * (1 - member.completionRate / 100)}`}
                          transform="rotate(-90 50 50)"
                        />
                      </svg>
                      {/* Percentage text */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-sm font-medium">{member.completionRate}%</span>
                      </div>
                    </div>
                  </div>

                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => alert(`View ${member.name}'s profile`)}
                  >
                    View Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
} 