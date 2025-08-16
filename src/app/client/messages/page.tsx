"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Send,
  File,
  MessageSquare
} from "lucide-react";
import { PaperClipIcon } from "@heroicons/react/24/solid";
import { cn } from '@/lib/utils';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { Id } from '../../../../convex/_generated/dataModel';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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

// Define contact interface - simplified for team members only
interface Contact {
  id: string;
  name: string;
  email: string;
  avatar: string;
  type: 'team';
  role?: string;
}

// Define conversation interface - simplified for team members only
interface Conversation {
  id: string;
  contactId: string;
  contactName: string;
  contactType: 'team';
  avatarSrc: string;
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
  // Removed activeTab - client only sees team members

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

  // Check if all required data is loaded to prevent flickering
  const isDataReady = React.useMemo(() => {
    // If no client projects, we're ready to show empty state
    if (!clientProjects || clientProjects.length === 0) return true;
    
    // We need to ensure team members data is properly loaded
    // Check if any project has team members
    const hasTeamMembers = clientProjects.some(project => 
      project.teamMembers && project.teamMembers.length > 0
    );
    
    // If projects exist but no team members found, we're ready
    if (!hasTeamMembers) return true;
    
    return true; // Client page doesn't have complex async loading like other pages
  }, [clientProjects]);
  
  // Debug logging for messages
  React.useEffect(() => {
    if (activeConversation) {
      console.log('Active conversation:', activeConversation.id, 'Messages loaded:', activeMessages.length);
    }
  }, [activeConversation?.id, activeMessages.length]);

  // Create conversations from team members and merge with real conversations
  const conversations = React.useMemo(() => {
    if (!isDataReady) return [];
    
    if (!clientProjects || clientProjects.length === 0) {
      console.log('Client messages: No projects found');
      return [];
    }

    console.log('Client messages: Found projects:', clientProjects.length);
    console.log('Client messages: Real conversations:', realConversations.length);

    // Extract unique team members from all client projects
    const teamMembers = new Map();
    clientProjects.forEach(project => {
      console.log('Project:', project.title, 'Team members:', project.teamMembers?.length || 0);
      project.teamMembers?.forEach(member => {
        teamMembers.set(member.id, member);
      });
    });

    console.log('Client messages: Unique team members found:', teamMembers.size);

    // Create conversations from team members
    const result: Conversation[] = [];
    
    teamMembers.forEach(member => {
      // Check if we already have a real conversation with this team member
      const existingConversation = realConversations.find(conv => 
        conv.participants.includes(member.id)
      );
      
      if (existingConversation) {
        // Use the real conversation
        result.push({
          id: existingConversation._id,
          contactId: member.id,
          contactName: member.name,
          contactType: 'team' as const,
          avatarSrc: getTeamMemberAvatar(member.name),
          lastMessage: existingConversation.lastMessage || 'No messages yet',
          timestamp: new Date(existingConversation.lastMessageAt || existingConversation.createdAt).toISOString(),
          unreadCount: existingConversation.unreadCount || 0,
          isActive: false,
          messages: []
        });
      } else {
        // Create virtual conversation for team member
        result.push({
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
        });
      }
    });

    console.log('Client messages: Final conversations:', result.length);
    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [isDataReady, clientProjects, realConversations]);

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

  // Filter conversations by search term only (no tabs)
  const displayedConversations = conversations.filter(conversation => {
    if (searchTerm.trim() === "") return true;
    return conversation.contactName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Initialize with first conversation if available and data is ready
  React.useEffect(() => {
    if (isDataReady && conversations.length > 0 && !activeConversation) {
      setActiveConversation(conversations[0]);
    }
  }, [isDataReady, conversations.length, activeConversation]);

  // Select a conversation
  const selectConversation = async (conversation: Conversation) => {
    setActiveConversation(conversation);
    
    // If this is a team member conversation, create real conversation
    if (conversation.id.startsWith('team-') && createConversationMutation) {
      try {
        console.log('Creating conversation with team member:', conversation.contactName, 'ID:', conversation.contactId);
        const realConversationId = await createConversationMutation({ participantId: conversation.contactId });
        
        // Update the conversation with real ID
        const updatedConversation = {
          ...conversation,
          id: realConversationId,
          lastMessage: 'No messages yet'
        };
        setActiveConversation(updatedConversation);
        console.log('Created real conversation:', realConversationId);
        return;
      } catch (error) {
        console.error("Failed to create conversation:", error);
        return;
      }
    }
    
    // Mark messages as read in database for real conversations only
    if (markAsReadMutation && !conversation.id.startsWith('team-')) {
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

    // If this is still a team conversation, create real conversation first
    if (activeConversation.id.startsWith('team-') && createConversationMutation) {
      try {
        console.log('Creating conversation before sending message to:', activeConversation.contactName);
        const realConversationId = await createConversationMutation({ participantId: activeConversation.contactId });
        
        // Update the active conversation with real ID
        const updatedConversation = {
          ...activeConversation,
          id: realConversationId,
        };
        setActiveConversation(updatedConversation);
        
        // Now send the message with the real conversation ID
        await sendMessageMutation({
          conversationId: realConversationId as Id<"conversations">,
          content: newMessage.trim(),
        });
        setNewMessage("");
        return;
      } catch (error) {
        console.error("Failed to create conversation or send message:", error);
        return;
      }
    }

    // Send message to existing real conversation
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
          {/* Removed tabs - client only sees team members */}
        </div>

        {/* Conversation List */}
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
            <div className="p-4 text-center text-gray-500 text-sm">
              No conversations found for this filter.
            </div>
          ) : (
            displayedConversations.map(conv => (
            <button 
              key={conv.id} 
              onClick={() => selectConversation(conv)} 
              className={cn(
                "flex items-center w-full p-3 text-left hover:bg-gray-50 focus:outline-none focus:bg-gray-100", 
                conv.isActive ? "bg-gray-100" : ""
              )}
            >
              <div className="relative mr-3">
                <Avatar className="h-10 w-10">
                   <AvatarImage src={conv.avatarSrc} alt={conv.contactName} />
                   <AvatarFallback>{conv.contactName.charAt(0)}</AvatarFallback>
                </Avatar>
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
            ))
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
                <Avatar className="h-10 w-10 mr-3">
                   <AvatarImage src={activeConversation.avatarSrc} alt={activeConversation.contactName} />
                   <AvatarFallback>{activeConversation.contactName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold">{activeConversation.contactName}</h3>
                  <p className="text-xs text-gray-500">Team Member</p>
                </div>
              </div>
            </div>
            
            {/* Message List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {(!activeMessages || activeMessages.length === 0) ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <div className="text-lg font-medium mb-2">Start a conversation</div>
                    <div className="text-sm">Send your first message to {activeConversation.contactName}</div>
                  </div>
                </div>
              ) : (
                activeMessages.map((msg) => (
                <div key={msg._id} className={cn("flex", (msg.senderId === user?.id) ? "justify-end" : "justify-start")}>
                  <div className={cn(
                      "max-w-xs lg:max-w-md px-3 py-2 rounded-lg", 
                      (msg.senderId === user?.id) ? "bg-primary text-primary-foreground" : "bg-white border"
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
                        (msg.senderId === user?.id) ? "text-primary-foreground/70 justify-end" : "text-gray-500 justify-start"
                    )}>
                      <span>{formatTimestamp(new Date(msg.timestamp).toISOString())}</span>
                      {(msg.senderId === user?.id) && msg.readStatus && <span className="ml-1">{getReadStatusIcon(msg.readStatus)}</span>}
                    </div>
                  </div>
                </div>
                ))
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t bg-white">
              <div className="relative flex items-center">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="absolute left-1" disabled>
                        <PaperClipIcon className="h-5 w-5 text-gray-500" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Coming soon</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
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