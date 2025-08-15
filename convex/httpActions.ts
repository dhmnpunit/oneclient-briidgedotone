import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

// HTTP Action wrapper for syncUserFromClerk
export const syncUserFromClerk = httpAction(async (ctx, request) => {
  const args = await request.json();
  
  const result = await ctx.runMutation(internal.users.syncUserFromClerk, args);
  
  return new Response(JSON.stringify(result), {
    headers: { "Content-Type": "application/json" },
  });
});

// HTTP Action wrapper for getInvitationsByEmail
export const getInvitationsByEmail = httpAction(async (ctx, request) => {
  const args = await request.json();
  
  const result = await ctx.runQuery(internal.clientInvitations.getInvitationsByEmail, args);
  
  return new Response(JSON.stringify(result), {
    headers: { "Content-Type": "application/json" },
  });
});

// HTTP Action wrapper for syncAgencyFromClerk
export const syncAgencyFromClerk = httpAction(async (ctx, request) => {
  const args = await request.json();
  
  const result = await ctx.runMutation(internal.agencies.syncAgencyFromClerk, args);
  
  return new Response(JSON.stringify(result), {
    headers: { "Content-Type": "application/json" },
  });
});