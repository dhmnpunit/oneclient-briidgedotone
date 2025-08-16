"use client";
import { useUser, useOrganizationList } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { SubscriptionGuard } from "@/components/SubscriptionGuard";

export default function CreateAgencyPage() {
  const { user } = useUser();
  const { createOrganization, setActive } = useOrganizationList();
  const router = useRouter();
  const [agencyName, setAgencyName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const syncUser = useMutation(api.users.syncUserFromClerk);
  const syncAgency = useMutation(api.agencies.syncAgencyFromClerk);

  const handleCreateAgency = async () => {
    if (!agencyName || !createOrganization || !user) return;

    setIsLoading(true);
    try {
      // Create Clerk organization
      const organization = await createOrganization({ name: agencyName });

      // Sync agency to Convex
      await syncAgency({
        clerkOrgId: organization.id,
        name: agencyName,
        ownerId: user.id,
      });

      // Sync updated user to Convex (preserve existing email)
      const userEmail = user.emailAddresses[0]?.emailAddress;
      if (userEmail) {
        await syncUser({
          clerkId: user.id,
          email: userEmail,
          name: user.fullName || "",
          avatar: user.imageUrl,
          businessRole: "agency_owner",
          agencyId: organization.id,
        });
      }

      // Try to set the new organization as active, fallback to reload
      try {
        if (setActive) {
          await setActive({ organization: organization });
        }
        router.push("/agency-owner/dashboard");
      } catch (error) {
        console.log("setActive failed, using page reload:", error);
        // Fallback: Force page reload to activate organization
        window.location.href = "/agency-owner/dashboard";
      }
    } catch (error) {
      console.error("Failed to create agency:", error);
      setIsLoading(false);
    }
  };

  return (
    <SubscriptionGuard requiresActive={false}>
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full space-y-8 p-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900">Create Your Agency</h2>
            <p className="mt-2 text-sm text-gray-600">
              Set up your agency to start managing your team
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Agency Name
            </label>
            <input
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter your agency name"
              disabled={isLoading}
            />
          </div>

          <button
            onClick={handleCreateAgency}
            disabled={!agencyName || isLoading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
          >
            {isLoading ? "Creating Agency..." : "Create Agency"}
          </button>

          <div className="text-center">
            <p className="text-xs text-gray-500">
              After creating your agency, you can invite team members and start managing clients.
            </p>
          </div>
        </div>
      </div>
    </SubscriptionGuard>
  );
}