"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Filter,
  Plus
} from "lucide-react";
import Link from 'next/link';
import { mockFreelancer, mockClients, mockProjects } from '@/lib/mock-data';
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

export default function FreelancerClientsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null);
  
  const freelancerData = mockFreelancer;
  
  // Filter clients for this freelancer
  // In a real app, you'd have a relation between freelancers and clients
  // Here we'll assume the freelancer's projects determine their clients
  const freelancerProjects = mockProjects.filter(
    project => project.assignees && project.assignees.some(assignee => assignee.id === freelancerData.id)
  );
  
  const clientIds = [...new Set(freelancerProjects.map(project => project.clientId))];
  const freelancerClients = mockClients.filter(client => clientIds.includes(client.id));
  
  // Filter clients based on search term
  const filteredClients = freelancerClients.filter(client => 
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
    const clientProjects = freelancerProjects.filter(project => project.clientId === clientId);
    
    const activeProjects = clientProjects.filter(p => 
      p.status === 'in-progress' || p.status === 'planning'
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
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
        <div className="flex items-center gap-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add New Client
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
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" /> Filter
          </Button>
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
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/freelancer/clients/${client.id}`}>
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
                      <TableCell>{client.companyName || "—"}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Badge variant="outline" className="bg-muted">
                            {stats.totalProjects} Total
                          </Badge>
                          {stats.activeProjects > 0 && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                              {stats.activeProjects} Active
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(client.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/freelancer/clients/${client.id}`}>
                            View <ChevronRight className="ml-1 h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6">
                    <User className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                    <h3 className="text-base font-medium">No clients found</h3>
                    <p className="text-sm text-muted-foreground">No clients matching your search criteria.</p>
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