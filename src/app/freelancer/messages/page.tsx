"use client";

import React, { useState, useEffect } from 'react';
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
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { Id } from '../../../../convex/_generated/dataModel';
import BoringAvatar from "boring-avatars";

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

// Define contact interface - Simplified for only clients
interface Contact {
  id: string;
  name: string;
  email: string;
  avatarColors?: string[]; // Client avatar uses Boring Avatars
  type: 'client'; // Only client type relevant for freelancer
  company?: string;
}

// Define conversation interface - Simplified for only clients
interface Conversation {
  id: string;
  contactId: string;
  contactName: string;
  contactType: 'client'; // Only client type
  avatarColors?: string[];
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
  messages: Message[];
  lastMessageReadStatus?: 'read' | 'sent' | null;
  isVirtual?: boolean;
}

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
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const paletteIndex = hash % avatarColorPalettes.length;
  return avatarColorPalettes[paletteIndex];
};

export default function FreelancerMessagesPage() {
  const { user } = useUser();
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  
  // Get real conversations from database (freelancer sees only client conversations)
  const conversations = useQuery(api.messages.getConversationsForUser) || [];
  
  // Get all freelancer's clients to show as potential conversations
  const clients = useQuery(
    api.projects.getClientsForOwner,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];
  
  const sendMessageMutation = useMutation(api.messages.sendMessage);
  const markAsReadMutation = useMutation(api.messages.markMessagesAsRead);
  const createConversationMutation = useMutation(api.messages.createDirectConversation);
  
  // Get participant IDs from conversations (only clients for freelancer)
  const participantIds = React.useMemo(() => {
    const ids = new Set<string>();
    conversations.forEach(conv => {
      conv.participants.forEach((p: string) => {
        if (p !== user?.id) ids.add(p);
      });
    });
    return Array.from(ids);
  }, [conversations, user?.id]);
  
  // Get user details for participants (clients only)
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

  // Check if all required data is loaded to prevent flickering
  const isDataReady = React.useMemo(() => {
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

  // Create conversation list: merge existing conversations with all clients
  const formattedConversations: Conversation[] = React.useMemo(() => {
    if (!isDataReady) return [];
    
    console.log("Debug - Clients from getClientsForOwner:", clients);
    console.log("Debug - Conversations from database:", conversations);
    
    const result: Conversation[] = [];
    const existingConvClientIds = new Set<string>();
    
    // First, add existing conversations with clients
    conversations
      .filter(conv => {
        const otherParticipantId = conv.participants.find((p: string) => p !== user?.id);
        const participantUser = participantUsers.find(u => u?.clerkId === otherParticipantId);
        return participantUser?.businessRole === 'client';
      })
      .forEach((conv) => {
        const otherParticipantId = conv.participants.find((p: string) => p !== user?.id);
        const participantUser = participantUsers.find(u => u?.clerkId === otherParticipantId);
        const contactName = participantUser?.name || participantUser?.email || 'Unknown Client';
        
        existingConvClientIds.add(otherParticipantId || '');
        
        result.push({
          id: conv._id,
          contactId: otherParticipantId || '',
          contactName,
          contactType: 'client' as const,
          avatarColors: getClientAvatarColors(contactName),
          lastMessage: conv.lastMessage || 'No messages yet',
          timestamp: new Date(conv.lastMessageAt || conv.createdAt).toISOString(),
          unreadCount: conv.unreadCount || 0,
          isActive: false,
          messages: [],
          lastMessageReadStatus: conv.lastMessageReadStatus,
          isVirtual: false
        });
      });
    
    // Then, add all clients that don't have existing conversations (as virtual conversations)
    console.log("Debug - Existing conversation client IDs:", Array.from(existingConvClientIds));
    console.log("Debug - Processing clients for virtual conversations...");
    
    clients.forEach(client => {
      console.log(`Debug - Checking client ${client.name} (${client.id}) - exists: ${existingConvClientIds.has(client.id)}`);
      if (!existingConvClientIds.has(client.id)) {
        result.push({
          id: `virtual_${client.id}`,
          contactId: client.id,
          contactName: client.name || client.email || 'Unknown Client',
          contactType: 'client' as const,
          avatarColors: getClientAvatarColors(client.name || client.email || 'Unknown Client'),
          lastMessage: 'Click to start conversation',
          timestamp: new Date().toISOString(),
          unreadCount: 0,
          isActive: false,
          messages: [],
          isVirtual: true
        });
      }
    });
    
    // Sort by timestamp (most recent first)
    const sortedResult = result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    console.log("Debug - Final formattedConversations:", sortedResult);
    return sortedResult;
  }, [isDataReady, conversations, clients, participantUsers, user?.id]);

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

  // Convert database messages to UI format
  const formattedMessages: Message[] = activeMessages.map((msg) => ({
    id: msg._id,
    content: msg.content,
    timestamp: new Date(msg.timestamp).toISOString(),
    isOwn: msg.senderId === user?.id,
    readStatus: msg.readStatus || (msg.senderId === user?.id ? 'sent' : 'read')
  }));

  // Initialize with first conversation if available and data is ready
  useEffect(() => {
    if (isDataReady && formattedConversations.length > 0 && !activeConversation) {
      setActiveConversation(formattedConversations[0]);
    }
  }, [isDataReady, formattedConversations.length, activeConversation]);

  // Update active conversation with formatted messages
  useEffect(() => {
    if (activeConversation && formattedMessages.length > 0) {
      setActiveConversation(prev => prev ? { ...prev, messages: formattedMessages } : null);
    }
  }, [formattedMessages.length, activeConversation?.id]);

  // Filter conversations by search term
  const filteredConversations = formattedConversations.filter(conversation => {
    if (searchTerm.trim() === "") return true;
    return conversation.contactName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const displayedConversations = filteredConversations; // Only clients exist

  // Select a conversation
  const selectConversation = async (conversation: Conversation) => {
    // Handle virtual conversations by creating real conversation first
    if (conversation.id.startsWith('virtual_') && createConversationMutation) {
      try {
        const participantId = conversation.id.replace('virtual_', '');
        const realConversationId = await createConversationMutation({ participantId });
        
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
              <Button size="icon" variant="ghost">
                <PlusCircle className="h-5 w-5" />
              </Button>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text" 
                placeholder="Search clients" 
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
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
                No conversations found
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
                      <div className="h-10 w-10 rounded-full overflow-hidden">
                        <BoringAvatar
                          size={40}
                          name={conversation.contactName}
                          variant="marble"
                          colors={conversation.avatarColors || avatarColorPalettes[0]}
                        />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <div className="font-medium truncate flex items-center gap-1.5">
                          {conversation.contactName}
                          <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200 font-normal py-0 h-5">Client</Badge>
                        </div>
                        <div className="text-xs text-gray-500 whitespace-nowrap">
                          {formatTimestamp(conversation.timestamp)}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-500 truncate flex items-center gap-1">
                          {conversation.lastMessage}
                          {conversation.lastMessageReadStatus && (
                            <div className="ml-1">
                              {getReadStatusIcon(conversation.lastMessageReadStatus)}
                            </div>
                          )}
                        </div>
                        {conversation.unreadCount > 0 && (
                          <Badge variant="default" className="ml-2 h-5 w-5 p-0 flex items-center justify-center rounded-full">
                            {conversation.unreadCount}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        Client • {participantUsers.find(u => u?.clerkId === conversation.contactId)?.agencyId || 'Company'}
                      </div>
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
            <div className="border-b p-4 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full overflow-hidden ring-2 ring-purple-200">
                  <BoringAvatar
                    size={40}
                    name={activeConversation.contactName}
                    variant="marble"
                    colors={activeConversation.avatarColors || avatarColorPalettes[0]}
                  />
                </div>
                <div>
                  <div className="font-medium flex items-center gap-2">
                    {activeConversation.contactName}
                    <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200 font-normal">Client</Badge>
                  </div>
                  <div className="text-xs text-gray-500">
                    {participantUsers.find(u => u?.clerkId === activeConversation.contactId)?.agencyId || 'Company'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon">
                  <Phone className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon">
                  <Video className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon">
                  <Info className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeConversation.isVirtual ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <div className="text-lg font-medium mb-2">Start a conversation</div>
                    <div className="text-sm">Send your first message to {activeConversation.contactName}</div>
                  </div>
                </div>
              ) : activeConversation.messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <div className="text-lg font-medium mb-2">No messages yet</div>
                    <div className="text-sm">Start the conversation with {activeConversation.contactName}</div>
                  </div>
                </div>
              ) : (
                activeConversation.messages.map((message) => (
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
                ))
              )}
            </div>

            {/* Message input */}
            <div className="border-t p-4">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon">
                  <Paperclip className="h-5 w-5" />
                </Button>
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
                Select a client from the sidebar to start messaging
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}