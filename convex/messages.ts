import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ConvexError } from "convex/values";

// Helper function to get current user from auth context
// Trigger Vercel deployment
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
    
    // Filter conversations based on user role
    let userConversations = [];
    
    switch (user.businessRole) {
      case 'agency_owner':
        // Agency owners can see all team members and clients
        // First, get existing conversations
        const existingConversations = allConversations.filter(conv =>
          conv.participants.includes(user.clerkId)
        );

        let potentialContacts: any[] = [];

        // For agency owners, we should also try to find clients invited by this user directly
        // as well as clients invited by their agency

        // Get agency members if user has agencyId
        if (user.agencyId) {
          const agencyMembers = await ctx.db
            .query("users")
            .withIndex("by_agency", (q: any) => q.eq("agencyId", user.agencyId))
            .filter((q: any) => q.neq(q.field("clerkId"), user.clerkId))
            .filter((q: any) => q.eq(q.field("businessRole"), "agency_member"))
            .collect();

          potentialContacts.push(...agencyMembers);
        }

        // Get clients invited by this agency (using agencyId)
        if (user.agencyId) {
          const agencyClients = await ctx.db
            .query("users")
            .withIndex("by_agency", (q: any) => q.eq("invitedByAgencyId", user.agencyId))
            .filter((q: any) => q.eq(q.field("businessRole"), "client"))
            .collect();

          potentialContacts.push(...agencyClients);
        }

        // ALSO get clients invited directly by this user (as fallback)
        // Since there's no index for invitedByUserId, we'll filter all clients
        const allClients = await ctx.db
          .query("users")
          .filter((q: any) => q.eq(q.field("businessRole"), "client"))
          .collect();

        const directlyInvitedClients = allClients.filter(client =>
          client.invitedByUserId === user.clerkId
        );

        potentialContacts.push(...directlyInvitedClients);

        // Remove duplicates
        const uniqueContacts = Array.from(
          new Map(potentialContacts.map(contact => [contact.clerkId, contact])).values()
        );
        potentialContacts = uniqueContacts;

        console.log(`Agency owner ${user.clerkId} found ${potentialContacts.length} potential contacts`);
        
        // Create virtual conversations for contacts without existing conversations
        const now = Date.now();
        const virtualConversations = [];
        
        for (const contact of potentialContacts) {
          // Check if conversation already exists with this contact
          const existingConv = existingConversations.find(conv => 
            conv.participants.includes(contact.clerkId)
          );
          
          if (!existingConv) {
            // Create virtual conversation
            virtualConversations.push({
              _id: `virtual_${contact.clerkId}`,
              type: "direct",
              participants: [user.clerkId, contact.clerkId],
              createdBy: user.clerkId,
              createdAt: now,
              updatedAt: now,
              lastMessage: null,
              lastMessageAt: null,
              unreadCount: 0,
              lastMessageReadStatus: null,
              isVirtual: true
            });
          }
        }
        
        userConversations = [...existingConversations, ...virtualConversations];
        break;
        
      case 'agency_member':
        // Agency members see conversations they're part of
        userConversations = allConversations.filter(conv => 
          conv.participants.includes(user.clerkId)
        );
        break;
        
      case 'freelancer':
        // Freelancers see conversations they're part of
        userConversations = allConversations.filter(conv => 
          conv.participants.includes(user.clerkId)
        );
        break;
        
      case 'client':
        // Clients only see conversations they're part of
        userConversations = allConversations.filter(conv => 
          conv.participants.includes(user.clerkId)
        );
        break;
        
      default:
        // Default: only conversations they're part of
        userConversations = allConversations.filter(conv => 
          conv.participants.includes(user.clerkId)
        );
    }
    
    // Add unread counts to conversations
    const conversationsWithUnread = await Promise.all(
      userConversations.map(async (conv) => {
        // Skip processing for virtual conversations
        if ((conv as any).isVirtual) {
          return { ...conv, unreadCount: 0, lastMessageReadStatus: null };
        }
        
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
    
    // Check if user can create conversation with this participant
    const canMessage = user.businessRole === 'agency_owner' || 
                      user.businessRole === 'agency_member' || 
                      user.businessRole === 'freelancer' ||
                      user.businessRole === 'client';
    
    if (!canMessage) {
      throw new ConvexError("You don't have permission to message this user");
    }
    
    // Additional permission check for clients - they can only message their assigned team
    if (user.businessRole === 'client') {
      // Get client's projects to see if the participant is assigned to them
      const clientProjects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q) => q.eq("clientId", user.clerkId))
        .collect();
      
      let canMessageThisUser = false;
      
      // Check if participant is the project owner (freelancer) or assigned team member
      for (const project of clientProjects) {
        // Check if participant is the project owner
        if (project.ownerId === args.participantId) {
          canMessageThisUser = true;
          break;
        }
        
        // Check if participant is assigned to this project
        const assignments = await ctx.db
          .query("projectAssignments")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();
        
        if (assignments.some(a => a.userId === args.participantId)) {
          canMessageThisUser = true;
          break;
        }
      }
      
      if (!canMessageThisUser) {
        throw new ConvexError("You can only message team members assigned to your projects");
      }
    }
    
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

// Debug query to see all users in database
export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    return users.map(u => ({
      _id: u._id,
      clerkId: u.clerkId,
      name: u.name,
      email: u.email,
      businessRole: u.businessRole,
      agencyId: u.agencyId,
      invitedByAgencyId: u.invitedByAgencyId,
      invitedByUserId: u.invitedByUserId
    }));
  },
});

// Debug query to analyze agency owner vs client relationships
export const debugAgencyRelationships = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();

    const agencyOwners = users.filter(u => u.businessRole === "agency_owner");
    const clients = users.filter(u => u.businessRole === "client");

    console.log("Agency owners:", agencyOwners.map(u => ({
      clerkId: u.clerkId,
      name: u.name,
      agencyId: u.agencyId
    })));

    console.log("Clients:", clients.map(u => ({
      clerkId: u.clerkId,
      name: u.name,
      invitedByAgencyId: u.invitedByAgencyId,
      invitedByUserId: u.invitedByUserId
    })));

    return {
      agencyOwners: agencyOwners.length,
      clients: clients.length,
      ownersWithAgencyId: agencyOwners.filter(u => u.agencyId).length,
      clientsWithInvitedByAgencyId: clients.filter(u => u.invitedByAgencyId).length
    };
  },
});

// Clean up test users - remove users with generic names
export const cleanupTestUsers = mutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();

    // Pattern to identify test users
    const testUserPatterns = [
      /^(team\s+)?member\s+\d+$/i,
      /^client\s+\d+$/i,
      /^user\s+\d+$/i,
      /^test\s/i,
      /^demo\s/i
    ];

    const testUsers = users.filter(user => {
      if (!user.name) return false;
      return testUserPatterns.some(pattern => pattern.test(user.name!.trim()));
    });

    console.log(`Found ${testUsers.length} test users to remove:`, testUsers.map(u => u.name));

    // Delete test users
    for (const testUser of testUsers) {
      await ctx.db.delete(testUser._id);
    }

    return {
      removedCount: testUsers.length,
      removedUsers: testUsers.map(u => ({ name: u.name, clerkId: u.clerkId }))
    };
  },
});

// Clean up test conversations and messages linked to test users
export const cleanupTestConversations = mutation({
  args: {},
  handler: async (ctx) => {
    // Get all conversations
    const conversations = await ctx.db.query("conversations").collect();

    // Get all users to identify test user IDs
    const users = await ctx.db.query("users").collect();
    const testUserPatterns = [
      /^(team\s+)?member\s+\d+$/i,
      /^client\s+\d+$/i,
      /^user\s+\d+$/i,
      /^test\s/i,
      /^demo\s/i
    ];

    const testUserIds = users
      .filter(user => user.name && testUserPatterns.some(pattern => pattern.test(user.name!.trim())))
      .map(user => user.clerkId);

    console.log(`Found ${testUserIds.length} test user IDs:`, testUserIds);

    // Find conversations involving test users
    const testConversations = conversations.filter(conv =>
      conv.participants.some(participantId => testUserIds.includes(participantId))
    );

    console.log(`Found ${testConversations.length} test conversations to remove`);

    let removedMessages = 0;
    // Clean up messages in test conversations
    for (const conv of testConversations) {
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_conversation", (q: any) => q.eq("conversationId", conv._id))
        .collect();

      for (const message of messages) {
        // Delete message read records
        const messageReads = await ctx.db
          .query("messageReads")
          .withIndex("by_message_user", (q: any) => q.eq("messageId", message._id))
          .collect();

        for (const read of messageReads) {
          await ctx.db.delete(read._id);
        }

        // Delete message
        await ctx.db.delete(message._id);
        removedMessages++;
      }

      // Delete conversation
      await ctx.db.delete(conv._id);
    }

    return {
      removedConversations: testConversations.length,
      removedMessages,
      testUserIds
    };
  },
});

// Get available users for conversations based on role
export const getAvailableUsersForConversations = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await getCurrentUser(ctx);
    let availableUsers: any[] = [];
    
    switch (currentUser.businessRole) {
      case 'agency_owner':
        // Agency owners can message anyone in their agency and all clients
        if (currentUser.agencyId) {
          // Get agency members
          const agencyMembers = await ctx.db
            .query("users")
            .withIndex("by_agency", (q: any) => q.eq("agencyId", currentUser.agencyId))
            .filter((q: any) => q.neq(q.field("clerkId"), currentUser.clerkId))
            .collect();
          
          // Get clients assigned to the agency
          const agencyClients = await ctx.db
            .query("users")
            .withIndex("by_agency", (q: any) => q.eq("invitedByAgencyId", currentUser.agencyId))
            .filter((q: any) => q.eq(q.field("businessRole"), "client"))
            .collect();
          
          availableUsers = [...agencyMembers, ...agencyClients];
        }
        break;
        
      case 'agency_member':
        // Agency members can message team members and assigned clients
        if (currentUser.agencyId) {
          // Get other agency members
          const teamMembers = await ctx.db
            .query("users")
            .withIndex("by_agency", (q: any) => q.eq("agencyId", currentUser.agencyId))
            .filter((q: any) => q.neq(q.field("clerkId"), currentUser.clerkId))
            .collect();
          
          // Get clients assigned to projects the member is part of
          const memberProjects = await ctx.db
            .query("projectAssignments")
            .withIndex("by_user", (q: any) => q.eq("userId", currentUser.clerkId))
            .collect();
          
          const projectIds = memberProjects.map(p => p.projectId);
          const projects = await Promise.all(
            projectIds.map(id => ctx.db.get(id))
          );
          
          const clientIds = [...new Set(projects.filter(Boolean).map((p: any) => p?.clientId))];
          const assignedClients = await Promise.all(
            clientIds.map(async (clientId) => {
              const user = await ctx.db
                .query("users")
                .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", clientId))
                .first();
              return user;
            })
          );
          
          availableUsers = [...teamMembers, ...assignedClients.filter(Boolean)];
        }
        break;
        
      case 'freelancer':
        // Freelancers can message clients from their projects
        const freelancerProjects = await ctx.db
          .query("projects")
          .withIndex("by_owner", (q: any) => q.eq("ownerId", currentUser.clerkId))
          .collect();
        
        const clientIds = [...new Set(freelancerProjects.map(p => p.clientId))];
        const clients = await Promise.all(
          clientIds.map(async (clientId) => {
            const user = await ctx.db
              .query("users")
              .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", clientId))
              .first();
            return user;
          })
        );
        
        availableUsers = clients.filter(Boolean);
        break;
        
      case 'client':
        // Clients can message team members assigned to their projects
        const clientProjects = await ctx.db
          .query("projects")
          .withIndex("by_client", (q: any) => q.eq("clientId", currentUser.clerkId))
          .collect();
        
        const projectIds = clientProjects.map(p => p._id);
        const assignments = await ctx.db
          .query("projectAssignments")
          .collect();
        
        const assignedUserIds = [...new Set(
          assignments
            .filter(a => projectIds.includes(a.projectId))
            .map(a => a.userId)
        )];
        
        const assignedUsers = await Promise.all(
          assignedUserIds.map(async (userId) => {
            const user = await ctx.db
              .query("users")
              .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", userId))
              .first();
            return user;
          })
        );
        
        availableUsers = assignedUsers.filter(Boolean);
        break;
    }
    
    return availableUsers;
  },
});

// Get total unread message count for current user (for sidebar badge)
export const getTotalUnreadMessageCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    
    // Get all conversations for the user
    const allConversations = await ctx.db
      .query("conversations")
      .order("desc")
      .collect();
    
    // Filter conversations the user is part of
    const userConversations = allConversations.filter(conv => 
      conv.participants.includes(user.clerkId)
    );
    
    let totalUnreadCount = 0;
    
    // Count unread messages across all conversations
    for (const conv of userConversations) {
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_conversation", (q: any) => 
          q.eq("conversationId", conv._id)
        )
        .filter((q: any) => q.eq(q.field("isDeleted"), false))
        .collect();
      
      // Count messages not sent by current user and not read
      for (const message of messages) {
        if (message.senderId !== user.clerkId) {
          const readRecord = await ctx.db
            .query("messageReads")
            .withIndex("by_message_user", (q: any) => 
              q.eq("messageId", message._id).eq("userId", user.clerkId)
            )
            .first();
          
          if (!readRecord) {
            totalUnreadCount++;
          }
        }
      }
    }
    
    return totalUnreadCount;
  },
});

// Test utility - create sample message data (for development/testing only)
export const createTestMessage = mutation({
  args: {
    fromUserId: v.string(),
    toUserId: v.string(), 
    content: v.string()
  },
  handler: async (ctx, args) => {
    // Create or get conversation between these users
    const allConversations = await ctx.db
      .query("conversations")
      .filter((q: any) => q.eq(q.field("type"), "direct"))
      .collect();
    
    let conversation = allConversations.find(conv => 
      conv.participants.includes(args.fromUserId) && 
      conv.participants.includes(args.toUserId)
    );
    
    if (!conversation) {
      // Create new conversation
      const conversationId = await ctx.db.insert("conversations", {
        type: "direct",
        participants: [args.fromUserId, args.toUserId],
        createdBy: args.fromUserId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      const newConversation = await ctx.db.get(conversationId);
      if (!newConversation) throw new Error("Failed to retrieve created conversation");
      conversation = newConversation;
    }
    
    const now = Date.now();
    
    // Create the message
    const messageId = await ctx.db.insert("messages", {
      conversationId: conversation._id,
      senderId: args.fromUserId,
      content: args.content,
      timestamp: now,
      isDeleted: false,
    });
    
    // Update conversation with last message info
    await ctx.db.patch(conversation._id, {
      lastMessage: args.content,
      lastMessageAt: now,
      updatedAt: now,
    });
    
    return { messageId, conversationId: conversation._id };
  },
});