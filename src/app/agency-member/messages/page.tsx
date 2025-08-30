"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { 
  Search, 
  PlusCircle, 
  Send,
  Paperclip,
  Phone,
  Video,
  Info,
  ImageIcon,
  File,
  MessageSquare
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import BoringAvatar from "boring-avatars";
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { Id } from '../../../../convex/_generated/dataModel';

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
  type: 'team' | 'client';
  role?: string;
  company?: string;
  avatarColors?: string[];
}

// Define conversation interface
interface Conversation {
  id: string;
  contactId: string;
  contactName: string;
  contactType: 'team' | 'client';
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

// Define color palettes for client avatars
const avatarColorPalettes = [
  ["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"],
  ["#A0B9C6", "#7A9CA5", "#6C7E8E", "#4B5A72", "#324267"],
  ["#F5BB9C", "#EE9480", "#EB6877", "#D83F87", "#A91CF0"],
  ["#5E7CE2", "#72A1ED", "#7CCAED", "#92F2DA", "#B8F7D4"],
  ["#6FD08C", "#A2E665", "#CAF7CE", "#E2F6D3", "#F9F7D3"]
];

// Generate a consistent color palette for each client
const getClientAvatarColors = (name: string) => {
  // Create a simple hash of the name to get a consistent palette index
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const paletteIndex = hash % avatarColorPalettes.length;
  return avatarColorPalettes[paletteIndex];
};

function MessagesContent() {
  const { user } = useUser();
  const searchParams = useSearchParams();
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Parse URL parameters for context
  const taskId = searchParams.get('task');
  const projectId = searchParams.get('project');
  const isHelpRequest = searchParams.get('help') === 'true';
  const isIssueReport = searchParams.get('issue') === 'true';
  const targetUserId = searchParams.get('user');

  // Get real conversations from database
  const conversations = useQuery(api.messages.getConversationsForUser) || [];
  const sendMessageMutation = useMutation(api.messages.sendMessage);
  const markAsReadMutation = useMutation(api.messages.markMessagesAsRead);
  const createConversationMutation = useMutation(api.messages.createDirectConversation);

  // Get member's assigned projects for filtering conversations
  const assignedProjects = useQuery(
    api.projects.getProjectsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];

  // Get all team members (agency owner and other agency members)
  const allTeamMembers = useQuery(api.messages.getAllUsers) || [];
  const teamMembers = allTeamMembers.filter(u => 
    u?.clerkId !== user?.id && 
    (u?.businessRole === 'agency_owner' || u?.businessRole === 'agency_member')
  );

  // Get clients from assigned projects
  const clientIds = assignedProjects.map(p => p.clientId).filter(Boolean);
  const assignedClients = useQuery(
    api.messages.getUsersByClerkIds,
    clientIds.length > 0 ? { clerkIds: clientIds } : "skip"
  ) || [];

  // Get context data based on URL parameters
  const contextTask = useQuery(
    api.tasks.getTasksForUser, 
    taskId && user?.id ? { userId: user.id } : "skip"
  );
  const contextProject = useQuery(
    api.projects.getProjectsByOwner,
    projectId && user?.id ? { ownerId: user.id } : "skip"
  );


  // Get all unique participant IDs from conversations, filtered by project assignments
  const participantIds = useMemo(() => {
    const ids = new Set<string>();
    conversations.forEach(conv => {
      conv.participants.forEach((p: string) => {
        if (p !== user?.id) {
          // Only include participants who are in assigned projects or are agency team members
          ids.add(p);
        }
      });
    });
    return Array.from(ids);
  }, [conversations, user?.id]);
  
  // Get user details for all participants
  const participantUsers = useQuery(
    api.messages.getUsersByClerkIds,
    participantIds.length > 0 ? { clerkIds: participantIds } : "skip"
  ) || [];

  // Get messages for active conversation (skip for virtual conversations)
  const activeMessages = useQuery(
    api.messages.getMessagesForConversation,
    activeConversation && !activeConversation.id.startsWith('virtual_') 
      ? { conversationId: activeConversation.id as Id<"conversations"> } 
      : "skip"
  ) || [];

  // Create a combined list of all available contacts (team members + assigned clients)
  const availableContacts = useMemo(() => {
    const contacts: Contact[] = [];
    
    // Add team members
    teamMembers.forEach(member => {
      if (member) {
        contacts.push({
          id: member.clerkId,
          name: member.name || member.email || 'Unknown User',
          email: member.email || '',
          avatar: getTeamMemberAvatar(member.name || member.email || 'Unknown'),
          type: 'team',
          role: member.businessRole || 'team'
        });
      }
    });
    
    // Add assigned clients
    assignedClients.forEach(client => {
      if (client) {
        contacts.push({
          id: client.clerkId,
          name: client.name || client.email || 'Unknown User',
          email: client.email || '',
          avatar: '',
          type: 'client',
          role: client.businessRole || 'client',
          company: client.agencyId || 'Company',
          avatarColors: getClientAvatarColors(client.name || client.email || 'Unknown')
        });
      }
    });
    
    return contacts;
  }, [teamMembers, assignedClients]);

  // Check if all required data is loaded to prevent flickering
  const isDataReady = useMemo(() => {
    // If no conversations, we're ready to show empty state
    if (conversations.length === 0) return true;
    
    // If we have conversations but no participant IDs needed, we're ready
    if (participantIds.length === 0) return true;
    
    // If we have participant IDs but participantUsers is still loading, wait
    if (participantIds.length > 0 && (!participantUsers || participantUsers.length === 0)) {
      return false;
    }
    
    return true;
  }, [conversations, participantIds, participantUsers]);

  // Convert database conversations and add virtual conversations for available contacts
  const formattedConversations: Conversation[] = useMemo(() => {
    if (!isDataReady) return [];
    
    const conversationMap = new Map<string, Conversation>();
    
    // First, add existing conversations
    conversations.forEach((conv) => {
      const otherParticipantId = conv.participants.find((p: string) => p !== user?.id);
      if (!otherParticipantId) return;
      
      const participantUser = participantUsers.find(u => u?.clerkId === otherParticipantId);
      const contactType = participantUser?.businessRole === 'client' ? 'client' : 'team';
      const contactName = participantUser?.name || participantUser?.email || 'Unknown User';
      
      conversationMap.set(otherParticipantId, {
        id: conv._id,
        contactId: otherParticipantId,
        contactName,
        contactType,
        avatarSrc: contactType !== 'client' ? getTeamMemberAvatar(contactName) : '',
        avatarColors: contactType === 'client' ? getClientAvatarColors(contactName) : undefined,
        lastMessage: conv.lastMessage || 'No messages yet',
        timestamp: new Date(conv.lastMessageAt || conv.createdAt).toISOString(),
        unreadCount: conv.unreadCount || 0,
        isActive: false,
        messages: []
      });
    });
    
    // Then, add virtual conversations for available contacts not already in conversations
    availableContacts.forEach((contact) => {
      if (!conversationMap.has(contact.id)) {
        conversationMap.set(contact.id, {
          id: `virtual_${contact.id}`,
          contactId: contact.id,
          contactName: contact.name,
          contactType: contact.type,
          avatarSrc: contact.type === 'team' ? contact.avatar : '',
          avatarColors: contact.avatarColors,
          lastMessage: 'Click to start conversation',
          timestamp: new Date().toISOString(),
          unreadCount: 0,
          isActive: false,
          messages: []
        });
      }
    });
    
    return Array.from(conversationMap.values());
  }, [isDataReady, conversations, availableContacts, participantUsers, user?.id]);

  // Initialize with first conversation if available, or select based on URL context
  useEffect(() => {
    if (!isDataReady || formattedConversations.length === 0) return;

    // If URL has a specific user target, find that conversation
    if (targetUserId) {
      const targetConversation = formattedConversations.find(
        conv => conv.contactId === targetUserId
      );
      if (targetConversation) {
        setActiveConversation(targetConversation);
        return;
      }
    }

    // If URL has project context, try to find agency owner conversation
    if (projectId) {
      const ownerConversation = formattedConversations.find(
        conv => conv.contactType === 'team' // Assuming agency owner would be in team conversations
      );
      if (ownerConversation) {
        setActiveConversation(ownerConversation);
        return;
      }
    }

    // Default: select first conversation
    if (!activeConversation) {
      setActiveConversation(formattedConversations[0]);
    }
  }, [isDataReady, formattedConversations.length, targetUserId, projectId, activeConversation]);

  // Convert database messages to UI format
  const formattedMessages: Message[] = activeMessages.map((msg) => ({
    id: msg._id,
    content: msg.content,
    timestamp: new Date(msg.timestamp).toISOString(),
    isOwn: msg.senderId === user?.id,
    readStatus: (msg.readStatus as 'read' | 'delivered' | 'sent') || (msg.senderId === user?.id ? 'sent' : 'read')
  }));

  // Update active conversation with formatted messages
  useEffect(() => {
    if (activeConversation && formattedMessages.length > 0) {
      setActiveConversation(prev => prev ? { ...prev, messages: formattedMessages } : null);
    }
  }, [formattedMessages.length, activeConversation?.id]);

  // Pre-fill message based on URL context
  useEffect(() => {
    if (!activeConversation) return;

    let contextMessage = "";
    
    if (taskId && isHelpRequest) {
      const task = contextTask?.find(t => t._id === taskId);
      contextMessage = task 
        ? `Hi! I need help with the task: "${task.title}". Could you please assist me?`
        : `Hi! I need help with a task. Could you please assist me?`;
    } else if (taskId && isIssueReport) {
      const task = contextTask?.find(t => t._id === taskId);
      contextMessage = task
        ? `Hi! I want to report an issue with the task: "${task.title}". `
        : `Hi! I want to report an issue with a task. `;
    } else if (projectId) {
      const project = contextProject?.find(p => p._id === projectId);
      contextMessage = project
        ? `Hi! I wanted to discuss the project: "${project.title}". `
        : `Hi! I wanted to discuss a project. `;
    }

    if (contextMessage && newMessage === "") {
      setNewMessage(contextMessage);
    }
  }, [activeConversation, taskId, projectId, isHelpRequest, isIssueReport, contextTask, contextProject]);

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
  const filteredConversations = formattedConversations.filter(conversation => {
    if (searchTerm.trim() === "") return true;
    return conversation.contactName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Filter conversations by tab
  const displayedConversations = filteredConversations.filter(conversation => {
    if (activeTab === "all") return true;
    if (activeTab === "team") return conversation.contactType === 'team';
    if (activeTab === "clients") return conversation.contactType === 'client';
    return true;
  });

  // Select a conversation
  const selectConversation = async (conversation: Conversation) => {
    // Handle virtual conversations by creating real conversation first
    if (conversation.id.startsWith('virtual_') && createConversationMutation) {
      try {
        const participantId = conversation.id.replace('virtual_', '');
        const realConversationId = await createConversationMutation({ participantId });
        
        // Update the conversation with real ID
        const updatedConversation = {
          ...conversation,
          id: realConversationId,
          lastMessage: 'No messages yet'
        };
        setActiveConversation(updatedConversation);
        return;
      } catch (error) {
        console.error("Failed to create conversation:", error);
        return;
      }
    }
    
    setActiveConversation(conversation);
    // Mark messages as read in database (skip for virtual conversations)
    if (markAsReadMutation && !conversation.id.startsWith('virtual_')) {
      try {
        await markAsReadMutation({ conversationId: conversation.id as Id<"conversations"> });
      } catch (error) {
        console.error("Failed to mark messages as read:", error);
      }
    }
  };

  // Send a message
  const handleSendMessage = async () => {
    if (!activeConversation || newMessage.trim() === "" || !sendMessageMutation) return;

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

  // Get read status icon
  const getReadStatusIcon = (status?: 'read' | 'delivered' | 'sent') => {
    if (!status) return null;
    return (
      <div className="text-xs text-gray-500">
        {status === 'read' && <div className="text-blue-500">✓✓</div>}
        {status === 'delivered' && <div>✓✓</div>}
        {status === 'sent' && <div>✓</div>}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 border-r flex flex-col bg-white">
          <div className="p-4 flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Messages</h2>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input 
                type="text" 
                placeholder="Search" 
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Tabs defaultValue="all" onValueChange={setActiveTab}>
              <TabsList className="w-full">
                <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
                <TabsTrigger value="team" className="flex-1">Team</TabsTrigger>
                <TabsTrigger value="clients" className="flex-1">Clients</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex-1 overflow-y-auto">
            {!isDataReady ? (
              <div className="p-4 text-center text-gray-500">
                <div className="animate-pulse space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3">
                      <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : displayedConversations.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                {formattedConversations.length === 0 
                  ? (
                      <div>
                        <div className="text-sm font-medium mb-2">No conversations available</div>
                        <div className="text-xs">
                          You can only message stakeholders from your assigned projects.
                          <br />Contact your agency owner to get project assignments.
                        </div>
                      </div>
                    )
                  : "No conversations found"
                }
              </div>
            ) : (
              <div className="space-y-0.5">
                {displayedConversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={cn(
                      "flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50",
                      activeConversation?.id === conversation.id && "bg-gray-100 hover:bg-gray-100"
                    )}
                    onClick={() => selectConversation(conversation)}
                  >
                    <div className="relative">
                      {conversation.contactType === 'team' ? (
                        <Avatar>
                          <AvatarImage src={conversation.avatarSrc} />
                          <AvatarFallback>
                            {conversation.contactName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        <div className="h-10 w-10 rounded-full overflow-hidden">
                          <BoringAvatar
                            size={40}
                            name={conversation.contactName}
                            variant="marble"
                            colors={conversation.avatarColors || avatarColorPalettes[0]}
                          />
                        </div>
                      )}
                      {conversation.contactType === 'team' && (
                        <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <div className="font-medium truncate flex items-center gap-1.5">
                          {conversation.contactName}
                          {conversation.contactType === 'team' ? (
                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200 font-normal py-0 h-5">Team</Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200 font-normal py-0 h-5">Client</Badge>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 whitespace-nowrap">
                          {formatTimestamp(conversation.timestamp)}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-500 truncate">
                          {conversation.lastMessage}
                        </div>
                        {conversation.unreadCount > 0 && (
                          <Badge variant="default" className="ml-2 h-5 w-5 p-0 flex items-center justify-center rounded-full">
                            {conversation.unreadCount}
                          </Badge>
                        )}
                      </div>
                      {conversation.contactType === 'team' && (
                        <div className="text-xs text-gray-400">
                          Team • {participantUsers.find(u => u?.clerkId === conversation.contactId)?.businessRole || 'Member'}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat area */}
        {activeConversation ? (
          <div className="flex-1 flex flex-col bg-white">
            {/* Chat header */}
            <div className="border-b p-4 flex flex-col gap-2">
              {/* Context indicator */}
              {(taskId || projectId) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                  <div className="text-xs text-blue-600 font-medium">
                    {taskId && isHelpRequest && "🆘 Help Request"}
                    {taskId && isIssueReport && "⚠️ Issue Report"}
                    {projectId && "💼 Project Discussion"}
                    {targetUserId && "👤 Direct Message"}
                  </div>
                  <div className="text-xs text-blue-500 mt-1">
                    {taskId && contextTask?.find(t => t._id === taskId)?.title}
                    {projectId && contextProject?.find(p => p._id === projectId)?.title}
                  </div>
                </div>
              )}
              
              <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                {activeConversation.contactType === 'team' ? (
                  <Avatar className="ring-2 ring-blue-200">
                    <AvatarImage src={activeConversation.avatarSrc} />
                    <AvatarFallback>
                      {activeConversation.contactName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <div className="h-10 w-10 rounded-full overflow-hidden ring-2 ring-purple-200">
                    <BoringAvatar
                      size={40}
                      name={activeConversation.contactName}
                      variant="marble"
                      colors={activeConversation.avatarColors || avatarColorPalettes[0]}
                    />
                  </div>
                )}
                <div>
                  <div className="font-medium flex items-center gap-2">
                    {activeConversation.contactName}
                    {activeConversation.contactType === 'team' ? (
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200 font-normal">Team</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200 font-normal">Client</Badge>
                    )}
                  </div>
                  {activeConversation.contactType === 'team' && (
                    <div className="text-xs text-gray-500">
                      {participantUsers.find(u => u?.clerkId === activeConversation.contactId)?.businessRole || 'Team Member'}
                    </div>
                  )}
                </div>
              </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeConversation.messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex flex-col",
                    message.isOwn ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[70%] rounded-lg p-3",
                      message.isOwn
                        ? "bg-primary text-white rounded-br-none"
                        : "bg-gray-100 rounded-bl-none"
                    )}
                  >
                    {message.content}

                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {message.attachments.map((attachment, index) => (
                          <div 
                            key={index}
                            className={cn(
                              "flex items-center gap-2 p-2 rounded",
                              message.isOwn ? "bg-primary-dark" : "bg-gray-200"
                            )}
                          >
                            {attachment.type === 'image' ? (
                              <ImageIcon className="h-4 w-4" />
                            ) : (
                              <File className="h-4 w-4" />
                            )}
                            <span className="text-sm truncate">{attachment.name || 'Attachment'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-gray-500">
                      {formatTimestamp(message.timestamp)}
                    </span>
                    {message.isOwn && getReadStatusIcon(message.readStatus)}
                  </div>
                </div>
              ))}
            </div>

            {/* Message input */}
            <div className="border-t p-4">
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" disabled>
                        <Paperclip className="h-5 w-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Coming soon</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <Input
                  placeholder="Type a message..."
                  className="flex-1"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                <Button 
                  size="icon" 
                  onClick={handleSendMessage}
                  disabled={newMessage.trim() === ""}
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900">No conversation selected</h3>
              <p className="mt-1 text-sm text-gray-500">
                Select a conversation from the sidebar to start chatting
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading messages...</p>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <MessagesContent />
    </Suspense>
  );
} 