"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  MoreHorizontal, 
  Search, 
  Plus, 
  Download, 
  Filter, 
  ChevronDown, 
  Mail, 
  PhoneCall, 
  Calendar, 
  Building2 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";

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

  // Filter clients based on search term and status
  const filteredClients = clientsData.filter(client => {
    const matchesSearch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        client.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        client.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || client.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Function to render status badge with appropriate color
  const renderStatusBadge = (status: "Active" | "Inactive" | "Pending") => {
    const colors = {
      Active: "bg-green-100 text-green-800",
      Inactive: "bg-gray-100 text-gray-800",
      Pending: "bg-yellow-100 text-yellow-800"
    };
    
    return (
      <Badge className={`${colors[status]}`}>
        {status}
      </Badge>
    );
  };

  return (
    <div className="p-6 bg-white min-h-screen">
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

        {/* Client Table */}
        <Card className="border-gray-200">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-gray-50 bg-gray-50 border-b border-gray-200">
                  <TableHead className="font-semibold text-gray-700">Client</TableHead>
                  <TableHead className="font-semibold text-gray-700">Contact</TableHead>
                  <TableHead className="font-semibold text-gray-700">Status</TableHead>
                  <TableHead className="font-semibold text-gray-700">Projects</TableHead>
                  <TableHead className="font-semibold text-gray-700">Joined</TableHead>
                  <TableHead className="font-semibold text-gray-700 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => (
                  <TableRow key={client.id} className="hover:bg-gray-50 border-b border-gray-200">
                    <TableCell className="py-4">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full overflow-hidden flex-shrink-0 mr-3">
                          <Image
                            src={client.avatar}
                            alt={client.name}
                            width={40}
                            height={40}
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{client.name}</div>
                          <div className="text-sm text-gray-500 flex items-center">
                            <Building2 className="h-3 w-3 mr-1" /> {client.company}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-gray-500 flex flex-col space-y-1">
                        <div className="flex items-center">
                          <Mail className="h-3 w-3 mr-1" /> {client.email}
                        </div>
                        <div className="flex items-center">
                          <PhoneCall className="h-3 w-3 mr-1" /> {client.phone}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {renderStatusBadge(client.status)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <span className="font-medium">{client.projects}</span> projects
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-gray-500 flex items-center">
                        <Calendar className="h-3 w-3 mr-1" /> {client.joinedDate}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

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