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
    
    // Get conversations where user is a participant
    const conversations = await ctx.db
      .query("conversations")
      .filter((q: any) => q.field("participants").includes(user.clerkId))
      .order("desc")
      .collect();
    
    return conversations;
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
    
    return messages;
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
    const existingConversation = await ctx.db
      .query("conversations")
      .filter((q: any) => 
        q.and(
          q.eq(q.field("type"), "direct"),
          q.field("participants").includes(user.clerkId),
          q.field("participants").includes(args.participantId)
        )
      )
      .first();
    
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