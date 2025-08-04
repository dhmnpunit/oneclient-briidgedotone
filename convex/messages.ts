import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ConvexError } from "convex/values";

// Helper function to get current user from auth context
async function getCurrentUser(ctx: any) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError("Not authenticated");
  }
  
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", identity.subject))
    .first();
    
  if (!user) {
    throw new ConvexError("User not found in database");
  }
  
  return user;
}

// Get conversations for current user
export const getConversationsForUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    
    // Get all conversations and filter by participant
    const allConversations = await ctx.db
      .query("conversations")
      .order("desc")
      .collect();
    
    // Filter conversations where user is a participant
    const userConversations = allConversations.filter(conv => 
      conv.participants.includes(user.clerkId)
    );
    
    // Add unread counts to conversations
    const conversationsWithUnread = await Promise.all(
      userConversations.map(async (conv) => {
        // Get unread count for this conversation
        const messages = await ctx.db
          .query("messages")
          .withIndex("by_conversation", (q: any) => 
            q.eq("conversationId", conv._id)
          )
          .filter((q: any) => q.eq(q.field("isDeleted"), false))
          .collect();
        
        let unreadCount = 0;
        let lastMessageReadStatus = null;
        
        // Get the last message if any
        const lastMessage = messages[messages.length - 1];
        
        for (const message of messages) {
          if (message.senderId !== user.clerkId) {
            const readRecord = await ctx.db
              .query("messageReads")
              .withIndex("by_message_user", (q: any) => 
                q.eq("messageId", message._id).eq("userId", user.clerkId)
              )
              .first();
            
            if (!readRecord) {
              unreadCount++;
            }
          }
        }
        
        // Check read status of last message if it's from current user
        if (lastMessage && lastMessage.senderId === user.clerkId) {
          const otherParticipants = conv.participants.filter(p => p !== user.clerkId);
          const readByAll = await Promise.all(
            otherParticipants.map(async (participantId) => {
              const readRecord = await ctx.db
                .query("messageReads")
                .withIndex("by_message_user", (q: any) => 
                  q.eq("messageId", lastMessage._id).eq("userId", participantId)
                )
                .first();
              return !!readRecord;
            })
          );
          
          lastMessageReadStatus = readByAll.every(read => read) ? 'read' : 'sent';
        }
        
        return { ...conv, unreadCount, lastMessageReadStatus };
      })
    );
    
    return conversationsWithUnread;
  },
});

// Get messages for a specific conversation
export const getMessagesForConversation = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    
    // Check if user has access to this conversation
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participants.includes(user.clerkId)) {
      throw new ConvexError("Access denied");
    }
    
    // Get messages for the conversation
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q: any) => 
        q.eq("conversationId", args.conversationId)
      )
      .filter((q: any) => q.eq(q.field("isDeleted"), false))
      .order("asc")
      .collect();
    
    // Add read status to messages
    const messagesWithReadStatus = await Promise.all(
      messages.map(async (message) => {
        // For own messages, check if read by others
        if (message.senderId === user.clerkId) {
          // Get other participants
          const otherParticipants = conversation.participants.filter(p => p !== user.clerkId);
          
          // Check if all others have read it
          const readByAll = await Promise.all(
            otherParticipants.map(async (participantId) => {
              const readRecord = await ctx.db
                .query("messageReads")
                .withIndex("by_message_user", (q: any) => 
                  q.eq("messageId", message._id).eq("userId", participantId)
                )
                .first();
              return !!readRecord;
            })
          );
          
          const allRead = readByAll.every(read => read);
          return { 
            ...message, 
            readStatus: allRead ? 'read' : 'sent' 
          };
        } else {
          // For others' messages, just return as is
          return { ...message, readStatus: 'read' };
        }
      })
    );
    
    return messagesWithReadStatus;
  },
});

// Send a new message
export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    
    // Check if user has access to this conversation
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participants.includes(user.clerkId)) {
      throw new ConvexError("Access denied");
    }
    
    const now = Date.now();
    
    // Create the message
    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: user.clerkId,
      content: args.content,
      timestamp: now,
      isDeleted: false,
    });
    
    // Update conversation with last message info
    await ctx.db.patch(args.conversationId, {
      lastMessage: args.content,
      lastMessageAt: now,
      updatedAt: now,
    });
    
    return messageId;
  },
});

// Create a new direct conversation
export const createDirectConversation = mutation({
  args: {
    participantId: v.string(), // Other user's clerk ID
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    
    // Check if conversation already exists between these users
    const allConversations = await ctx.db
      .query("conversations")
      .filter((q: any) => q.eq(q.field("type"), "direct"))
      .collect();
    
    const existingConversation = allConversations.find(conv => 
      conv.participants.includes(user.clerkId) && 
      conv.participants.includes(args.participantId)
    );
    
    if (existingConversation) {
      return existingConversation._id;
    }
    
    // Create new conversation
    const now = Date.now();
    const conversationId = await ctx.db.insert("conversations", {
      type: "direct",
      participants: [user.clerkId, args.participantId],
      createdBy: user.clerkId,
      createdAt: now,
      updatedAt: now,
    });
    
    return conversationId;
  },
});

// Get user details by clerk ID
export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", args.clerkId))
      .first();
    
    return user;
  },
});

// Get multiple users by clerk IDs
export const getUsersByClerkIds = query({
  args: { clerkIds: v.array(v.string()) },
  handler: async (ctx, args) => {
    const users = await Promise.all(
      args.clerkIds.map(async (clerkId) => {
        const user = await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", clerkId))
          .first();
        return user;
      })
    );
    
    return users.filter(Boolean);
  },
});

// Get unread message count for a conversation
export const getUnreadCount = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    
    // Get all messages in the conversation
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q: any) => 
        q.eq("conversationId", args.conversationId)
      )
      .filter((q: any) => q.eq(q.field("isDeleted"), false))
      .collect();
    
    // Count messages not sent by current user and not read
    let unreadCount = 0;
    for (const message of messages) {
      if (message.senderId !== user.clerkId) {
        // Check if message is read by current user
        const readRecord = await ctx.db
          .query("messageReads")
          .withIndex("by_message_user", (q: any) => 
            q.eq("messageId", message._id).eq("userId", user.clerkId)
          )
          .first();
        
        if (!readRecord) {
          unreadCount++;
        }
      }
    }
    
    return unreadCount;
  },
});

// Mark messages as read
export const markMessagesAsRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    
    // Check if user has access to this conversation
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participants.includes(user.clerkId)) {
      throw new ConvexError("Access denied");
    }
    
    // Get all unread messages in the conversation
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q: any) => 
        q.eq("conversationId", args.conversationId)
      )
      .filter((q: any) => q.eq(q.field("isDeleted"), false))
      .collect();
    
    const now = Date.now();
    
    // Mark each message as read if not already
    for (const message of messages) {
      if (message.senderId !== user.clerkId) {
        // Check if already read
        const existingRead = await ctx.db
          .query("messageReads")
          .withIndex("by_message_user", (q: any) => 
            q.eq("messageId", message._id).eq("userId", user.clerkId)
          )
          .first();
        
        if (!existingRead) {
          await ctx.db.insert("messageReads", {
            messageId: message._id,
            userId: user.clerkId,
            readAt: now,
          });
        }
      }
    }
    
    return { success: true };
  },
});