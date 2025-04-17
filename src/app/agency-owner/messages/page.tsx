"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  PlusCircle, 
  MoreHorizontal,
  Send,
  Paperclip,
  Phone,
  Video,
  Info,
  Image as ImageIcon,
  File,
  X,
  MessageSquare
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar } from "@/components/ui/avatar";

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

// Define conversation interface
interface Conversation {
  id: string;
  contactName: string;
  avatarSrc: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
  messages: Message[];
}

// Sample conversations data
const conversationsData: Conversation[] = [
  {
    id: "1",
    contactName: "Ali Demir",
    avatarSrc: "/avatars/placeholder.svg",
    lastMessage: "Can you send me the project files?",
    timestamp: "2023-10-21T09:15:00Z",
    unreadCount: 3,
    isActive: true,
    messages: [
      {
        id: "a1",
        content: "Hey, good morning!",
        timestamp: "2023-10-21T09:10:00Z",
        isOwn: false,
      },
      {
        id: "a2",
        content: "I need the design files for the new landing page",
        timestamp: "2023-10-21T09:12:00Z",
        isOwn: false,
      },
      {
        id: "a3",
        content: "Can you send me the project files?",
        timestamp: "2023-10-21T09:15:00Z",
        isOwn: false,
      }
    ]
  },
  {
    id: "2",
    contactName: "Zeynep Öztürk",
    avatarSrc: "/avatars/placeholder.svg",
    lastMessage: "The design looks great! I've added some comments.",
    timestamp: "2023-10-20T16:30:00Z",
    unreadCount: 0,
    isActive: false,
    messages: [
      {
        id: "b1",
        content: "Hi, I've finished reviewing the designs",
        timestamp: "2023-10-20T16:25:00Z",
        isOwn: false,
      },
      {
        id: "b2",
        content: "The design looks great! I've added some comments.",
        timestamp: "2023-10-20T16:30:00Z",
        isOwn: false,
      },
      {
        id: "b3",
        content: "Thanks! I'll take a look at those comments.",
        timestamp: "2023-10-20T16:35:00Z",
        isOwn: true,
        readStatus: 'read',
      }
    ]
  },
  {
    id: "3",
    contactName: "Ahmet Yılmaz",
    avatarSrc: "/avatars/placeholder.svg",
    lastMessage: "I've pushed the changes to the repository",
    timestamp: "2023-10-19T14:20:00Z",
    unreadCount: 0,
    isActive: false,
    messages: [
      {
        id: "c1",
        content: "Just finished the frontend implementation",
        timestamp: "2023-10-19T14:15:00Z",
        isOwn: false,
      },
      {
        id: "c2",
        content: "I've pushed the changes to the repository",
        timestamp: "2023-10-19T14:20:00Z",
        isOwn: false,
      },
      {
        id: "c3",
        content: "Great job, I'll review it today",
        timestamp: "2023-10-19T14:25:00Z",
        isOwn: true,
        readStatus: 'read',
      }
    ]
  },
  {
    id: "4",
    contactName: "Sercan Yayla",
    avatarSrc: "/avatars/placeholder.svg",
    lastMessage: "The API documentation is ready for review",
    timestamp: "2023-10-18T11:45:00Z",
    unreadCount: 0,
    isActive: false,
    messages: [
      {
        id: "d1",
        content: "I've completed the API endpoints",
        timestamp: "2023-10-18T11:40:00Z",
        isOwn: false,
      },
      {
        id: "d2",
        content: "The API documentation is ready for review",
        timestamp: "2023-10-18T11:45:00Z",
        isOwn: false,
      },
      {
        id: "d3",
        content: "Perfect timing! I'll check it out",
        timestamp: "2023-10-18T11:50:00Z",
        isOwn: true,
        readStatus: 'read',
      }
    ]
  },
];

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>(conversationsData);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(conversationsData[0]);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [showNewMessage, setShowNewMessage] = useState(false);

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
  const filteredConversations = conversations.filter(conversation => 
    conversation.contactName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Select active conversation
  const selectConversation = (conversation: Conversation) => {
    // Mark messages as read
    const updatedConversations = conversations.map(c => 
      c.id === conversation.id
        ? { ...c, unreadCount: 0 }
        : c
    );
    
    setConversations(updatedConversations);
    setActiveConversation(conversation);
  };

  // Send a new message
  const sendMessage = () => {
    if (!newMessage.trim() || !activeConversation) return;
    
    const message: Message = {
      id: Date.now().toString(),
      content: newMessage,
      timestamp: new Date().toISOString(),
      isOwn: true,
      readStatus: 'sent'
    };
    
    const updatedConversations = conversations.map(conversation => 
      conversation.id === activeConversation.id
        ? { 
            ...conversation, 
            messages: [...conversation.messages, message],
            lastMessage: newMessage,
            timestamp: new Date().toISOString()
          }
        : conversation
    );
    
    setConversations(updatedConversations);
    setActiveConversation(updatedConversations.find(c => c.id === activeConversation.id) || null);
    setNewMessage("");
  };

  // Get the read status icon
  const getReadStatusIcon = (status?: 'read' | 'delivered' | 'sent') => {
    switch (status) {
      case 'read':
        return <span className="text-blue-500 text-xs">✓✓</span>;
      case 'delivered':
        return <span className="text-gray-500 text-xs">✓✓</span>;
      case 'sent':
        return <span className="text-gray-500 text-xs">✓</span>;
      default:
        return null;
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - conversations list */}
        <div className="w-full md:w-80 lg:w-96 border-r overflow-y-auto">
          <div className="p-4 border-b">
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-2xl font-bold">Messages</h1>
              <Button 
                onClick={() => setShowNewMessage(true)} 
                variant="ghost" 
                size="sm" 
                className="h-8 w-8 p-0"
              >
                <PlusCircle className="h-5 w-5" />
              </Button>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search conversations..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="divide-y">
            {filteredConversations.map((conversation) => (
              <div 
                key={conversation.id}
                className={cn(
                  "p-3 hover:bg-muted/50 cursor-pointer",
                  activeConversation?.id === conversation.id && "bg-muted/50"
                )}
                onClick={() => selectConversation(conversation)}
              >
                <div className="flex items-start gap-3">
                  <div className="relative flex-shrink-0">
                    <Avatar className="h-10 w-10">
                      <img src={conversation.avatarSrc} alt={conversation.contactName} />
                    </Avatar>
                    {conversation.isActive && (
                      <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between mb-0.5">
                      <span className="font-medium truncate">{conversation.contactName}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatTimestamp(conversation.timestamp)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-muted-foreground truncate">
                        {conversation.lastMessage}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <Badge className="ml-1 rounded-full h-5 min-w-5 flex items-center justify-center">
                          {conversation.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Main content - conversation */}
        <div className="hidden md:flex flex-1 flex-col">
          {activeConversation ? (
            <>
              {/* Conversation header */}
              <div className="p-4 border-b flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <img src={activeConversation.avatarSrc} alt={activeConversation.contactName} />
                  </Avatar>
                  <div>
                    <h2 className="font-medium">{activeConversation.contactName}</h2>
                    <p className="text-xs text-muted-foreground">
                      {activeConversation.isActive ? 'Active now' : 'Inactive'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Video className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Info className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Messages */}
              <div className="flex-1 p-4 overflow-y-auto flex flex-col-reverse">
                <div className="space-y-4">
                  {activeConversation.messages.map((message) => (
                    <div 
                      key={message.id} 
                      className={cn(
                        "flex",
                        message.isOwn ? "justify-end" : "justify-start"
                      )}
                    >
                      <div className="flex flex-col max-w-[70%]">
                        <div 
                          className={cn(
                            "px-4 py-2 rounded-lg",
                            message.isOwn 
                              ? "bg-primary text-primary-foreground rounded-br-none" 
                              : "bg-muted rounded-bl-none"
                          )}
                        >
                          {message.content}
                          {message.attachments?.map((attachment, index) => (
                            <div key={index} className="mt-2">
                              {attachment.type === 'image' ? (
                                <div className="relative rounded-md overflow-hidden">
                                  <img 
                                    src={attachment.url} 
                                    alt="attachment" 
                                    className="w-full h-auto max-h-[200px] object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 bg-background/50 p-2 rounded-md">
                                  <File className="h-4 w-4" />
                                  <span className="text-sm truncate">{attachment.name}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center mt-1 space-x-2">
                          <span className="text-xs text-muted-foreground">
                            {formatTimestamp(message.timestamp)}
                          </span>
                          {message.isOwn && getReadStatusIcon(message.readStatus)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Message input */}
              <div className="p-4 border-t">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Input
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    className="flex-1"
                  />
                  <Button 
                    onClick={sendMessage}
                    disabled={!newMessage.trim()} 
                    variant="default" 
                    size="sm" 
                    className="h-8 w-8 p-0"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <div className="mb-4 p-4 bg-muted/50 rounded-full">
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold mb-2">No conversation selected</h2>
              <p className="text-muted-foreground max-w-md">
                Select a conversation from the sidebar or start a new conversation.
              </p>
              <Button 
                onClick={() => setShowNewMessage(true)}
                variant="default" 
                className="mt-4"
              >
                New Message
              </Button>
            </div>
          )}
        </div>
        
        {/* Mobile view - just show conversations list with ability to navigate to a specific conversation */}
        <div className="md:hidden flex-1 flex items-center justify-center text-center p-4">
          <div className="max-w-md">
            <h2 className="text-xl font-semibold mb-2">Select a conversation</h2>
            <p className="text-muted-foreground">
              Click on a conversation from the list to view messages.
            </p>
          </div>
        </div>
      </div>

      {/* New message modal */}
      {showNewMessage && (
        <div className="fixed inset-0 bg-background/80 z-40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">New Message</h2>
                <Button 
                  onClick={() => setShowNewMessage(false)} 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">To:</label>
                  <Input placeholder="Search for a person..." />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Message:</label>
                  <textarea 
                    className="w-full min-h-[120px] p-2 border rounded-md" 
                    placeholder="Type your message..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button onClick={() => setShowNewMessage(false)} variant="outline">Cancel</Button>
                  <Button>Send</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
} 