"use client";

import React, { useState, useEffect } from "react";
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
  Trash2,
  ClipboardCheckIcon,
  Mail
} from "lucide-react";
import { 
  UserIcon,
  ShieldCheckIcon,
  BriefcaseIcon
} from "@heroicons/react/24/outline";
import Avatar from "boring-avatars";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";

// Define Client interface to match Convex schema
interface Client {
  _id: string;
  clerkId: string;
  name?: string;
  email: string;
  status: "active" | "inactive";
  assignedAt: number;
  totalProjects?: number;
  activeProjects?: number;
}

export default function ClientsPage() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [slidePanelOpen, setSlidePanelOpen] = useState(false);
  const [clientDetailPanelOpen, setClientDetailPanelOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  // Get current user and their assigned clients from Convex
  const { isLoaded } = useUser();
  const currentUser = useQuery(api.users.getCurrentUser);
  const assignedClients = useQuery(
    api.clients.getAssignedClients,
    currentUser?.clerkId ? { memberId: currentUser.clerkId } : "skip"
  ); 
  const [newClient, setNewClient] = useState<Partial<Omit<Client, 'id' | 'joinedDate' | 'lastActivity' | 'avatar'>>>({
    name: "",
    email: "",
    status: "active",
    totalProjects: 0,
    activeProjects: 0
  });
  
  // Define a set of color palettes for avatars
  const avatarColorPalettes = [
    ["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"],
    ["#A0B9C6", "#7A9CA5", "#6C7E8E", "#4B5A72", "#324267"],
    ["#F5BB9C", "#EE9480", "#EB6877", "#D83F87", "#A91CF0"],
    ["#5E7CE2", "#72A1ED", "#7CCAED", "#92F2DA", "#B8F7D4"],
    ["#6FD08C", "#A2E665", "#CAF7CE", "#E2F6D3", "#F9F7D3"]
  ];

  // Select a random palette for the new client
  const [avatarPalette, setAvatarPalette] = useState(
    avatarColorPalettes[Math.floor(Math.random() * avatarColorPalettes.length)]
  );

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Filter clients by status (assignedClients already filtered by Convex query)
  const filteredClients = (assignedClients || []).filter(client => {
    const matchesStatus = statusFilter === "All" || client.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesStatus;
  });

  // Debug: Log assigned clients for verification
  React.useEffect(() => {
    if (assignedClients && currentUser) {
      console.log(`🎯 Agency member ${currentUser.clerkId} has ${assignedClients.length} assigned clients:`, 
        assignedClients.map(c => ({ name: c.name, email: c.email, status: c.status }))
      );
    }
  }, [assignedClients, currentUser]);

  // Calculate stats based on assigned clients from Convex
  const totalAssignedClients = assignedClients?.length || 0;
  const activeAssignedClientsCount = assignedClients?.filter(c => c.status === 'active').length || 0;
  const totalAssignedProjects = assignedClients?.reduce((sum, client) => sum + (client.totalProjects || 0), 0) || 0; 
  const activeAssignedProjects = assignedClients?.filter(c => c.status === 'active')
    .reduce((sum, client) => sum + (client.activeProjects || 0), 0) || 0;

  // Handler functions for client interactions
  const handleViewClientDetail = (client: Client) => {
    setSelectedClient(client);
    setClientDetailPanelOpen(true);
  };

  const handleEditClient = (client: Client) => {
    // Agency members cannot edit clients - this is view-only
    console.log("Agency members cannot edit clients");
  };

  const handleAddClientClick = () => {
    setSlidePanelOpen(true);
    // TODO: Adapt add form if Client structure differs
    // setAvatarPalette(...); // Keep if avatar generation is still used
  };

  const handleClosePanel = () => {
    setSlidePanelOpen(false);
    setClientDetailPanelOpen(false); // Ensure both panels can be closed
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewClient(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Adapt client creation logic based on the imported Client type structure
    /* 
    const newClientComplete: Client = {
      id: `c${clientsData.length + 1}`,
      name: newClient.name || "",
      company: newClient.company || "",
      email: newClient.email || "",
      status: newClient.status || "active",
      // Add other required fields from imported Client type, maybe assign default values
      totalProjects: 0,
      activeProjects: 0,
      joinedDate: new Date(),
      lastActivity: new Date(),
      avatar: "", // Or generate one
    };
    setClientsData(prev => [...prev, newClientComplete]);
    */
    console.log("Add client submit needs adapting to new Client type", newClient);
    setNewClient({ name: "", email: "", status: "active", totalProjects: 0, activeProjects: 0 });
    setSlidePanelOpen(false);
    // setAvatarPalette(...); // Keep if needed
  };

  const handleDeleteClient = (client: Client) => {
    if (confirm(`Are you sure you want to delete ${client.name}?`)) {
      // Note: Agency members cannot delete clients - this is view-only
      console.log("Agency members cannot delete clients");
    }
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

  // Show loading state while data is being fetched
  if (!isLoaded || !currentUser || assignedClients === undefined) {
    return (
      <div className="p-6 bg-[#EFEFEF] min-h-screen">
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading your assigned clients...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#EFEFEF] min-h-screen">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Clients</h1>
          <p className="text-gray-500 mt-1">View and collaborate with your assigned clients</p>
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
              {["All", "Active", "Inactive"].map((status) => (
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
        </div>
      </div>

      {/* Stats and table container */}
      <div className="mb-6">
        {/* Quick Stats - Modified cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Total Clients (Assigned)</p>
                <p className="text-2xl font-medium text-[#333333]">{totalAssignedClients}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <UserIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Active Clients (Assigned)</p>
                <p className="text-2xl font-medium text-[#333333]">{activeAssignedClientsCount}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <ShieldCheckIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100">{activeAssignedClientsCount} of {totalAssignedClients} clients</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Total Assigned Projects</p>
                <p className="text-2xl font-medium text-[#333333]">{totalAssignedProjects}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <BriefcaseIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded-full border border-purple-100">Across {totalAssignedClients} clients</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Active Projects (Assigned)</p>
                <p className="text-2xl font-medium text-[#333333]">{activeAssignedProjects}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <ClipboardCheckIcon className="w-6 h-6 text-[#333333]" />
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-full border border-amber-100">From {activeAssignedClientsCount} active clients</span>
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
                  <tr key={client._id} className="hover:bg-[#F9F9F9] cursor-pointer" onClick={() => handleViewClientDetail(client)}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full overflow-hidden mr-3">
                          <Avatar 
                            name={client.name}
                            variant="beam"
                            colors={avatarColorPalettes[Math.floor(Math.random() * avatarColorPalettes.length)]}
                            size={40}
                          />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-[#333333]">{client.name}</div>
                          <div className="text-xs text-[#707070]">{client.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">{client.activeProjects || 0} / {client.totalProjects || 0}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">
                      {new Date(client.assignedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        client.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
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
                            setActiveDropdown(activeDropdown === client._id ? null : client._id);
                          }}
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                        
                        {activeDropdown === client._id && (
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
                              className="px-4 py-2 text-sm text-blue-600 hover:bg-gray-50 w-full text-left flex items-center"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.location.href = `/agency-member/messages?user=${client.clerkId}`;
                                setActiveDropdown(null);
                              }}
                            >
                              <Mail className="h-4 w-4 mr-2 text-blue-500" />
                              <span>Send Message</span>
                            </button>
                            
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
            <p className="text-gray-500">
              {assignedClients === undefined 
                ? "Loading clients..." 
                : "No clients assigned to you yet. Contact your agency owner to get client assignments."
              }
            </p>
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
                    colors={avatarColorPalettes[Math.floor(Math.random() * avatarColorPalettes.length)]}
                    size={80}
                  />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">{selectedClient.name || selectedClient.email}</h4>
                <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${
                  selectedClient.status === 'active' 
                    ? 'bg-green-100 text-green-700' 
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
                </div>
              </div>
              
              {/* Client Information */}
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Client Information</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Full Name</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.name || selectedClient.email}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Assigned Date</span>
                    <span className="text-sm font-medium text-gray-900">
                      {new Date(selectedClient.assignedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Active Projects</span>
                    <span className="text-sm font-medium text-gray-900">{selectedClient.activeProjects || 0}</span>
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
                  window.location.href = `/agency-member/messages?user=${selectedClient.clerkId}`;
                }}
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Message
              </Button>
            </div>
          </>
        )}
      </div>
      
      {/* Overlay for client detail panel */}
      {clientDetailPanelOpen && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => setClientDetailPanelOpen(false)}
        />
      )}
    </div>
  );
} 