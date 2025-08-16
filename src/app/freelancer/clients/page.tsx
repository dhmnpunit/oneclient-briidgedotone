"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Download, 
  Filter, 
  ChevronDown,
  X,
  MoreHorizontal,
  Eye,
  Edit,
  PlusCircle,
  Trash2
} from "lucide-react";
import { 
  UserIcon,
  ShieldCheckIcon,
  CurrencyDollarIcon
} from "@heroicons/react/24/outline";
import Avatar from "boring-avatars";
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { ClientInvitationForm } from "@/components/clients";

// Define client data structure
interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: "Active" | "Inactive" | "Pending" | "Lead";
  projects: number;
  joinedDate: string;
  avatar: string;
  avatarColors: string[];
  isPendingInvitation?: boolean;
  invitationId?: string;
  personalMessage?: string;
}

// Mock data removed - now using real Convex data

// Renamed function to FreelancerClientsPage
export default function FreelancerClientsPage() {
  const { user } = useUser();
  
  // Get clients specifically for this freelancer
  const freelancerClients = useQuery(
    api.clients.getFreelancerClients,
    user?.id ? { freelancerId: user.id } : "skip"
  ) || [];

  // Get pending client invitations
  const pendingInvitations = useQuery(
    api.clientInvitations.getPendingInvitations,
    user?.id ? { inviterUserId: user.id } : "skip"
  );
  
  const [statusFilter, setStatusFilter] = useState("All");
  const [clientDetailPanelOpen, setClientDetailPanelOpen] = useState(false);
  const [inviteClientPanelOpen, setInviteClientPanelOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientsData, setClientsData] = useState<Client[]>([]);
  
  // Define a set of color palettes for avatars
  const avatarColorPalettes = [
    ["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"],
    ["#A0B9C6", "#7A9CA5", "#6C7E8E", "#4B5A72", "#324267"],
    ["#F5BB9C", "#EE9480", "#EB6877", "#D83F87", "#A91CF0"],
    ["#5E7CE2", "#72A1ED", "#7CCAED", "#92F2DA", "#B8F7D4"],
    ["#6FD08C", "#A2E665", "#CAF7CE", "#E2F6D3", "#F9F7D3"]
  ];

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Sync freelancer client data with local state
  useEffect(() => {
    if (freelancerClients.length > 0) {
      const convertedClients: Client[] = freelancerClients.map((client, index) => ({
        id: client.clerkId,
        name: client.name,
        email: client.email,
        phone: client.phone,
        status: (client.status.charAt(0).toUpperCase() + client.status.slice(1)) as "Active" | "Inactive" | "Pending" | "Lead",
        projects: client.projects, // Real project count from database
        joinedDate: client.joinedDate,
        avatar: `https://api.dicebear.com/6.x/lorelei/svg?seed=${client.name}`,
        avatarColors: avatarColorPalettes[index % avatarColorPalettes.length]
      }));
      
      setClientsData(convertedClients);
    }
  }, [freelancerClients]);

  // Combine existing clients with pending invitations (avoiding duplicates)
  const allClientsData = useMemo(() => {
    const existingClients = [...clientsData];
    
    // Add pending invitations as "Pending" clients, but only if they don't already exist as client records
    if (pendingInvitations) {
      // Get emails of existing client records to avoid duplicates
      const existingClientEmails = new Set(existingClients.map(client => client.email));
      
      // Filter out invitations that already have corresponding client records
      const uniquePendingInvitations = pendingInvitations.filter(invitation => 
        !existingClientEmails.has(invitation.email)
      );
      
      const pendingClients: Client[] = uniquePendingInvitations.map((invitation) => ({
        id: `invitation-${invitation._id}`,
        name: invitation.name || invitation.email.split('@')[0] || 'Unknown',
        email: invitation.email,
        phone: invitation.phone || 'Not provided',
        status: 'Pending' as const,
        projects: 0,
        joinedDate: new Date(invitation.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        avatar: `https://api.dicebear.com/6.x/lorelei/svg?seed=${invitation.email}`,
        avatarColors: ["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"],
        isPendingInvitation: true,
        invitationId: invitation._id,
        personalMessage: invitation.personalMessage,
      }));
      
      return [...existingClients, ...pendingClients];
    }
    
    return existingClients;
  }, [clientsData, pendingInvitations]);

  // Calculate freelancer-focused stats
  const totalClients = allClientsData.length;
  const activeClients = allClientsData.filter(c => c.status === 'Active').length;
  const totalLeads = allClientsData.filter(c => c.status === 'Lead').length;
  const pendingClients = allClientsData.filter(c => c.status === 'Pending').length;

  // Get total revenue from completed projects
  const totalRevenue = useQuery(
    api.projects.getTotalRevenue,
    user?.id ? { ownerId: user.id } : "skip"
  ) || 0;

  // Filter clients based on search term and status
  const filteredClients = allClientsData.filter(client => {
    const matchesStatus = statusFilter === "All" || client.status === statusFilter;
    
    return matchesStatus;
  });

  // Handler functions for client interactions
  const handleViewClientDetail = (client: Client) => {
    setSelectedClient(client);
    setClientDetailPanelOpen(true);
  };

  const handleEditClient = (client: Client) => {
    // Placeholder function for handling client editing
    console.log("Edit client:", client.id);
  };


  const handleDeleteClient = (client: Client) => {
    if (confirm(`Are you sure you want to delete ${client.name}?`)) {
      setClientsData(prev => prev.filter(c => c.id !== client.id));
    }
  };

  const handleInvitationSuccess = () => {
    // Callback for when invitation is sent successfully
    // The freelancer clients list will automatically refresh via Convex query
    setInviteClientPanelOpen(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Only close if we clicked outside any dropdown button or menu
      if (activeDropdown && 
          !(event.target as Element).closest('.dropdown-menu') && 
          !(event.target as Element).closest('.dropdown-trigger')) {
        setActiveDropdown(null);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeDropdown]);
  
  return (
    <div className="p-6 bg-[#EFEFEF] min-h-screen">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-500 mt-1">Manage your clients and their projects</p>
        </div>
        <div className="flex space-x-2 items-center">
          <div className="relative">
            <Button 
              variant="outline" 
              className="border border-gray-300 bg-white text-gray-700 flex items-center h-10 px-4"
              onClick={(e) => {
                const dropdown = e.currentTarget.nextElementSibling;
                if (dropdown) {
                  dropdown.classList.toggle('hidden');
                }
              }}
            >
              <Filter className="h-4 w-4 mr-2" />
              Status: {statusFilter}
              <ChevronDown className="h-4 w-4 ml-2" />
            </Button>
            <div className="absolute top-full mt-1 z-10 bg-white border border-gray-200 rounded-md shadow-lg py-1 hidden">
              {["All", "Active", "Inactive", "Pending", "Lead"].map((status) => (
                <div
                  key={status}
                  className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer"
                  onClick={() => {
                    setStatusFilter(status);
                    // Hide dropdown after selection
                    const dropdown = document.querySelector('.absolute.top-full');
                    if (dropdown) dropdown.classList.add('hidden');
                  }}
                >
                  {status}
                </div>
              ))}
            </div>
          </div>
          <Button variant="outline" className="border border-gray-300 bg-white text-gray-700 h-10 px-4">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button 
            className="bg-black hover:bg-gray-800 text-white h-10 px-4"
            onClick={() => setInviteClientPanelOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" /> Invite Client
          </Button>
        </div>
      </div>

      {/* Stats and table container */}
      <div className="mb-6">
        {/* Quick Stats - Adjusted some cards for freelancer context */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Total Clients</p>
                <p className="text-2xl font-medium text-[#333333]">{totalClients}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <UserIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100">Total clients</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Active Clients</p>
                <p className="text-2xl font-medium text-[#333333]">{activeClients}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <ShieldCheckIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070] space-x-2">
              <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100">{activeClients} active</span>
              <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100">{totalLeads} leads</span>
            </div>
          </div>
          
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Total Revenue</p>
                <p className="text-2xl font-medium text-[#333333]">${totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <CurrencyDollarIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-full border border-amber-100">From {totalClients} clients</span>
            </div>
          </div>

          {/* Added Placeholder Card - Can be replaced with relevant freelancer stat */}
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Avg. Project Value</p>
                <p className="text-2xl font-medium text-[#333333]">
                  ${activeClients > 0 ? (totalRevenue / activeClients).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '0'}
                </p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <CurrencyDollarIcon className="w-6 h-6 text-[#333333]" /> 
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full border border-indigo-100">Across all clients</span>
            </div>
          </div>

        </div>

        {/* Clients Table */}
        <div className="bg-white rounded-lg border border-[#E0E0E0] overflow-hidden mb-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-[#F9F9F9]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">Projects</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">Joined</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">Status</th>
                <th className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredClients.map(client => {
                return (
                  <tr key={client.id} className="hover:bg-[#F9F9F9] cursor-pointer" onClick={() => handleViewClientDetail(client)}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full overflow-hidden mr-3">
                          <Avatar 
                            name={client.name}
                            variant="beam"
                            colors={client.avatarColors}
                            size={40}
                          />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-[#333333]">{client.name}</div>
                          <div className="text-xs text-[#707070]">{client.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">{client.projects}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">{client.joinedDate}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        client.status === 'Active' 
                          ? 'bg-green-100 text-green-800' 
                          : client.status === 'Pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : client.status === 'Lead'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {client.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="relative">
                        <button 
                          className="text-gray-500 hover:text-gray-700 dropdown-trigger"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdown(activeDropdown === client.id ? null : client.id);
                          }}
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                        
                        {activeDropdown === client.id && (
                          <div 
                            className="absolute right-0 mt-1 bg-white border border-[#E0E0E0] rounded-md shadow-lg py-1 z-10 w-48 dropdown-menu"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left flex items-center"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewClientDetail(client);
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
                                handleEditClient(client);
                                setActiveDropdown(null);
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2 text-gray-500" />
                              <span>Edit Client</span>
                            </button>
                            
                            <div className="border-t border-gray-100 my-1"></div>
                            
                            <button
                              className="px-4 py-2 text-sm text-green-600 hover:bg-gray-50 w-full text-left flex items-center"
                              onClick={(e) => {
                                e.stopPropagation();
                                // Add project functionality would go here
                                console.log('Add project for', client.id);
                                setActiveDropdown(null);
                              }}
                            >
                              <PlusCircle className="h-4 w-4 mr-2 text-green-500" />
                              <span>Add Project</span>
                            </button>
                            
                            <div className="border-t border-gray-100 my-1"></div>
                            
                            {client.isPendingInvitation ? (
                              <button
                                className="px-4 py-2 text-sm text-red-600 hover:bg-gray-50 w-full text-left flex items-center"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (client.invitationId && confirm(`Cancel invitation for ${client.email}?`)) {
                                    try {
                                      // Cancel invitation via API
                                      await fetch('/api/invitations/client/cancel', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ invitationId: client.invitationId }),
                                      });
                                      // The invitation will be removed from the list automatically
                                    } catch (error) {
                                      console.error('Failed to cancel invitation:', error);
                                    }
                                  }
                                  setActiveDropdown(null);
                                }}
                              >
                                <X className="h-4 w-4 mr-2 text-red-500" />
                                <span>Cancel Invitation</span>
                              </button>
                            ) : (
                              <button
                                className="px-4 py-2 text-sm text-red-600 hover:bg-gray-50 w-full text-left flex items-center"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteClient(client);
                                  setActiveDropdown(null);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2 text-red-500" />
                                <span>Delete Client</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Empty state */}
        {filteredClients.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No clients found matching your search criteria.</p>
          </div>
        )}
      </div>


      {/* Client Details Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[450px] h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
          clientDetailPanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedClient && (
          <>
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">Client Details</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setClientDetailPanelOpen(false)} title="Close Panel">
                <X className="h-5 w-5 text-gray-500" />
              </Button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Client profile header */}
              <div className="text-center">
                <div className="inline-flex h-20 w-20 rounded-full overflow-hidden mb-4 bg-gray-50 border-2 border-gray-200 shadow-sm">
                  <Avatar 
                    name={selectedClient.name}
                    variant="beam"
                    colors={selectedClient.avatarColors}
                    size={80}
                  />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">{selectedClient.name}</h4>
                <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${
                  selectedClient.status === 'Active' 
                    ? 'bg-green-100 text-green-700' 
                    : selectedClient.status === 'Pending'
                    ? 'bg-yellow-100 text-yellow-700'
                    : selectedClient.status === 'Lead'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {selectedClient.status}
                </span>
              </div>

              {/* Contact Information */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Contact Information</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Email</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.email}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Phone</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.phone}</span>
                  </div>
                </div>
              </div>
              
              {/* Client Information */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Client Information</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Full Name</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.name}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Date Joined</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.joinedDate}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Active Projects</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.projects}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3">
              <Button variant="outline" className="w-full">
                View Projects
              </Button>
              
              <Button 
                className="w-full"
                onClick={() => {
                  handleEditClient(selectedClient);
                  setClientDetailPanelOpen(false);
                }}
              >
                Edit Client
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Client Invitation Form */}
      <ClientInvitationForm
        isOpen={inviteClientPanelOpen}
        onClose={() => setInviteClientPanelOpen(false)}
        onSuccess={handleInvitationSuccess}
      />

      {/* Overlay for client details panel */}
      {clientDetailPanelOpen && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => setClientDetailPanelOpen(false)}
        />
      )}
    </div>
  );
} 