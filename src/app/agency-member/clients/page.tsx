"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  ChevronRight, 
  Search, 
  Mail, 
  Phone, 
  Building,
  User,
  MoreHorizontal,
  CalendarDays,
  Filter
} from "lucide-react";
import Link from 'next/link';
import { mockAgencyMembers, mockClients, mockProjects } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";

// Get the first member for demonstration
const memberData = mockAgencyMembers[0];

// Filter clients for this member
const memberClients = mockClients.filter(client => 
  memberData.clientIds && memberData.clientIds.includes(client.id)
);

export default function AgencyMemberClientsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null);
  
  // Filter clients based on search term
  const filteredClients = memberClients.filter(client => 
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (client.companyName && client.companyName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Function to format date
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  // Get client stats
  const getClientStats = (clientId: string) => {
    const clientProjects = mockProjects.filter(project => 
      project.clientId === clientId && 
      project.assignedToId === memberData.id
    );
    
    const activeProjects = clientProjects.filter(p => 
      p.status === 'in-progress' || p.status === 'not-started'
    ).length;
    
    const completedProjects = clientProjects.filter(p => 
      p.status === 'completed'
    ).length;
    
    return {
      totalProjects: clientProjects.length,
      activeProjects,
      completedProjects
    };
  };
  
  return (
    <div className="p-6 space-y-6 bg-[#EFEFEF]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Clients</h1>
        <div className="flex gap-2">
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" /> Filter
          </Button>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search clients..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="sm:w-[150px]">Recently Added</Button>
        </div>
      </div>

      {/* Clients grid - small screens */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:hidden">
        {filteredClients.length > 0 ? (
          filteredClients.map(client => {
            const stats = getClientStats(client.id);
            
            return (
              <Card key={client.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <img src={client.avatar} alt={client.name} />
                      </Avatar>
                      <div>
                        <h3 className="font-medium">{client.name}</h3>
                        <p className="text-sm text-muted-foreground">{client.companyName}</p>
                      </div>
                    </div>
                    
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">{client.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CalendarDays className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Client since {formatDate(client.createdAt)}</span>
                      </div>
                    </div>
                    
                    <div className="mt-4 flex flex-wrap gap-3">
                      <div className="basis-[48%] flex flex-col items-center justify-center p-2 bg-muted rounded-md">
                        <span className="text-lg font-semibold">{stats.totalProjects}</span>
                        <span className="text-xs text-muted-foreground">Total Projects</span>
                      </div>
                      <div className="basis-[48%] flex flex-col items-center justify-center p-2 bg-muted rounded-md">
                        <span className="text-lg font-semibold">{stats.activeProjects}</span>
                        <span className="text-xs text-muted-foreground">Active Projects</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="border-t p-3 bg-muted/30 flex justify-end">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/agency-member/clients/${client.id}`}>
                        View Details
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <div className="md:col-span-2 xl:col-span-3 text-center py-12">
            <User className="h-10 w-10 text-muted-foreground/60 mx-auto mb-4" />
            <h3 className="text-lg font-medium">No clients found</h3>
            <p className="text-muted-foreground">No clients matching your search criteria.</p>
          </div>
        )}
      </div>

      {/* Clients table - large screens */}
      <Card className="hidden md:block">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Since</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.length > 0 ? (
                filteredClients.map(client => {
                  const stats = getClientStats(client.id);
                  
                  return (
                    <TableRow key={client.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <img src={client.avatar} alt={client.name} />
                          </Avatar>
                          <span className="font-medium">{client.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{client.email}</TableCell>
                      <TableCell>{client.companyName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{stats.totalProjects}</span>
                          {stats.activeProjects > 0 && (
                            <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">
                              {stats.activeProjects} Active
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(client.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/agency-member/clients/${client.id}`}>
                              View
                            </Link>
                          </Button>
                          <div className="relative">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="ml-2"
                              onClick={() => setShowActionMenu(showActionMenu === client.id ? null : client.id)}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                            {showActionMenu === client.id && (
                              <div className="absolute right-0 mt-1 w-48 rounded-md shadow-lg bg-white z-10">
                                <div className="py-1">
                                  <Link 
                                    href={`mailto:${client.email}`}
                                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                  >
                                    Send Email
                                  </Link>
                                  <Link 
                                    href={`/agency-member/projects/new?client=${client.id}`}
                                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                  >
                                    Create Project
                                  </Link>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <User className="h-8 w-8 text-muted-foreground/60 mb-2" />
                      <h3 className="font-medium">No clients found</h3>
                      <p className="text-sm text-muted-foreground">
                        No clients matching your search criteria.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
} 