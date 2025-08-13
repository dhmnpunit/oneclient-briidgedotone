"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Send,
  File,
  MessageSquare
} from "lucide-react";
import { FolderIcon, PaperClipIcon } from "@heroicons/react/24/solid";
import { cn } from '@/lib/utils';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { Id } from '../../../../convex/_generated/dataModel';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Define message interface
interface Message {
  id: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
  readStatus?: 'read' | 'delivered' | 'sent';
  attachments?: {
    type: 'image' | 'file';
    url: string;
    name?: string;
  }[];
}

// Define contact interface that can be either team member or client
interface Contact {
  id: string;
  name: string;
  email: string;
  avatar: string;
  type: 'team' | 'client' | 'project-group';
  role?: string;
  company?: string;
  avatarColors?: string[];
}

// Define conversation interface
interface Conversation {
  id: string;
  contactId: string;
  contactName: string;
  contactType: 'team' | 'client' | 'project-group';
  avatarSrc: string;
  avatarColors?: string[];
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
  messages: Message[];
}

// Generate avatar URL for team members using DiceBear with micah style
const getTeamMemberAvatar = (name: string) => {
  const seed = name.toLowerCase().replace(/\s+/g, '-');
  return `https://api.dicebear.com/7.x/micah/svg?seed=${seed}`;
};


export default function MessagesPage() {
  const { user } = useUser();
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Get real conversations from database
  const realConversations = useQuery(api.messages.getConversationsForUser) || [];
  const sendMessageMutation = useMutation(api.messages.sendMessage);
  const markAsReadMutation = useMutation(api.messages.markMessagesAsRead);
  const createConversationMutation = useMutation(api.messages.createDirectConversation);

  // Get client's projects to discover team members (same logic as projects page)
  const clientProjects = useQuery(
    api.projects.getProjectsByClient,
    user?.id ? { clientId: user.id } : "skip"
  ) || [];

  // Get messages for active conversation (skip for team conversations until they're real)
  const activeMessages = useQuery(
    api.messages.getMessagesForConversation,
    activeConversation && !activeConversation.id.startsWith('team-') 
      ? { conversationId: activeConversation.id as Id<"conversations"> } 
      : "skip"
  ) || [];

  // Create conversations from team members (no state, just computed)
  const conversations = React.useMemo(() => {
    if (!clientProjects || clientProjects.length === 0) {
      return [];
    }

    // Extract unique team members from all client projects
    const teamMembers = new Map();
    clientProjects.forEach(project => {
      project.teamMembers?.forEach(member => {
        teamMembers.set(member.id, member);
      });
    });

    // Convert to conversations format
    return Array.from(teamMembers.values()).map(member => ({
      id: `team-${member.id}`,
      contactId: member.id,
      contactName: member.name,
      contactType: 'team' as const,
      avatarSrc: getTeamMemberAvatar(member.name),
      lastMessage: 'Click to start conversation',
      timestamp: new Date().toISOString(),
      unreadCount: 0,
      isActive: false,
      messages: []
    }));
  }, [clientProjects]);

  // Format timestamp
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = date.toDateString() === yesterday.toDateString();
      
      if (isYesterday) {
        return 'Yesterday';
      } else {
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
      }
    }
  };

  // Filter conversations by search term
  const filteredConversations = conversations.filter(conversation => {
    if (searchTerm.trim() === "") return true;
    return conversation.contactName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Filter conversations by tab
  const displayedConversations = filteredConversations.filter(conversation => {
    if (activeTab === "all") return true;
    if (activeTab === "agency") return conversation.contactType === 'team';
    if (activeTab === "projects") return conversation.contactType === 'project-group';
    return true;
  });

  // Select a conversation
  const selectConversation = async (conversation: Conversation) => {
    setActiveConversation(conversation);
    
    // Skip database calls for team conversations (they're not real yet)
    if (conversation.id.startsWith('team-')) {
      console.log('Selected team member for messaging:', conversation.contactName);
      return;
    }
    
    // Mark messages as read in database for real conversations only
    if (markAsReadMutation) {
      try {
        await markAsReadMutation({ conversationId: conversation.id as Id<"conversations"> });
      } catch (error) {
        console.error("Failed to mark messages as read:", error);
      }
    }
  };

  // Send a message
  const sendMessage = async () => {
    if (!activeConversation || newMessage.trim() === "" || !sendMessageMutation) return;

    // Skip sending for team conversations (they're not real yet)
    if (activeConversation.id.startsWith('team-')) {
      console.log('Would send message to team member:', activeConversation.contactName, 'Message:', newMessage.trim());
      setNewMessage("");
      return;
    }

    try {
      await sendMessageMutation({
        conversationId: activeConversation.id as Id<"conversations">,
        content: newMessage.trim(),
      });
      setNewMessage("");
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const getReadStatusIcon = (status?: 'read' | 'delivered' | 'sent') => {
    // You can add more sophisticated read status icons here (e.g., double ticks)
    if (status === 'read') return <span className="text-blue-500">✓✓</span>;
    if (status === 'delivered') return <span>✓✓</span>;
    return <span>✓</span>;
  };
  
  return (
    <div className="flex h-full border-t"> 
      {/* Sidebar */}
      <div className="w-80 border-r flex flex-col bg-white">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-300">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Messages</h2>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search contacts..." 
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="mt-4">
             <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
               <TabsList className="grid w-full grid-cols-3 h-9">
                 <TabsTrigger value="all" className="text-xs h-7">All</TabsTrigger>
                 <TabsTrigger value="agency" className="text-xs h-7">Agency</TabsTrigger>
                 <TabsTrigger value="projects" className="text-xs h-7">Projects</TabsTrigger>
               </TabsList>
             </Tabs>
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto">
          {displayedConversations.map(conv => (
            <button 
              key={conv.id} 
              onClick={() => selectConversation(conv)} 
              className={cn(
                "flex items-center w-full p-3 text-left hover:bg-gray-50 focus:outline-none focus:bg-gray-100", 
                conv.isActive ? "bg-gray-100" : ""
              )}
            >
              <div className="relative mr-3">
                 {conv.contactType === 'project-group' ? (
                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                       <FolderIcon className="h-6 w-6 text-gray-500" />
                    </div>
                 ) : (
                   <Avatar className="h-10 w-10">
                      <AvatarImage src={conv.avatarSrc} alt={conv.contactName} />
                      <AvatarFallback>{conv.contactName.charAt(0)}</AvatarFallback>
                   </Avatar>
                 )}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-medium truncate">{conv.contactName}</h3>
                  <span className="text-xs text-gray-500">{formatTimestamp(conv.timestamp)}</span>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <p className="text-xs text-gray-500 truncate">{conv.lastMessage}</p>
                  {conv.unreadCount > 0 && (
                    <Badge variant="default" className="h-5 px-1.5 text-xs leading-none">
                      {conv.unreadCount}
                    </Badge>
                  )}
                </div>
              </div>
            </button>
          ))}
          {displayedConversations.length === 0 && (
              <div className="p-4 text-center text-gray-500 text-sm">
                  No conversations found for this filter.
              </div>
          )}
        </div>
      </div>
      
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b bg-white flex justify-between items-center h-[73px]">
              <div className="flex items-center">
                 {activeConversation.contactType === 'project-group' ? (
                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center mr-3">
                       <FolderIcon className="h-6 w-6 text-gray-500" />
                    </div>
                 ) : (
                   <Avatar className="h-10 w-10 mr-3">
                      <AvatarImage src={activeConversation.avatarSrc} alt={activeConversation.contactName} />
                      <AvatarFallback>{activeConversation.contactName.charAt(0)}</AvatarFallback>
                   </Avatar>
                 )}
                <div>
                  <h3 className="font-semibold">{activeConversation.contactName}</h3>
                  <p className="text-xs text-gray-500">
                     {activeConversation.contactType === 'project-group' 
                        ? 'Project Group Chat'
                        : (activeConversation.isActive ? "Online" : "Offline")
                     }
                  </p>
                </div>
              </div>
            </div>
            
            {/* Message List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeConversation.messages.map(msg => (
                <div key={msg.id} className={cn("flex", msg.isOwn ? "justify-end" : "justify-start")}>
                  <div className={cn(
                      "max-w-xs lg:max-w-md px-3 py-2 rounded-lg", 
                      msg.isOwn ? "bg-primary text-primary-foreground" : "bg-white border"
                  )}>
                     {msg.attachments?.map((att, index) => (
                        <div key={index} className="mb-1">
                           {att.type === 'image' ? (
                             <img src={att.url} alt="Attachment" className="rounded max-w-full h-auto" />
                           ) : (
                             <div className="flex items-center p-2 bg-gray-100 rounded hover:bg-gray-200">
                                <File className="h-5 w-5 mr-2 text-gray-600" />
                                <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 underline">
                                   {att.name || 'Attached File'}
                                </a>
                             </div>
                          )}
                        </div>
                     ))}
                    <p className="text-sm">{msg.content}</p>
                    <div className={cn(
                        "text-xs mt-1 flex items-center",
                        msg.isOwn ? "text-primary-foreground/70 justify-end" : "text-gray-500 justify-start"
                    )}>
                      <span>{formatTimestamp(msg.timestamp)}</span>
                      {msg.isOwn && msg.readStatus && <span className="ml-1">{getReadStatusIcon(msg.readStatus)}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t bg-white">
              <div className="relative flex items-center">
                <Button variant="ghost" size="icon" className="absolute left-1">
                  <PaperClipIcon className="h-5 w-5 text-gray-500" />
                </Button>
                <Input 
                  placeholder="Type a message..." 
                  className="pl-10 pr-20 rounded-full h-10" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => { if (e.key === 'Enter') sendMessage(); }}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className="absolute right-1 rounded-full w-8 h-8"
                  onClick={sendMessage}
                  disabled={newMessage.trim() === ""}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
             <div className="text-center">
                <MessageSquare className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <p>Select a conversation to start messaging</p>
             </div>
            </div>
          )}
      </div>
    </div>
  );
} 