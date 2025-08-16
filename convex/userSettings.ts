import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Get user profile with all settings
export const getUserProfile = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
  },
});

// Update profile information
export const updateProfile = mutation({
  args: {
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    bio: v.optional(v.string()),
    location: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    if (!user) throw new Error("User not found");
    
    await ctx.db.patch(user._id, {
      ...args,
      updatedAt: Date.now(),
    });
    
    return { success: true };
  },
});

// Update notification settings
export const updateNotificationSettings = mutation({
  args: {
    emailNotifications: v.optional(v.boolean()),
    projectUpdates: v.optional(v.boolean()),
    teamMessages: v.optional(v.boolean()),
    clientMessages: v.optional(v.boolean()),
    invoiceNotifications: v.optional(v.boolean()),
    taskUpdates: v.optional(v.boolean()),
    marketingEmails: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    if (!user) throw new Error("User not found");
    
    const currentSettings = user.notificationSettings || {
      emailNotifications: true,
      projectUpdates: true,
      teamMessages: true,
      clientMessages: true,
      invoiceNotifications: true,
      taskUpdates: false,
      marketingEmails: false,
    };
    
    await ctx.db.patch(user._id, {
      notificationSettings: { ...currentSettings, ...args },
      updatedAt: Date.now(),
    });
    
    return { success: true };
  },
});

// Update UI preferences
export const updateUIPreferences = mutation({
  args: {
    theme: v.optional(v.union(v.literal("light"), v.literal("dark"), v.literal("system"))),
    language: v.optional(v.string()),
    timezone: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
    currency: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", q => q.eq("clerkId", identity.subject))
      .first();
      
    if (!user) throw new Error("User not found");
    
    const currentPrefs = user.uiPreferences || {
      theme: "system",
      language: "en",
      timezone: "UTC",
      dateFormat: "MM/DD/YYYY",
      currency: "USD",
    };
    
    await ctx.db.patch(user._id, {
      uiPreferences: { ...currentPrefs, ...args },
      updatedAt: Date.now(),
    });
    
    return { success: true };
  },
});