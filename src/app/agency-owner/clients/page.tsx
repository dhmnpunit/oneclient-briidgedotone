"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  UserGroupIcon,
  CurrencyDollarIcon
} from "@heroicons/react/24/outline";
import Avatar from "boring-avatars";
import { ClientInvitationForm } from "@/components/clients";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";

// Define client data structure
interface Client {
  id: string;
  _id?: string; // Convex document ID
  name: string;
  email: string;
  phone: string;
  status: "Active" | "Inactive" | "Pending";
  projects: number;
  joinedDate: string;
  avatar: string;
  avatarColors: string[];
  isPendingInvitation?: boolean;
  invitationId?: string;
  personalMessage?: string;
}


export default function ClientsPage() {
  const { user } = useUser();
  const [statusFilter, setStatusFilter] = useState("All");
  const [clientDetailPanelOpen, setClientDetailPanelOpen] = useState(false);
  const [inviteClientPanelOpen, setInviteClientPanelOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  // Get actual clients from database
  const clientsData = useQuery(
    api.clients.getAgencyClients,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];
  
  // Get pending client invitations
  const pendingInvitations = useQuery(
    api.clientInvitations.getPendingInvitations,
    user?.id ? { inviterUserId: user.id } : "skip"
  );

  // Get current user and agency members for proper team member count
  const currentUser = useQuery(api.users.getCurrentUser);
  const agencyMembers = useQuery(
    api.agencies.getAgencyMembers,
    currentUser?.agencyId ? { agencyId: currentUser.agencyId } : "skip"
  );

  // Get total revenue from completed projects
  const totalRevenue = useQuery(
    api.projects.getTotalRevenue,
    user?.id ? { ownerId: user.id } : "skip"
  ) || 0;

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Combine existing clients with pending invitations (avoiding duplicates)
  const allClientsData = React.useMemo(() => {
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
  
  // Calculate stats
  const totalClients = allClientsData.length;
  const activeClients = allClientsData.filter(c => c.status === 'Active').length;
  const maxClients = 10; // Maximum allowed clients
  const teamMembers = agencyMembers ? agencyMembers.length : 1; // Dynamic team member count (fallback to 1 to avoid division by zero)
  const clientsPerMember = (totalClients / teamMembers).toFixed(1); // Clients per member ratio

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

  const updateClient = useMutation(api.clients.updateClient);

  const handleEditClient = (client: Client) => {
    setIsEditMode(true);
    setEditClient({
      ...client,
      name: client.name,
      email: client.email,
      phone: client.phone
    });
  };

  const handleSaveEdit = async () => {
    if (!editClient || !editClient._id) return;
    
    try {
      await updateClient({
        clientId: editClient._id as any,
        name: editClient.name,
        email: editClient.email,
        phone: editClient.phone,
      });
      
      setIsEditMode(false);
      setEditClient(null);
      setSelectedClient(null);
      setClientDetailPanelOpen(false);
    } catch (error: any) {
      alert(error.message || 'Failed to update client. Please try again.');
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditClient(null);
  };

  // Add mutation for deleting clients
  const deleteClient = useMutation(api.clients.deleteClient);

  const handleDeleteClient = async (client: Client) => {
    if (confirm(`Are you sure you want to delete ${client.name}? This action cannot be undone.`)) {
      try {
        // Only delete if it's a real client (not a pending invitation)
        if (!client.isPendingInvitation && client._id) {
          await deleteClient({ clientId: client._id as any });
        }
      } catch (error: any) {
        alert(error.message || 'Failed to delete client. Please try again.');
      }
    }
  };

  const handleInvitationSuccess = () => {
    // Callback for when invitation is sent successfully
    // The pending invitations will automatically refresh via Convex query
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
              {["All", "Active", "Inactive", "Pending"].map((status) => (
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
        {/* Quick Stats */}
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
              <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100">{maxClients - totalClients} slots left</span>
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
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100">{activeClients} of {totalClients} clients</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Clients per Member</p>
                <p className="text-2xl font-medium text-[#333333]">{clientsPerMember}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <UserGroupIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded-full border border-purple-100">{teamMembers} team members</span>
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
        </div>


        {/* Clients Table (includes pending invitations) */}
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
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">
                  {isEditMode ? 'Edit Client' : 'Client Details'}
                </h3>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setClientDetailPanelOpen(false)} title="Close Panel">
                  <X className="h-5 w-5 text-gray-500" />
                </Button>
              </div>
              {isEditMode && (
                <div className="mt-2 text-sm text-gray-600">
                  Update client information
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 pb-20">
              {isEditMode && editClient ? (
                /* Edit Mode Form - Match ClientInvitationForm style */
                <>
                  {/* Client Avatar Header */}
                  <div className="text-center mb-6">
                    <div className="inline-flex h-20 w-20 rounded-full overflow-hidden mb-4 bg-gray-50 border-2 border-gray-200 shadow-sm">
                      <Avatar 
                        name={editClient.name}
                        variant="beam"
                        colors={editClient.avatarColors}
                        size={80}
                      />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">{editClient.name}</h4>
                    <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${
                      selectedClient.status === 'Active' 
                        ? 'bg-green-100 text-green-700' 
                        : selectedClient.status === 'Pending'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {selectedClient.status}
                    </span>
                  </div>

                  {/* Client Name */}
                  <div>
                    <label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-1">
                      Client Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="edit-name"
                      type="text"
                      value={editClient.name}
                      onChange={(e) => setEditClient(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                      placeholder="John Doe"
                      required
                      autoFocus
                    />
                  </div>

                  {/* Email Address */}
                  <div>
                    <label htmlFor="edit-email" className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={editClient.email}
                      onChange={(e) => setEditClient(prev => prev ? ({ ...prev, email: e.target.value }) : null)}
                      placeholder="client@company.com"
                      required
                    />
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label htmlFor="edit-phone" className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <Input
                      id="edit-phone"
                      type="tel"
                      value={editClient.phone}
                      onChange={(e) => setEditClient(prev => prev ? ({ ...prev, phone: e.target.value }) : null)}
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                </>
              ) : (
                /* View Mode */
                <>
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
                </>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50 absolute bottom-0 left-0 right-0">
              {!isEditMode ? (
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => {
                      window.location.href = `/agency-owner/projects?client=${selectedClient.id}`;
                    }}
                  >
                    View Projects
                  </Button>
                  
                  <Button 
                    className="w-full"
                    onClick={() => {
                      handleEditClient(selectedClient);
                    }}
                  >
                    Edit Client
                  </Button>
                </div>
              ) : (
                <div className="flex justify-end space-x-3">
                  <Button variant="ghost" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveEdit}>
                    Save Changes
                  </Button>
                </div>
              )}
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