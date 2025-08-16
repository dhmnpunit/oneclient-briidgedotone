/**
 * DEPRECATED: This onboarding page is no longer used in the streamlined flow.
 * Users now go directly to /subscribe after sign-up, where plan selection determines their role.
 * 
 * New flow: Sign up → Subscribe (plan = role) → Dashboard
 * Old flow: Sign up → Onboarding (choose role) → Subscribe → Dashboard
 * 
 * This page is kept for backwards compatibility but should not be used in new implementations.
 */

"use client";
import { useUser, useOrganizationList } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { ROLES } from "@/lib/clerk-roles";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function OnboardingPage() {
  const { user, isLoaded: clerkLoaded } = useUser();
  const { organizationList, isLoaded: orgsLoaded } = useOrganizationList({
    userMemberships: true,
  });
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const syncUser = useMutation(api.users.syncUserFromClerk);
  const convexUser = useQuery(api.users.getCurrentUser);

  // Check if user already has a role
  useEffect(() => {
    if (!clerkLoaded || !user || !orgsLoaded) {
      setCheckingRole(false);
      return;
    }

    // Check if user is part of an organization (agency member)
    if (organizationList && organizationList.length > 0) {
      // User is part of an organization - they're an agency member
      console.log("User is part of organization(s), treating as agency member");
      
      // Sync user as agency member
      const firstOrg = organizationList[0];
      syncUser({
        clerkId: user.id,
        email: user.emailAddresses[0]?.emailAddress || "",
        name: user.fullName || "",
        avatar: user.imageUrl,
        businessRole: 'agency_member',
        agencyId: firstOrg.organization.id,
      }).then(() => {
        // Update Clerk metadata
        user.update({
          unsafeMetadata: {
            role: 'agency_member',
          },
        }).then(() => {
          router.push('/agency-member/dashboard');
        });
      });
      return;
    }

    if (convexUser) {
      // User exists in Convex
      if (convexUser.businessRole) {
        // User already has a role - redirect them with small delay to prevent loop
        console.log("User already has role:", convexUser.businessRole);
        
        setTimeout(() => {
          switch (convexUser.businessRole) {
            case 'agency_owner':
            case 'freelancer':
              // These roles need subscription - check if they have one
              router.push('/dashboard'); // Smart redirect will handle subscription check
              break;
            case 'agency_member':
              router.push('/agency-member/dashboard');
              break;
            case 'client':
              router.push('/client/dashboard');
              break;
            default:
              // Stay on onboarding if role is unknown
              setCheckingRole(false);
          }
        }, 100);
        return;
      } else {
        // User exists but no role - show onboarding
        setCheckingRole(false);
      }
    } else if (convexUser === null) {
      // User doesn't exist in Convex - show onboarding
      setCheckingRole(false);
    }
    // If convexUser is undefined, still loading
  }, [clerkLoaded, user, convexUser, router, orgsLoaded, organizationList, syncUser]);

  // Show loading while checking for existing role
  if (checkingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Setting up your account...</p>
        </div>
      </div>
    );
  }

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
      } else if (selectedRole === ROLES.FREELANCER) {
        // Freelancers need subscription - redirect to subscribe page
        router.push("/subscribe");
      } else {
        // Other roles (clients, etc.) don't need subscription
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