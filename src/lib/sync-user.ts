import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function syncUserToConvex(userData: {
  clerkId: string;
  email: string;
  name?: string;
  avatar?: string;
  businessRole: "agency_owner" | "agency_member" | "freelancer" | "client";
  agencyId?: string;
}) {
  try {
    await convex.mutation(api.users.syncUserFromClerk, userData);
  } catch (error) {
    console.error("Failed to sync user to Convex:", error);
  }
}

export async function syncAgencyToConvex(agencyData: {
  clerkOrgId: string;
  name: string;
  ownerId: string;
}) {
  try {
    await convex.mutation(api.agencies.syncAgencyFromClerk, agencyData);
  } catch (error) {
    console.error("Failed to sync agency to Convex:", error);
  }
}