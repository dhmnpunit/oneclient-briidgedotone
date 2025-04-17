"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Plus, 
  Filter,
  MessageSquare,
  User,
  Users,
  Clock,
  ArrowUpDown,
  Circle,
  MoreHorizontal,
  Send,
} from "lucide-react";
import Link from 'next/link';
import { mockAgencyMembers, mockClients, mockMessages } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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

// Get the first member for demonstration
const memberData = mockAgencyMembers[0];

// Filter messages for this member
const memberMessages = mockMessages.filter(message => 
  message.recipientId === memberData.id || message.senderId === memberData.id
);

// Get sender name by ID
const getSenderName = (senderId: string) => {
  const member = mockAgencyMembers.find(member => member.id === senderId);
  if (member) return member.name;
  
  const client = mockClients.find(client => client.id === senderId);
  return client ? client.name : 'Unknown User';
};

// Get sender avatar by ID
const getSenderAvatar = (senderId: string) => {
  const member = mockAgencyMembers.find(member => member.id === senderId);
  if (member) return member.avatar;
  
  const client = mockClients.find(client => client.id === senderId);
  return client ? client.avatar : '/avatars/placeholder.svg';
};

// Group messages by conversation
interface ConversationGroup {
  otherPersonId: string;
  otherPersonName: string;
  otherPersonAvatar: string;
  lastMessage: typeof mockMessages[0];
  unreadCount: number;
  messages: typeof mockMessages;
}

const getConversationGroups = () => {
  const conversations = new Map<string, ConversationGroup>();
  
  memberMessages.forEach(message => {
    const isOutgoing = message.senderId === memberData.id;
    const otherPersonId = isOutgoing ? message.recipientId : message.senderId;
    
    if (!conversations.has(otherPersonId)) {
      conversations.set(otherPersonId, {
        otherPersonId,
        otherPersonName: getSenderName(otherPersonId),
        otherPersonAvatar: getSenderAvatar(otherPersonId),
        lastMessage: message,
        unreadCount: !isOutgoing && !message.read ? 1 : 0,
        messages: [message]
      });
    } else {
      const conversation = conversations.get(otherPersonId)!;
      conversation.messages.push(message);
      
      // Update last message if this one is newer
      if (new Date(message.timestamp) > new Date(conversation.lastMessage.timestamp)) {
        conversation.lastMessage = message;
      }
      
      // Count unread messages
      if (!isOutgoing && !message.read) {
        conversation.unreadCount += 1;
      }
    }
  });
  
  return Array.from(conversations.values());
};

export default function AgencyMemberMessagesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [conversationType, setConversationType] = useState<'all' | 'clients' | 'team'>('all');
  const [sortBy, setSortBy] = useState<string>('recent');
  
  const conversationGroups = getConversationGroups();
  
  // Filter conversation groups
  const filteredConversations = conversationGroups
    .filter(conversation => {
      // Filter by conversation type
      if (conversationType === 'clients') {
        const isClient = mockClients.some(client => client.id === conversation.otherPersonId);
        if (!isClient) return false;
      } else if (conversationType === 'team') {
        const isTeamMember = mockAgencyMembers.some(member => member.id === conversation.otherPersonId);
        if (!isTeamMember) return false;
      }
      
      // Filter by search term
      return conversation.otherPersonName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conversation.lastMessage.content.toLowerCase().includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => {
      if (sortBy === 'recent') {
        return new Date(b.lastMessage.timestamp).getTime() - 
               new Date(a.lastMessage.timestamp).getTime();
      } else if (sortBy === 'unread') {
        return b.unreadCount - a.unreadCount;
      } else if (sortBy === 'alphabetical') {
        return a.otherPersonName.localeCompare(b.otherPersonName);
      }
      return 0;
    });
  
  // Function to format timestamp
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const diffDays = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: 'numeric',
      }).format(date);
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
    } else {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
      }).format(date);
    }
  };
  
  // Function to truncate message content
  const truncateMessage = (content: string, maxLength: number = 60) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Messages</h1>
        <div className="flex items-center gap-2">
          <Button asChild>
            <Link href="/agency-member/messages/new">
              <Plus className="h-4 w-4 mr-2" /> New Message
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
                {conversationType === 'all' ? 'All Conversations' : 
                 conversationType === 'clients' ? 'Clients' : 'Team Members'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setConversationType('all')}>
                All Conversations
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setConversationType('clients')}>
                Clients
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setConversationType('team')}>
                Team Members
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                {sortBy === 'recent' ? 'Recent' : sortBy === 'unread' ? 'Unread' : 'A-Z'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setSortBy('recent')}>
                Most Recent
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('unread')}>
                Unread First
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('alphabetical')}>
                Alphabetical
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Messages list */}
      <div className="grid grid-cols-1 gap-4">
        {filteredConversations.length > 0 ? (
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {filteredConversations.map(conversation => (
                  <Link 
                    key={conversation.otherPersonId} 
                    href={`/agency-member/messages/${conversation.otherPersonId}`}
                    className="block hover:bg-muted/40 transition-colors"
                  >
                    <div className="p-4 flex items-start gap-4">
                      <div className="relative">
                        <Avatar className="h-12 w-12">
                          <img src={conversation.otherPersonAvatar} alt={conversation.otherPersonName} />
                        </Avatar>
                        {conversation.unreadCount > 0 && (
                          <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <h3 className="font-medium">{conversation.otherPersonName}</h3>
                          <span className="text-xs text-muted-foreground">
                            {formatTime(conversation.lastMessage.timestamp)}
                          </span>
                        </div>
                        
                        <p className={cn(
                          "text-sm line-clamp-1",
                          conversation.unreadCount > 0 ? "font-medium" : "text-muted-foreground"
                        )}>
                          {conversation.lastMessage.senderId === memberData.id && 'You: '}
                          {truncateMessage(conversation.lastMessage.content)}
                        </p>
                        
                        <div className="mt-1 flex items-center gap-2">
                          {mockClients.some(client => client.id === conversation.otherPersonId) ? (
                            <Badge variant="outline" className="text-xs">Client</Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">Team</Badge>
                          )}
                          
                          {conversation.lastMessage.attachments > 0 && (
                            <span className="text-xs text-muted-foreground flex items-center">
                              <span className="inline-block h-1 w-1 rounded-full bg-muted-foreground mr-1"></span>
                              {conversation.lastMessage.attachments} attachment{conversation.lastMessage.attachments > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="p-8 text-center">
            <div className="flex flex-col items-center">
              <MessageSquare className="h-10 w-10 text-muted-foreground/60 mb-4" />
              <h3 className="text-lg font-medium">No conversations found</h3>
              <p className="text-muted-foreground">Start a new conversation with a client or team member.</p>
              <Button asChild className="mt-4">
                <Link href="/agency-member/messages/new">
                  <Plus className="h-4 w-4 mr-2" /> New Message
                </Link>
              </Button>
            </div>
          </Card>
        )}
      </div>
      
      {/* Quick Contact List */}
      {filteredConversations.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Frequent Contacts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {/* Show 5 most frequent contacts */}
              {conversationGroups
                .sort((a, b) => b.messages.length - a.messages.length)
                .slice(0, 5)
                .map(contact => (
                  <Link 
                    key={contact.otherPersonId} 
                    href={`/agency-member/messages/${contact.otherPersonId}`}
                    className="flex flex-col items-center gap-2"
                  >
                    <div className="relative">
                      <Avatar className="h-14 w-14">
                        <img src={contact.otherPersonAvatar} alt={contact.otherPersonName} />
                      </Avatar>
                      {contact.unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {contact.unreadCount}
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-medium text-center">
                      {contact.otherPersonName.split(' ')[0]}
                    </span>
                  </Link>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 