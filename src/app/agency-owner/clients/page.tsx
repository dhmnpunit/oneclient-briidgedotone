"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Plus, 
  Download, 
  Filter, 
  ChevronDown
} from "lucide-react";
import { Input } from "@/components/ui/input";
import Image from "next/image";

// Define client data structure
interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: "Active" | "Inactive" | "Pending";
  projects: number;
  joinedDate: string;
  avatar: string;
}

// Mock data for clients
const clientsData: Client[] = [
  {
    id: "c1",
    name: "Ahmet Yilmaz",
    company: "Tech Solutions Inc.",
    email: "ahmet@techsolutions.com",
    phone: "+90 555 123 4567",
    status: "Active",
    projects: 5,
    joinedDate: "Feb 2023",
    avatar: "/avatars/placeholder.svg"
  },
  {
    id: "c2",
    name: "Zeynep Ozturk",
    company: "Digital Marketing Co.",
    email: "zeynep@digitalmarketing.com",
    phone: "+90 555 234 5678",
    status: "Active",
    projects: 3,
    joinedDate: "Apr 2023",
    avatar: "/avatars/placeholder.svg"
  },
  {
    id: "c3",
    name: "Mehmet Kaya",
    company: "Innovate Solutions",
    email: "mehmet@innovate.com",
    phone: "+90 555 345 6789",
    status: "Inactive",
    projects: 2,
    joinedDate: "Jun 2023",
    avatar: "/avatars/placeholder.svg"
  },
  {
    id: "c4",
    name: "Ayse Demir",
    company: "Creative Designs",
    email: "ayse@creativedesigns.com",
    phone: "+90 555 456 7890",
    status: "Pending",
    projects: 1,
    joinedDate: "Aug 2023",
    avatar: "/avatars/placeholder.svg"
  },
  {
    id: "c5",
    name: "Mustafa Celik",
    company: "Global Enterprises",
    email: "mustafa@global.com",
    phone: "+90 555 567 8901",
    status: "Active",
    projects: 4,
    joinedDate: "Oct 2023",
    avatar: "/avatars/placeholder.svg"
  },
  {
    id: "c6",
    name: "Elif Yildiz",
    company: "Smart Solutions",
    email: "elif@smartsolutions.com",
    phone: "+90 555 678 9012",
    status: "Active",
    projects: 2,
    joinedDate: "Dec 2023",
    avatar: "/avatars/placeholder.svg"
  }
];

export default function ClientsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Calculate stats
  const totalClients = clientsData.length;
  const maxClients = 10; // Maximum allowed clients
  const totalRevenue = 12500; // Placeholder for total revenue
  const teamMembers = 4; // Number of team members
  const clientsPerMember = (totalClients / teamMembers).toFixed(1); // Clients per member ratio

  // Filter clients based on search term and status
  const filteredClients = clientsData.filter(client => {
    const matchesSearch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        client.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        client.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || client.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Handler functions for client interactions
  const handleViewClientDetail = (client: Client) => {
    // Placeholder function for handling client detail view
    console.log("View client:", client.id);
  };

  const handleEditClient = (client: Client) => {
    // Placeholder function for handling client editing
    console.log("Edit client:", client.id);
  };

  return (
    <div className="p-6 bg-[#EFEFEF] min-h-screen">
      {/* Header section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-500 mt-1">Manage your clients and their projects</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" className="border-gray-300 text-gray-700">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="h-4 w-4 mr-2" /> Add Client
          </Button>
        </div>
      </div>

      {/* Search and filter section */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Search clients..."
              className="pl-10 py-2 border rounded-md w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" className="border-gray-300 text-gray-700 flex items-center">
              <Filter className="h-4 w-4 mr-2" />
              Status: {statusFilter}
              <ChevronDown className="h-4 w-4 ml-2" />
              <select
                className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option>All</option>
                <option>Active</option>
                <option>Inactive</option>
                <option>Pending</option>
              </select>
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Total Clients</p>
                <p className="text-2xl font-medium text-[#333333]">{totalClients}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <svg className="w-6 h-6 text-[#333333]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-[#F5F5F5] px-2 py-1 rounded-full">{maxClients - totalClients} slots left</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Active Clients</p>
                <p className="text-2xl font-medium text-[#333333]">{clientsData.filter(c => c.status === 'Active').length}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <svg className="w-6 h-6 text-[#333333]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-[#F5F5F5] px-2 py-1 rounded-full">{clientsData.filter(c => c.status === 'Active').length} of {totalClients} clients</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Clients per Member</p>
                <p className="text-2xl font-medium text-[#333333]">{clientsPerMember}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <svg className="w-6 h-6 text-[#333333]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-[#F5F5F5] px-2 py-1 rounded-full">{teamMembers} team members</span>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#707070]">Total Revenue</p>
                <p className="text-2xl font-medium text-[#333333]">${totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-[#F5F5F5] p-3 rounded-full">
                <svg className="w-6 h-6 text-[#333333]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center text-xs text-[#707070]">
              <span className="bg-[#F5F5F5] px-2 py-1 rounded-full">From {totalClients} clients</span>
            </div>
          </div>
        </div>

        {/* Clients Table */}
        <div className="bg-white rounded-lg border border-[#E0E0E0] overflow-hidden mb-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-[#F9F9F9]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">Company</th>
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
                // Generate a deterministic background color based on client name
                const stringToColor = (str: string) => {
                  let hash = 0;
                  for (let i = 0; i < str.length; i++) {
                    hash = str.charCodeAt(i) + ((hash << 5) - hash);
                  }
                  let color = '#';
                  for (let i = 0; i < 3; i++) {
                    const value = (hash >> (i * 8)) & 0xFF;
                    color += ('00' + value.toString(16)).substr(-2);
                  }
                  return color;
                };
                
                const bgColor = stringToColor(client.name);
                
                return (
                  <tr key={client.id} className="hover:bg-[#F9F9F9] cursor-pointer" onClick={() => handleViewClientDetail(client)}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {client.avatar ? (
                          <div className="h-8 w-8 rounded-full overflow-hidden mr-3">
                            <Image 
                              src={client.avatar} 
                              alt={client.name} 
                              width={32} 
                              height={32} 
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div 
                            className="flex items-center justify-center w-8 h-8 rounded-full text-white mr-3"
                            style={{ backgroundColor: bgColor }}
                          >
                            {client.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-medium text-[#333333]">{client.name}</div>
                          <div className="text-xs text-[#707070]">{client.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">{client.company}</td>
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
                      <button 
                        className="text-blue-600 hover:text-blue-800"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditClient(client);
                        }}
                      >
                        Edit
                      </button>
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
    </div>
  );
} 