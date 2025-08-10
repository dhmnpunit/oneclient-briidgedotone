"use client";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ROLES, UserRole } from "@/lib/clerk-roles";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole: UserRole;
}

// Helper function to get user's dashboard URL based on their role
function getUserDashboardUrl(userRole: string): string {
  switch (userRole) {
    case ROLES.AGENCY_OWNER:
      return "/agency-owner/dashboard";
    case ROLES.AGENCY_MEMBER:
      return "/agency-member/dashboard";
    case ROLES.FREELANCER:
      return "/freelancer/dashboard";
    case ROLES.CLIENT:
      return "/client/dashboard";
    default:
      return "/onboarding"; // If no role set, go to onboarding
  }
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);
  
  // Get user from Convex to check their actual role
  const convexUser = useQuery(api.users.getCurrentUser);

  useEffect(() => {
    if (isLoaded && !isRedirecting) {
      // Check if user is authenticated
      if (!user) {
        setIsRedirecting(true);
        router.push("/sign-in");
        return;
      }

      // Wait for Convex user data to load
      if (convexUser === undefined) {
        return; // Still loading
      }

      // Check if user has required role in Convex
      let userRole = convexUser?.businessRole;
      
      // Fallback to Clerk metadata if no Convex role (for regular sign-ups)
      if (!userRole) {
        userRole = user.unsafeMetadata?.role as string;
      }
      
      if (userRole !== requiredRole) {
        setIsRedirecting(true);
        // Redirect to user's own dashboard instead of unauthorized page
        const userDashboard = getUserDashboardUrl(userRole);
        router.push(userDashboard);
        return;
      }
    }
  }, [user, isLoaded, convexUser, requiredRole, router, isRedirecting]);

  // Show loading while checking auth
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show loading if no user (redirect in progress)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to sign in...</p>
        </div>
      </div>
    );
  }

  // If still redirecting, show loading
  if (isRedirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  // Still loading Convex data
  if (convexUser === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Check role (same logic as useEffect)
  let userRole = convexUser?.businessRole;
  if (!userRole) {
    userRole = user.unsafeMetadata?.role as string;
  }
  
  if (userRole !== requiredRole) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  // User is authenticated and has correct role
  return <>{children}</>;
}