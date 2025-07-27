import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const syncAgencyFromClerk = mutation({
  args: {
    clerkOrgId: v.string(),
    name: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const existingAgency = await ctx.db
      .query("agencies")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();

    if (existingAgency) {
      await ctx.db.patch(existingAgency._id, {
        name: args.name,
        ownerId: args.ownerId,
      });
      return existingAgency._id;
    } else {
      return await ctx.db.insert("agencies", {
        clerkOrgId: args.clerkOrgId,
        name: args.name,
        ownerId: args.ownerId,
        createdAt: Date.now(),
      });
    }
  },
});

export const getAgencyMembers = query({
  args: { agencyId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .collect();
  },
});

export const getAgencyByClerkOrgId = query({
  args: { clerkOrgId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agencies")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();
  },
});