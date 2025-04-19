"use client";

import React from 'react';
import { Button } from "@/components/ui/button";
import { 
  MoreHorizontal,
  MessageSquare,
} from "lucide-react";
import Link from 'next/link';
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ClientProject {
  id: string;
  title: string;
  status: 'Planned' | 'In Progress' | 'Completed' | 'On Hold';
  dueDate: string;
  teamMembers: string[]; // Use member names for display
  progress: number;
}

const clientProjects: ClientProject[] = [
  { id: "p1", title: "E-commerce Platform", status: "In Progress", dueDate: "2024-09-15", teamMembers: ["Alice Smith", "Bob Johnson", "Charlie Brown"], progress: 75 },
  { id: "p2", title: "Mobile App Design", status: "Planned", dueDate: "2024-11-01", teamMembers: ["David Williams", "Eve Davis"], progress: 30 },
  { id: "p3", title: "Brand Identity Refresh", status: "Completed", dueDate: "2024-06-30", teamMembers: ["Alice Smith", "David Williams", "Frank Miller", "Grace Wilson"], progress: 100 },
  { id: "p4", title: "Marketing Website", status: "On Hold", dueDate: "2024-12-01", teamMembers: ["Bob Johnson", "Eve Davis"], progress: 10 },
  { id: "p5", title: "SEO Optimization", status: "In Progress", dueDate: "2024-10-20", teamMembers: ["Charlie Brown", "Frank Miller"], progress: 55 },
];

interface StatusBadgeProps {
  status: string;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const getStatusStyles = () => {
    switch (status) {
      case "In Progress": return "bg-blue-100 text-blue-800";
      case "Completed": return "bg-green-100 text-green-800";
      case "On Hold": return "bg-amber-100 text-amber-800";
      case "Planned": return "bg-purple-100 text-purple-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };
  return <Badge className={`${getStatusStyles()} font-medium hover:brightness-95`}>{status}</Badge>;
};

interface TeamAvatarsProps {
  members: string[];
}

const TeamAvatars = ({ members }: TeamAvatarsProps) => {
  const getAvatarUrl = (member: string) => {
    return `https://api.dicebear.com/7.x/micah/svg?seed=${member.toLowerCase().replace(/\s+/g, '-')}`;
  };
  return (
    <div className="flex -space-x-3">
      {members.slice(0, 3).map((member) => (
        <Avatar key={member} className="h-10 w-10 border-2 border-white">
          <AvatarImage src={getAvatarUrl(member)} alt={member} />
          <AvatarFallback>{member.charAt(0)}</AvatarFallback>
        </Avatar>
      ))}
      {members.length > 3 && (
        <Avatar className="h-10 w-10 border-2 border-white">
           <AvatarFallback className="flex h-full w-full items-center justify-center rounded-full bg-gray-100 text-xs font-medium">
              +{members.length - 3}
           </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
};

interface ProgressBarProps {
  percentage: number;
}

const ProgressBar = ({ percentage }: ProgressBarProps) => {
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{percentage}%</span>
      </div>
      <Progress value={percentage} className="h-2" />
    </div>
  );
};

export default function ClientProjectsPage() {
  const filteredProjects = clientProjects;

  const handleRowClick = (projectId: string) => {
    console.log(`Navigate to project details: /client/projects/${projectId}`);
  };
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Projects</h1>
          <p className="text-muted-foreground">View and manage all your projects</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild>
            <Link href="/client/messages/new">
              <MessageSquare className="h-4 w-4 mr-2" /> Request New Project
            </Link>
          </Button>
        </div>
      </div>
      
      <div className="bg-white overflow-hidden border border-gray-200 rounded-lg shadow-sm">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project Name</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deadline</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</TableHead>
              <TableHead className="relative px-6 py-3"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white divide-y divide-gray-200">
        {filteredProjects.length > 0 ? (
              filteredProjects.map((project) => (
                <TableRow 
                  key={project.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleRowClick(project.id)} 
                >
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{project.title}</div>
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={project.status} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(project.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <TeamAvatars members={project.teamMembers} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <ProgressBar percentage={project.progress} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button variant="ghost" size="icon" asChild onClick={(e) => e.stopPropagation()}> 
                      <Link href={`/client/projects/${project.id}`}>
                        <span> 
                          <MoreHorizontal className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                          <span className="sr-only">View Details</span>
                        </span>
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No projects found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
      </div>
    </div>
  );
} 