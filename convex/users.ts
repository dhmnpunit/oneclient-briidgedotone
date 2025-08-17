import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";

export const syncUserFromClerkInternal = internalMutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.optional(v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"),
      v.literal("freelancer"), 
      v.literal("client")
    )),
    agencyId: v.optional(v.string()),
    customAgencyId: v.optional(v.string()),
    invitedByUserId: v.optional(v.string()),
    invitedByAgencyId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existingUser) {
      // Update existing user - preserve invitation fields if not provided
      const updateData: any = {
        businessRole: args.businessRole,
        updatedAt: Date.now(),
      };
      
      // Only update email if provided AND not empty, otherwise preserve existing
      if (args.email && args.email.trim()) {
        updateData.email = args.email;
      }
      
      // Only update name if provided AND not empty, otherwise preserve existing
      if (args.name && args.name.trim()) {
        updateData.name = args.name;
      }
      
      // Only update avatar if provided AND not empty, otherwise preserve existing
      if (args.avatar && args.avatar.trim()) {
        updateData.avatar = args.avatar;
      };
      
      // Only update agencyId if provided AND not null/undefined, otherwise preserve existing
      if (args.agencyId !== undefined && args.agencyId !== null) {
        updateData.agencyId = args.agencyId;
      }
      
      // Only update customAgencyId if provided AND not null/undefined, otherwise preserve existing
      if (args.customAgencyId !== undefined && args.customAgencyId !== null) {
        updateData.customAgencyId = args.customAgencyId;
      }
      
      // Only update invitation fields if provided AND not null/undefined, otherwise preserve existing
      if (args.invitedByUserId !== undefined && args.invitedByUserId !== null) {
        updateData.invitedByUserId = args.invitedByUserId;
      }
      
      if (args.invitedByAgencyId !== undefined && args.invitedByAgencyId !== null) {
        updateData.invitedByAgencyId = args.invitedByAgencyId;
      }
      
      await ctx.db.patch(existingUser._id, updateData);
      return existingUser._id;
    } else {
      // Create new user
      const userData: any = {
        clerkId: args.clerkId,
        email: args.email,
        name: args.name,
        avatar: args.avatar,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Only add optional fields if they are provided
      if (args.businessRole !== undefined) {
        userData.businessRole = args.businessRole;
      }
      if (args.agencyId !== undefined) {
        userData.agencyId = args.agencyId;
      }
      if (args.customAgencyId !== undefined) {
        userData.customAgencyId = args.customAgencyId;
      }
      if (args.invitedByUserId !== undefined) {
        userData.invitedByUserId = args.invitedByUserId;
      }
      if (args.invitedByAgencyId !== undefined) {
        userData.invitedByAgencyId = args.invitedByAgencyId;
      }

      return await ctx.db.insert("users", userData);
    }
  },
});

export const getCurrentUserInternal = internalQuery({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});

// Public version for client use
export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

// Internal version for server use
export const getUserByClerkIdInternal = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

// Update user role (called after successful payment)
export const updateUserRole = internalMutation({
  args: {
    clerkId: v.string(),
    businessRole: v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"),
      v.literal("freelancer"), 
      v.literal("client")
    ),
  },
  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existingUser) {
      await ctx.db.patch(existingUser._id, {
        businessRole: args.businessRole,
        updatedAt: Date.now(),
      });
      return { success: true, userId: existingUser._id };
    } else {
      // User doesn't exist yet - will be synced on next login
      return { success: false, reason: 'User not found in database' };
    }
  },
});

// Public version for client use
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});

// Debug query to get all users
export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("users").collect();
  },
});

// Simple email update mutation for webhooks
export const updateUserEmail = mutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    console.log(`updateUserEmail called with clerkId: ${args.clerkId}, email: ${args.email}`);
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    console.log(`Found user:`, user ? { _id: user._id, currentEmail: user.email, businessRole: user.businessRole } : 'null');

    if (user) {
      console.log(`Attempting to patch user ${user._id} with email: ${args.email}`);
      
      try {
        await ctx.db.patch(user._id, {
          email: args.email,
          updatedAt: Date.now(),
        });
        
        // Verify the update worked
        const updatedUser = await ctx.db.get(user._id);
        console.log(`After patch - user email is now: ${updatedUser?.email}`);
        
        return { 
          success: true, 
          updatedEmail: args.email, 
          actualEmailInDB: updatedUser?.email,
          userIdPatched: user._id
        };
      } catch (error) {
        console.error(`Error patching user:`, error);
        return { success: false, reason: 'Patch failed', error: String(error) };
      }
    }
    return { success: false, reason: 'User not found' };
  },
});

// Public version for webhooks
export const syncUserFromClerk = mutation({
  args: {
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.optional(v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"),
      v.literal("freelancer"), 
      v.literal("client")
    )),
    agencyId: v.optional(v.string()),
    customAgencyId: v.optional(v.string()),
    invitedByUserId: v.optional(v.string()),
    invitedByAgencyId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existingUser) {
      // Update existing user - preserve invitation fields if not provided
      const updateData: any = {
        businessRole: args.businessRole,
        updatedAt: Date.now(),
      };
      
      // Update email only if provided and valid, otherwise preserve existing
      if (args.email !== undefined) {
        if (args.email && args.email.trim()) {
          updateData.email = args.email;
        } else if (existingUser.email && existingUser.email.trim()) {
          updateData.email = existingUser.email; // Preserve existing if it's valid
        } else {
          updateData.email = args.email || ''; // Use provided email even if empty
        }
      }
      // If email not provided at all, don't update it (preserve existing)
      
      // Only update name if provided AND not empty, otherwise preserve existing
      if (args.name && args.name.trim()) {
        updateData.name = args.name;
      }
      
      // Only update avatar if provided AND not empty, otherwise preserve existing
      if (args.avatar && args.avatar.trim()) {
        updateData.avatar = args.avatar;
      };
      
      // Only update agencyId if provided AND not null/undefined, otherwise preserve existing
      if (args.agencyId !== undefined && args.agencyId !== null) {
        updateData.agencyId = args.agencyId;
      }
      
      // Only update customAgencyId if provided AND not null/undefined, otherwise preserve existing
      if (args.customAgencyId !== undefined && args.customAgencyId !== null) {
        updateData.customAgencyId = args.customAgencyId;
      }
      
      // Only update invitation fields if provided AND not null/undefined, otherwise preserve existing
      if (args.invitedByUserId !== undefined && args.invitedByUserId !== null) {
        updateData.invitedByUserId = args.invitedByUserId;
      }
      
      if (args.invitedByAgencyId !== undefined && args.invitedByAgencyId !== null) {
        updateData.invitedByAgencyId = args.invitedByAgencyId;
      }
      
      await ctx.db.patch(existingUser._id, updateData);
      return existingUser._id;
    } else {
      // Create new user
      const userData: any = {
        clerkId: args.clerkId,
        email: args.email || '',
        name: args.name,
        avatar: args.avatar,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Only add optional fields if they are provided
      if (args.businessRole !== undefined) {
        userData.businessRole = args.businessRole;
      }
      if (args.agencyId !== undefined) {
        userData.agencyId = args.agencyId;
      }
      if (args.customAgencyId !== undefined) {
        userData.customAgencyId = args.customAgencyId;
      }
      if (args.invitedByUserId !== undefined) {
        userData.invitedByUserId = args.invitedByUserId;
      }
      if (args.invitedByAgencyId !== undefined) {
        userData.invitedByAgencyId = args.invitedByAgencyId;
      }

      const newUserId = await ctx.db.insert("users", userData);
      return newUserId;
    }
  },
});