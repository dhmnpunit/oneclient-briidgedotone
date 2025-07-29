import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new project
export const createProject = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    clientId: v.string(),
    ownerId: v.string(),
    agencyId: v.optional(v.string()),
    status: v.optional(v.union(
      v.literal("planned"),
      v.literal("in_progress"), 
      v.literal("on_hold"),
      v.literal("completed"),
      v.literal("cancelled")
    )),
    dueDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projects", {
      title: args.title,
      description: args.description,
      clientId: args.clientId,
      ownerId: args.ownerId,
      agencyId: args.agencyId,
      status: args.status || "planned",
      priority: "medium",
      startDate: Date.now(),
      dueDate: args.dueDate,
      progress: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

// Get projects by owner (agency owner or freelancer)
export const getProjectsByOwner = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .collect();
  },
});

// Get projects by client
export const getProjectsByClient = query({
  args: { clientId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .collect();
  },
});

// Get single project by ID
export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});