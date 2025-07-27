"use client";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLES } from "@/lib/clerk-roles";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function OnboardingPage() {
  const { user } = useUser();
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const syncUser = useMutation(api.users.syncUserFromClerk);

  const handleRoleSelection = async () => {
    if (!user || !selectedRole) return;

    setIsLoading(true);
    try {
      // Update Clerk metadata
      await user.update({
        unsafeMetadata: {
          role: selectedRole,
        },
      });

      // Sync user to Convex
      await syncUser({
        clerkId: user.id,
        email: user.emailAddresses[0]?.emailAddress || "",
        name: user.fullName || "",
        avatar: user.imageUrl,
        businessRole: selectedRole as any,
      });

      // Redirect based on role
      if (selectedRole === ROLES.AGENCY_OWNER) {
        router.push("/create-agency");
      } else {
        router.push(`/${selectedRole}/dashboard`);
      }
    } catch (error) {
      console.error("Failed to update user role:", error);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">Choose Your Account Type</h2>
          <p className="mt-2 text-sm text-gray-600">
            Select how you'll be using OneClient
          </p>
        </div>

        <div className="space-y-4">
          <label className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
            <input
              type="radio"
              name="role"
              value={ROLES.FREELANCER}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="h-4 w-4 text-blue-600 border-gray-300"
            />
            <div className="ml-3">
              <div className="text-sm font-medium text-gray-900">Freelancer</div>
              <div className="text-sm text-gray-500">Manage up to 10 clients independently</div>
            </div>
          </label>

          <label className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
            <input
              type="radio"
              name="role"
              value={ROLES.AGENCY_OWNER}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="h-4 w-4 text-blue-600 border-gray-300"
            />
            <div className="ml-3">
              <div className="text-sm font-medium text-gray-900">Agency Owner</div>
              <div className="text-sm text-gray-500">Build and manage a team</div>
            </div>
          </label>
        </div>

        <button
          onClick={handleRoleSelection}
          disabled={!selectedRole || isLoading}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
        >
          {isLoading ? "Setting up..." : "Continue"}
        </button>

        <p className="text-xs text-gray-500 text-center">
          Agency members and clients are invited by agency owners or freelancers
        </p>
      </div>
    </div>
  );
}