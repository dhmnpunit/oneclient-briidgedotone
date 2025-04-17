"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Filter,
  ArrowUpDown,
  Clock,
  MoreHorizontal,
  MessageSquare,
  PenSquare,
  Send,
  User,
  Users,
  Plus
} from "lucide-react";
import Link from 'next/link';
import { mockClients, mockProjects, mockMessages, mockAgencyMembers } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Get the first client for demonstration
const clientData = mockClients[0];

// Filter messages for this client
const clientMessages = mockMessages.filter(message => 
  message.clientId === clientData.id
);

// Get project name from id
const getProjectName = (projectId: string) => {
  const project = mockProjects.find(project => project.id === projectId);
  return project ? project.name : 'General';
};

// Get sender name and avatar
const getSenderInfo = (senderId: string, senderType: 'client' | 'agency') => {
  if (senderType === 'client') {
    const client = mockClients.find(client => client.id === senderId);
    return {
      name: client ? client.name : 'Unknown Client',
      avatar: client ? client.avatar : '/avatars/placeholder.svg'
    };
  } else {
    const member = mockAgencyMembers.find(member => member.id === senderId);
    return {
      name: member ? member.name : 'Agency Team',
      avatar: member ? member.avatar : '/avatars/placeholder.svg'
    };
  }
};

export default function ClientMessagesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Get unique projects with messages
  const projectsWithMessages = Array.from(
    new Set(clientMessages.map(message => message.projectId))
  ).map(projectId => ({
    id: projectId,
    name: getProjectName(projectId)
  }));
  
  // Filter and sort messages
  const filteredMessages = clientMessages
    .filter(message => 
      (projectFilter ? message.projectId === projectFilter : true) &&
      (
        message.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        message.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getProjectName(message.projectId).toLowerCase().includes(searchTerm.toLowerCase()) ||
        getSenderInfo(message.senderId, message.senderType).name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    )
    .sort((a, b) => {
      if (sortBy === 'date') {
        return sortDirection === 'asc' 
          ? new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          : new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      } else if (sortBy === 'subject') {
        return sortDirection === 'asc'
          ? a.subject.localeCompare(b.subject)
          : b.subject.localeCompare(a.subject);
      } else if (sortBy === 'project') {
        return sortDirection === 'asc'
          ? getProjectName(a.projectId).localeCompare(getProjectName(b.projectId))
          : getProjectName(b.projectId).localeCompare(getProjectName(a.projectId));
      } else if (sortBy === 'sender') {
        return sortDirection === 'asc'
          ? getSenderInfo(a.senderId, a.senderType).name.localeCompare(getSenderInfo(b.senderId, b.senderType).name)
          : getSenderInfo(b.senderId, b.senderType).name.localeCompare(getSenderInfo(a.senderId, a.senderType).name);
      }
      return 0;
    });
  
  // Group messages by conversation (thread)
  const groupedMessages = filteredMessages.reduce((acc, message) => {
    if (!acc[message.threadId]) {
      acc[message.threadId] = [];
    }
    acc[message.threadId].push(message);
    return acc;
  }, {} as Record<string, typeof clientMessages>);
  
  // Get the latest message for each thread
  const threadPreviews = Object.entries(groupedMessages).map(([threadId, messages]) => {
    // Sort messages by timestamp descending
    const sortedMessages = [...messages].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    const latestMessage = sortedMessages[0];
    const unread = sortedMessages.some(m => m.senderType === 'agency' && !m.read);
    const messageCount = sortedMessages.length;
    
    return {
      threadId,
      latestMessage,
      unread,
      messageCount
    };
  }).sort((a, b) => {
    // Sort by unread first, then by timestamp
    if (a.unread !== b.unread) {
      return a.unread ? -1 : 1;
    }
    return new Date(b.latestMessage.timestamp).getTime() - new Date(a.latestMessage.timestamp).getTime();
  });
  
  // Function to format date
  const formatDate = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    
    // If it's today, just show the time
    if (messageDate.toDateString() === now.toDateString()) {
      return messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    // If it's this year, show month and day
    if (messageDate.getFullYear() === now.getFullYear()) {
      return messageDate.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
    
    // Otherwise show full date
    return messageDate.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
  };
  
  // Toggle sort function
  const toggleSort = (column: string) => {
    if (sortBy === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortDirection('desc');
    }
  };
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">Communicate with your agency team</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild>
            <Link href="/client/messages/new">
              <PenSquare className="h-4 w-4 mr-2" /> New Message
            </Link>
          </Button>
        </div>
      </div>
      
      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search messages..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Filter className="h-4 w-4 mr-2" />
                {projectFilter ? (
                  <>Project: {getProjectName(projectFilter)}</>
                ) : (
                  <>All Projects</>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setProjectFilter(null)}>
                All Projects
              </DropdownMenuItem>
              {projectsWithMessages.map(project => (
                <DropdownMenuItem 
                  key={project.id} 
                  onClick={() => setProjectFilter(project.id)}
                >
                  {project.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Messages */}
      <Card>
        <CardContent className="p-0">
          {threadPreviews.length > 0 ? (
            <div className="divide-y">
              {threadPreviews.map(thread => {
                const { latestMessage, unread, messageCount, threadId } = thread;
                const sender = getSenderInfo(latestMessage.senderId, latestMessage.senderType);
                const project = getProjectName(latestMessage.projectId);
                
                return (
                  <Link 
                    key={threadId} 
                    href={`/client/messages/${threadId}`}
                    className={cn(
                      "block p-4 hover:bg-muted/40 transition-colors",
                      unread && "bg-blue-50/40"
                    )}
                  >
                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex-shrink-0">
                        <Image
                          src={sender.avatar}
                          alt={sender.name}
                          width={40}
                          height={40}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex items-center gap-2">
                            <p className={cn(
                              "font-medium",
                              unread && "font-semibold"
                            )}>
                              {latestMessage.subject}
                            </p>
                            {unread && (
                              <Badge className="bg-blue-500 text-white hover:bg-blue-600">New</Badge>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(latestMessage.timestamp)}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <span className="font-medium">{sender.name}</span>
                          <span>·</span>
                          <span>{project}</span>
                          {messageCount > 1 && (
                            <>
                              <span>·</span>
                              <span>{messageCount} messages</span>
                            </>
                          )}
                        </div>
                        
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                          {latestMessage.content}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground/60 mb-4" />
              <h3 className="text-lg font-medium">No messages found</h3>
              <p className="text-muted-foreground mb-6">
                No messages matching your search criteria.
              </p>
              <Button asChild>
                <Link href="/client/messages/new">
                  <Plus className="h-4 w-4 mr-2" /> Start New Conversation
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 