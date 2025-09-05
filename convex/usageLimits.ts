import { v } from "convex/values";
import { query } from "./_generated/server";

// Plan limits defined here to avoid import issues
const PLAN_LIMITS = {
  freelancer: { clientLimit: 10, userLimit: 1 },
  team_small: { clientLimit: 75, userLimit: 5 },
  team_large: { clientLimit: 150, userLimit: 10 }
};

// Get current usage counts for a user
export const getUserUsage = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    if (!args.ownerId) return null;

    // Get subscription to determine plan
    const subscription = await ctx.db
      .query("dodoSubscriptions")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .filter((q) => q.neq(q.field("status"), "cancelled"))
      .first();

    if (!subscription) return null;

    // Count current clients
    const clientCount = await ctx.db
      .query("clients")
      .withIndex("by_assigned_to", (q) => q.eq("assignedToId", args.ownerId))
      .collect()
      .then(clients => clients.length);

    // Count current team members (for agencies)
    let teamMemberCount = 1; // Owner counts as 1
    
    if (subscription.planType !== 'freelancer') {
      // Get the user's custom agency
      const userMembership = await ctx.db
        .query("agencyMemberships")
        .withIndex("by_user", (q) => q.eq("userId", args.ownerId))
        .first();
      
      if (userMembership) {
        // Count all members in the custom agency
        const allMemberships = await ctx.db
          .query("agencyMemberships")
          .withIndex("by_agency", (q) => q.eq("agencyId", userMembership.agencyId))
          .collect();
        teamMemberCount = allMemberships.length;
      }
    }

    // Get plan limits
    const planKey = subscription.planType === 'team_small' ? 'team_small' :
                   subscription.planType === 'team_large' ? 'team_large' : 
                   'freelancer';
    
    const planLimits = PLAN_LIMITS[planKey];

    return {
      planType: subscription.planType,
      clientCount,
      clientLimit: planLimits.clientLimit,
      teamMemberCount,
      teamMemberLimit: planLimits.userLimit,
      canAddClients: clientCount < planLimits.clientLimit,
      canAddTeamMembers: teamMemberCount < planLimits.userLimit,
    };
  },
});