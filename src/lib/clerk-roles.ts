// Clerk Role Configuration
// These roles need to be configured in Clerk Dashboard: https://dashboard.clerk.com
// Navigate to Configure → Roles and create these custom roles

export const ROLES = {
  AGENCY_OWNER: "agency_owner",
  AGENCY_MEMBER: "agency_member", 
  FREELANCER: "freelancer",
  CLIENT: "client"
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];

// Role configuration for Clerk Dashboard
export const roleConfigurations = {
  agency_owner: {
    key: "agency_owner",
    name: "Agency Owner",
    description: "Full agency management access"
  },
  agency_member: {
    key: "agency_member",
    name: "Agency Member",
    description: "Access to assigned client work"
  },
  freelancer: {
    key: "freelancer",
    name: "Freelancer",
    description: "Independent client management"
  },
  client: {
    key: "client",
    name: "Client",
    description: "View own projects only"
  }
};