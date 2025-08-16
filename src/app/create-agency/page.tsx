"use client";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { SubscriptionGuard } from "@/components/SubscriptionGuard";

export default function CreateAgencyPage() {
  const { user } = useUser();
  const router = useRouter();
  const [agencyName, setAgencyName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const syncUser = useMutation(api.users.syncUserFromClerk);
  const createCustomAgency = useMutation(api.customAgencies.createCustomAgency);

  const handleCreateAgency = async () => {
    if (!agencyName || !user) return;

    setIsLoading(true);
    try {
      // Create custom agency
      const result = await createCustomAgency({
        name: agencyName,
        ownerId: user.id,
      });

      // Update user with agency owner role and custom agency ID
      const userEmail = user.emailAddresses[0]?.emailAddress;
      if (userEmail) {
        await syncUser({
          clerkId: user.id,
          email: userEmail,
          name: user.fullName || "",
          avatar: user.imageUrl,
          businessRole: "agency_owner",
          customAgencyId: result.customId,
        });
      }

      // Redirect to agency dashboard
      router.push("/agency-owner/dashboard");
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