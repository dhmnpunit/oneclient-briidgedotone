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
    
    // Filter conversations based on user role
    let userConversations = [];
    
    switch (user.businessRole) {
      case 'agency_owner':
        // Agency owners can see team members in their agency and clients they invited

        // Get agency membership to find proper team members
        const ownerMembership = await ctx.db
          .query("agencyMemberships")
          .withIndex("by_user", (q) => q.eq("userId", user.clerkId))
          .first();

        let potentialContacts: any[] = [];

        if (ownerMembership) {
          // Get real team members from agencyMemberships table
          const teamMemberships = await ctx.db
            .query("agencyMemberships")
            .withIndex("by_agency", (q) => q.eq("agencyId", ownerMembership.agencyId))
            .collect();

          const teamMembers = await Promise.all(
            teamMemberships
              .filter(m => m.userId !== user.clerkId) // Exclude current user
              .map(async (member) => {
                return await ctx.db
                  .query("users")
                  .withIndex("by_clerk_id", (q) => q.eq("clerkId", member.userId))
                  .first();
              })
          );

          // Get properly invited clients (only those invited by this agency owner or their agency)
          const invitedClients = await ctx.db
            .query("users")
            .filter((q) =>
              q.and(
                q.eq(q.field("businessRole"), "client"),
                q.or(
                  q.eq(q.field("invitedByUserId"), user.clerkId),
                  q.eq(q.field("invitedByAgencyId"), ownerMembership.agencyId)
                )
              )
            )
            .collect();

          potentialContacts = [...teamMembers.filter(Boolean), ...invitedClients];
        } else {
          // Fallback: If no agency membership found, get only directly invited clients
          console.warn('No agency membership found for agency owner:', user.clerkId);
          const directClients = await ctx.db
            .query("users")
            .filter((q) =>
              q.and(
                q.eq(q.field("businessRole"), "client"),
                q.eq(q.field("invitedByUserId"), user.clerkId)
              )
            )
            .collect();
          potentialContacts = directClients;
        }

        // ENHANCED SECURITY: Comprehensive validation and phantom user detection
        const validatedContacts = await Promise.all(
          potentialContacts.map(async (contact) => {
            // Step 1: Basic data validation
            if (!contact || !contact.clerkId || !contact.businessRole || (!contact.name && !contact.email)) {
              console.warn('Skipping contact with missing basic data:', contact);
              return null;
            }

            // Step 2: Verify user actually exists in database (prevent phantom references)
            const userExists = await ctx.db
              .query("users")
              .withIndex("by_clerk_id", (q) => q.eq("clerkId", contact.clerkId))
              .first();

            if (!userExists) {
              console.warn('Skipping non-existent user reference:', contact.clerkId);
              return null;
            }

            // Step 3: Filter out phantom users with suspicious names (demo/test data)
            const suspiciousNamePattern = /^(client|team\s*member|member|user)\s*\d*$/i;
            if (contact.name && (
                suspiciousNamePattern.test(contact.name.trim()) ||
                contact.name === 'Unknown User' ||
                contact.name.startsWith('Mock ') ||
                contact.name.includes('Test ')
              )) {
              console.warn('Skipping phantom/demo user:', contact.name, contact.clerkId);
              return null;
            }

            // Step 4: Agency boundary enforcement - verify business relationships
            if (contact.businessRole === 'client') {
              // Ensure client actually belongs to this agency
              const validClientRelationship = contact.invitedByUserId === user.clerkId ||
                                            contact.invitedByAgencyId === ownerMembership?.agencyId;

              if (!validClientRelationship) {
                console.warn('Skipping client from different agency:', contact.name, {
                  contactInvitedBy: contact.invitedByUserId,
                  contactAgency: contact.invitedByAgencyId,
                  currentUser: user.clerkId,
                  currentAgency: ownerMembership?.agencyId
                });
                return null;
              }
            }

            if (contact.businessRole === 'agency_member' && ownerMembership) {
              // Verify team member actually belongs to this agency
              const membershipExists = await ctx.db
                .query("agencyMemberships")
                .withIndex("by_agency_user", (q) =>
                  q.eq("agencyId", ownerMembership.agencyId).eq("userId", contact.clerkId))
                .first();

              if (!membershipExists) {
                console.warn('Skipping team member from different agency:', contact.name, contact.clerkId);
                return null;
              }
            }

            return contact;
          })
        );

        // Filter out null results and ensure we have clean, validated contacts
        const validContacts = validatedContacts.filter(Boolean);

        // Now filter existing conversations to only include valid participants
        const validParticipantIds = new Set(validContacts.map(c => c.clerkId));
        const existingConversations = allConversations.filter(conv => {
          // Must include current user
          if (!conv.participants.includes(user.clerkId)) return false;

          // All other participants must be in our valid contacts list
          return conv.participants.every(participantId =>
            participantId === user.clerkId || validParticipantIds.has(participantId)
          );
        });

        // Enhanced debug logging with security metrics
        console.log('Agency Owner Messaging Security Debug:', {
          userId: user.clerkId,
          ownerMembership: ownerMembership?.agencyId || 'MISSING',
          potentialContacts: potentialContacts.length,
          validatedContacts: validContacts.length,
          filteredOut: potentialContacts.length - validContacts.length,
          existingConversations: existingConversations.length,
          allConversations: allConversations.length,
          securityFiltering: 'ENABLED'
        });

        // Create virtual conversations for contacts without existing conversations
        const now = Date.now();
        const virtualConversations = [];

        for (const contact of validContacts) {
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
      clerkId: u.clerkId,
      name: u.name,
      email: u.email,
      businessRole: u.businessRole,
      agencyId: u.agencyId,
      invitedByAgencyId: u.invitedByAgencyId
    }));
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
        // Agency owners can message team members in their agency and clients they invited
        const ownerMembership = await ctx.db
          .query("agencyMemberships")
          .withIndex("by_user", (q: any) => q.eq("userId", currentUser.clerkId))
          .first();

        if (ownerMembership) {
          // Get real team members from agencyMemberships table
          const teamMemberships = await ctx.db
            .query("agencyMemberships")
            .withIndex("by_agency", (q: any) => q.eq("agencyId", ownerMembership.agencyId))
            .collect();

          const agencyMembers = await Promise.all(
            teamMemberships
              .filter(m => m.userId !== currentUser.clerkId) // Exclude current user
              .map(async (member) => {
                return await ctx.db
                  .query("users")
                  .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", member.userId))
                  .first();
              })
          );

          // Get properly invited clients (only those invited by this agency owner or their agency)
          const agencyClients = await ctx.db
            .query("users")
            .filter((q: any) =>
              q.and(
                q.eq(q.field("businessRole"), "client"),
                q.or(
                  q.eq(q.field("invitedByUserId"), currentUser.clerkId),
                  q.eq(q.field("invitedByAgencyId"), ownerMembership.agencyId)
                )
              )
            )
            .collect();

          availableUsers = [...agencyMembers.filter(Boolean), ...agencyClients];
        } else {
          // Fallback: If no agency membership found, get only directly invited clients
          console.warn('No agency membership found for agency owner (getAvailableUsers):', currentUser.clerkId);
          const directClients = await ctx.db
            .query("users")
            .filter((q: any) =>
              q.and(
                q.eq(q.field("businessRole"), "client"),
                q.eq(q.field("invitedByUserId"), currentUser.clerkId)
              )
            )
            .collect();
          availableUsers = directClients;
        }

        // ENHANCED SECURITY: Comprehensive validation and phantom user detection (same as getConversationsForUser)
        const validatedUsers = await Promise.all(
          availableUsers.map(async (user) => {
            // Step 1: Basic data validation
            if (!user || !user.clerkId || !user.businessRole || (!user.name && !user.email)) {
              console.warn('Skipping available user with missing basic data:', user);
              return null;
            }

            // Step 2: Verify user actually exists in database (prevent phantom references)
            const userExists = await ctx.db
              .query("users")
              .withIndex("by_clerk_id", (q) => q.eq("clerkId", user.clerkId))
              .first();

            if (!userExists) {
              console.warn('Skipping non-existent user reference in available users:', user.clerkId);
              return null;
            }

            // Step 3: Filter out phantom users with suspicious names (demo/test data)
            const suspiciousNamePattern = /^(client|team\s*member|member|user)\s*\d*$/i;
            if (user.name && (
                suspiciousNamePattern.test(user.name.trim()) ||
                user.name === 'Unknown User' ||
                user.name.startsWith('Mock ') ||
                user.name.includes('Test ')
              )) {
              console.warn('Skipping phantom/demo user in available users:', user.name, user.clerkId);
              return null;
            }

            // Step 4: Agency boundary enforcement - verify business relationships
            if (user.businessRole === 'client') {
              // Ensure client actually belongs to this agency
              const validClientRelationship = user.invitedByUserId === currentUser.clerkId ||
                                            user.invitedByAgencyId === ownerMembership?.agencyId;

              if (!validClientRelationship) {
                console.warn('Skipping client from different agency in available users:', user.name, {
                  contactInvitedBy: user.invitedByUserId,
                  contactAgency: user.invitedByAgencyId,
                  currentUser: currentUser.clerkId,
                  currentAgency: ownerMembership?.agencyId
                });
                return null;
              }
            }

            if (user.businessRole === 'agency_member' && ownerMembership) {
              // Verify team member actually belongs to this agency
              const membershipExists = await ctx.db
                .query("agencyMemberships")
                .withIndex("by_agency_user", (q) =>
                  q.eq("agencyId", ownerMembership.agencyId).eq("userId", user.clerkId))
                .first();

              if (!membershipExists) {
                console.warn('Skipping team member from different agency in available users:', user.name, user.clerkId);
                return null;
              }
            }

            return user;
          })
        );

        // Filter out null results and ensure we have clean, validated users
        availableUsers = validatedUsers.filter(Boolean);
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