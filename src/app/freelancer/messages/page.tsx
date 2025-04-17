"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Plus,
  Filter,
  Send,
  Clock,
  Mail,
  MessagesSquare,
  User,
  Users,
  MoreHorizontal,
  ChevronRight
} from "lucide-react";
import Link from 'next/link';
import { mockFreelancer, mockMessages, mockClients, mockAgencyMembers } from '@/lib/mock-data';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Types
interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  email: string;
  role?: string;
}

interface Conversation {
  id: string;
  participants: string[];
  lastMessageTime: Date;
  unreadCount: number;
}

export default function FreelancerMessagesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  
  const freelancerData = mockFreelancer;
  
  // Create conversations from messages
  const conversations: Conversation[] = mockMessages.reduce((convos, message) => {
    // Check if message and participants exist before trying to access them
    if (!message || !message.participants || !message.participants.includes(freelancerData.id)) {
      return convos;
    }
    
    // Find the existing conversation or create a new one
    const convoId = message.conversationId;
    const existingConvo = convos.find(c => c.id === convoId);
    
    if (existingConvo) {
      // Update last message time if this message is newer
      if (message.timestamp > existingConvo.lastMessageTime) {
        existingConvo.lastMessageTime = message.timestamp;
      }
      
      // Count unread messages
      if (!message.readBy || !message.readBy.includes(freelancerData.id)) {
        existingConvo.unreadCount++;
      }
      
      return convos;
    } else {
      // Create new conversation
      const newConvo: Conversation = {
        id: convoId,
        participants: message.participants,
        lastMessageTime: message.timestamp,
        unreadCount: message.readBy && message.readBy.includes(freelancerData.id) ? 0 : 1
      };
      
      return [...convos, newConvo];
    }
  }, [] as Conversation[]);

  // Sort conversations by most recent message
  conversations.sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());

  // Filter conversations by search term
  const filteredConversations = conversations.filter(convo => {
    // Get other participants (not the freelancer)
    const otherParticipantIds = convo.participants.filter(p => p !== freelancerData.id);
    
    // Find names of other participants
    const otherParticipants = otherParticipantIds.map(id => {
      // Try to find in clients
      const client = mockClients.find(c => c.id === id);
      if (client) return client.name;
      
      // Try to find in agency members
      const agencyMember = mockAgencyMembers.find(a => a.id === id);
      if (agencyMember) return agencyMember.name;
      
      return '';
    });
    
    // Check if any participant name matches search
    return otherParticipants.some(name => 
      name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Get user info by ID
  const getUserById = (userId: string): UserProfile | null => {
    // Check if it's the current freelancer
    if (userId === freelancerData.id) {
      return {
        id: freelancerData.id,
        name: freelancerData.name,
        avatar: freelancerData.avatar,
        email: freelancerData.email,
        role: 'Freelancer'
      };
    }
    
    // Check if it's a client
    const client = mockClients.find(c => c.id === userId);
    if (client) {
      return {
        id: client.id,
        name: client.name,
        avatar: client.avatar,
        email: client.email,
        role: 'Client'
      };
    }
    
    // Check if it's an agency member
    const agencyMember = mockAgencyMembers.find(a => a.id === userId);
    if (agencyMember) {
      return {
        id: agencyMember.id,
        name: agencyMember.name,
        avatar: agencyMember.avatar,
        email: agencyMember.email,
        role: agencyMember.role
      };
    }
    
    return null;
  };

  // Get other participants in a conversation (not including the freelancer)
  const getOtherParticipants = (convo: Conversation): UserProfile[] => {
    const otherParticipantIds = convo.participants.filter(p => p !== freelancerData.id);
    return otherParticipantIds
      .map(id => getUserById(id))
      .filter(user => user !== null) as UserProfile[];
  };

  // Format date function
  const formatDate = (date: Date) => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    
    // Same day
    if (date.toDateString() === now.toDateString()) {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true
      }).format(date);
    }
    
    // Yesterday
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    
    // Within the last week
    if (now.getTime() - date.getTime() < 7 * 24 * 60 * 60 * 1000) {
      return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
    }
    
    // Otherwise format as date
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  // Get conversation preview (latest message)
  const getConversationPreview = (convoId: string): string => {
    const convoMessages = mockMessages
      .filter(msg => msg.conversationId === convoId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    
    if (convoMessages.length === 0) return '';
    
    const latestMessage = convoMessages[0];
    const sender = getUserById(latestMessage.senderId);
    const senderName = sender ? (latestMessage.senderId === freelancerData.id ? 'You' : sender.name.split(' ')[0]) : 'Unknown';
    
    // Truncate message content if too long
    const content = latestMessage.content.length > 40 
      ? latestMessage.content.substring(0, 40) + '...' 
      : latestMessage.content;
    
    return `${senderName}: ${content}`;
  };

  // Get frequently contacted users
  const getFrequentContacts = (): UserProfile[] => {
    // Count occurrences of each user in conversations
    const contactCounts: Record<string, number> = {};
    
    mockMessages.forEach(message => {
      if (message && message.participants && message.participants.includes(freelancerData.id)) {
        // Get the other participant(s)
        const otherParticipants = message.participants.filter(p => p !== freelancerData.id);
        
        otherParticipants.forEach(participantId => {
          if (participantId in contactCounts) {
            contactCounts[participantId]++;
          } else {
            contactCounts[participantId] = 1;
          }
        });
      }
    });
    
    // Convert to array, sort by count, and get user profiles
    return Object.entries(contactCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => getUserById(id))
      .filter(user => user !== null) as UserProfile[];
  };
  
  const frequentContacts = getFrequentContacts();
  
  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)]">
      {/* Conversations sidebar */}
      <div className="md:w-[350px] border-r p-4 flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Messages</h2>
          <Button size="sm" asChild>
            <Link href="/freelancer/messages/new">
              <Plus className="h-4 w-4 mr-2" />
              New
            </Link>
          </Button>
        </div>
        
        <div className="relative mb-4">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search messages..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {/* Quick contacts */}
        {frequentContacts.length > 0 && (
          <div className="mb-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Quick Contact</h3>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {frequentContacts.map(contact => (
                <Link 
                  key={contact.id}
                  href={`/freelancer/messages/${contact.id}`}
                  className="flex flex-col items-center min-w-[64px]"
                >
                  <Avatar className="h-12 w-12 mb-1">
                    <img src={contact.avatar} alt={contact.name} />
                  </Avatar>
                  <span className="text-xs truncate w-full text-center">{contact.name.split(' ')[0]}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        
        {/* Conversations list */}
        {filteredConversations.length > 0 ? (
          <div className="overflow-y-auto flex-1">
            {filteredConversations.map(convo => {
              const otherParticipants = getOtherParticipants(convo);
              const mainParticipant = otherParticipants[0]; // For simplicity, show first participant
              
              return (
                <Link 
                  key={convo.id}
                  href={`/freelancer/messages/${convo.id}`}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg transition-colors",
                    selectedConversation === convo.id ? "bg-muted" : "hover:bg-muted/50"
                  )}
                >
                  <Avatar className="h-10 w-10 mt-1">
                    {otherParticipants.length === 1 ? (
                      <img src={mainParticipant.avatar} alt={mainParticipant.name} />
                    ) : (
                      <div className="flex items-center justify-center h-full w-full bg-primary text-primary-foreground">
                        <Users className="h-5 w-5" />
                      </div>
                    )}
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="font-medium truncate">
                        {otherParticipants.length === 1 
                          ? mainParticipant.name 
                          : `${mainParticipant.name} + ${otherParticipants.length - 1} others`}
                      </h3>
                      <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                        {formatDate(convo.lastMessageTime)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {getConversationPreview(convo.id)}
                    </p>
                    {convo.unreadCount > 0 && (
                      <div className="flex justify-end mt-1">
                        <Badge className="text-xs h-5 w-5 flex items-center justify-center p-0 rounded-full">
                          {convo.unreadCount}
                        </Badge>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <MessagesSquare className="h-10 w-10 text-muted-foreground/60 mb-4" />
            {searchTerm ? (
              <>
                <h3 className="text-lg font-medium">No conversations found</h3>
                <p className="text-muted-foreground">No messages matching your search.</p>
              </>
            ) : (
              <>
                <h3 className="text-lg font-medium">No conversations yet</h3>
                <p className="text-muted-foreground">Start a conversation with a client or team member.</p>
                <Button className="mt-4" asChild>
                  <Link href="/freelancer/messages/new">
                    <Plus className="h-4 w-4 mr-2" />
                    New Message
                  </Link>
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      
      {/* Message view / Empty state */}
      <div className="flex-1 p-4 flex flex-col items-center justify-center text-center">
        <Mail className="h-12 w-12 text-muted-foreground/60 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Your Messages</h2>
        <p className="text-muted-foreground max-w-md">
          Select a conversation from the sidebar or start a new conversation to send messages.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/freelancer/messages/new">
            <Plus className="h-4 w-4 mr-2" />
            Start a New Conversation
          </Link>
        </Button>
      </div>
    </div>
  );
}