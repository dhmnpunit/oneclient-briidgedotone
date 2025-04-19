"use client";

import { useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
// import { ScrollArea } from "@/components/ui/scroll-area"; // Commented out - Component needs to be added
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

// Mock Data (Replace with actual data fetching)
const conversations = [
  { id: "c1", contactName: "John Doe (Project Manager)", lastMessage: "Sure, I'll upload the revised brief shortly.", timestamp: "2h ago", unread: 1, avatar: "/avatars/john.png", projectId: "p1", projectName: "E-commerce Platform" },
  { id: "c2", contactName: "Jane Smith (Designer)", lastMessage: "Here are the latest mockups for the mobile app.", timestamp: "1d ago", unread: 0, avatar: "/avatars/jane.png", projectId: "p2", projectName: "Mobile App Design" },
  { id: "c3", contactName: "Agency Support", lastMessage: "Your invoice #INV-003 is attached.", timestamp: "3d ago", unread: 0, avatar: "/avatars/support.png", projectId: null, projectName: "General Inquiry" },
];

const messages = {
  c1: [
    { id: "m1", sender: "John Doe", text: "Hi Client, checking in on the project requirements.", timestamp: "3h ago", incoming: true },
    { id: "m2", sender: "You", text: "Hi John, almost done compiling the feedback.", timestamp: "3h ago", incoming: false },
    { id: "m3", sender: "John Doe", text: "Sure, I'll upload the revised brief shortly.", timestamp: "2h ago", incoming: true },
  ],
  c2: [
    { id: "m4", sender: "Jane Smith", text: "Here are the latest mockups for the mobile app.", timestamp: "1d ago", incoming: true },
  ],
  c3: [
    { id: "m5", sender: "Agency Support", text: "Your invoice #INV-003 is attached.", timestamp: "3d ago", incoming: true },
  ],
}

export default function ClientMessagesPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(conversations[0]?.id || null);
  const [newMessage, setNewMessage] = useState("");

  const selectedMessages = selectedConversationId ? messages[selectedConversationId as keyof typeof messages] : [];
  const selectedConversation = conversations.find(c => c.id === selectedConversationId);

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    console.log("Sending message:", newMessage, "to conversation:", selectedConversationId);
    // Add logic to actually send message and update state
    setNewMessage("");
  };

  return (
    <div className="h-[calc(100vh-theme(space.16))] flex flex-col p-0 m-[-8px]"> {/* Adjust height based on layout header/padding */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-[300px_1fr] gap-0 overflow-hidden">
        {/* Conversation List */}
        <div className="flex flex-col border-r bg-background overflow-y-auto"> {/* Added overflow-y-auto as fallback */}
          <div className="p-4 border-b sticky top-0 bg-background z-10"> {/* Made header sticky */}
            <h2 className="text-xl font-semibold">Inbox</h2>
            {/* Maybe add search/filter later */}
          </div>
          {/* <ScrollArea className="flex-1"> */}
            <nav className="flex flex-col gap-0">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConversationId(conv.id)}
                  className={cn(
                    "flex items-center gap-3 p-4 border-b text-left hover:bg-muted/50",
                    selectedConversationId === conv.id && "bg-muted"
                  )}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={conv.avatar} alt={conv.contactName} />
                    <AvatarFallback>{conv.contactName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 truncate">
                    <p className={cn("font-medium text-sm", conv.unread > 0 && "font-bold")}>
                      {conv.contactName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                     <p className="text-xs text-muted-foreground truncate">{conv.projectName}</p>
                  </div>
                  <div className="text-xs text-muted-foreground self-start mt-1">{conv.timestamp}</div>
                </button>
              ))}
            </nav>
          {/* </ScrollArea> */}
        </div>

        {/* Message View */}
        <div className="flex flex-col bg-muted/30">
          {selectedConversation ? (
            <>
              <div className="flex items-center gap-3 p-4 border-b bg-background sticky top-0 z-10"> {/* Made header sticky */}
                 <Avatar className="h-9 w-9">
                   <AvatarImage src={selectedConversation.avatar} alt={selectedConversation.contactName} />
                   <AvatarFallback>{selectedConversation.contactName.charAt(0)}</AvatarFallback>
                 </Avatar>
                <div>
                  <h3 className="font-semibold">{selectedConversation.contactName}</h3>
                  <p className="text-sm text-muted-foreground">Regarding: {selectedConversation.projectName}</p>
                </div>
                {/* Add actions like call/info here? */}
              </div>

              {/* <ScrollArea className="flex-1 p-4 space-y-4"> */}
              <div className="flex-1 p-4 space-y-4 overflow-y-auto"> {/* Added overflow-y-auto as fallback */} 
                {selectedMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex max-w-[75%] flex-col gap-1",
                      msg.incoming ? "items-start" : "items-end ml-auto"
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-lg px-3 py-2 text-sm",
                        msg.incoming
                          ? "bg-background border"
                          : "bg-primary text-primary-foreground"
                      )}
                    >
                      {msg.text}
                    </div>
                    <span className="text-xs text-muted-foreground">
                       {msg.sender} • {msg.timestamp}
                     </span>
                  </div>
                ))}
                 {/* Add loading indicator or empty state */}
              </div>
              {/* </ScrollArea> */}

              <div className="p-4 border-t bg-background mt-auto sticky bottom-0"> {/* Made input sticky */}
                <div className="relative">
                  <Input
                    placeholder="Type your message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="pr-12 h-10"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                  >
                    <SendHorizontal className="h-4 w-4" />
                    <span className="sr-only">Send</span>
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <p className="text-muted-foreground">Select a conversation to start messaging.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 