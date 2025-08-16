// Polar product configuration
export const POLAR_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyPriceId: "9f810ea5-30e6-4f96-9737-f1b2bcea59cd",
    yearlyPriceId: "15a23a55-8249-4f48-8b24-821b56328a90",
    clientLimit: 10,
    userLimit: 1,
    features: [
      "Up to 1 user",
      "Up to 10 clients",
      "Project management", 
      "Invoice generation",
      "Basic client portal",
      "Email support"
    ]
  },
  team_small: {
    name: "Team Small",
    monthlyPrice: 79,
    yearlyPrice: 790,
    monthlyPriceId: "014f1b14-954a-4578-9c7d-7866f6e1d0f4",
    yearlyPriceId: "79bf3df6-4f90-48a7-9a1d-66851934b661",
    clientLimit: 75,
    userLimit: 5,
    features: [
      "Up to 5 team members",
      "Up to 75 clients total",
      "Team workspace",
      "Advanced client portal",
      "Project templates",
      "Priority support"
    ]
  },
  team_large: {
    name: "Team Large",
    monthlyPrice: 149,
    yearlyPrice: 1490,
    monthlyPriceId: "55e39ced-9899-4bbb-ae4b-133378b77935",
    yearlyPriceId: "8986b4bc-1b8a-4df7-9dbd-491603919b0b",
    clientLimit: 150,
    userLimit: 10,
    features: [
      "Up to 10 team members",
      "Up to 150 clients total",
      "Advanced team workspace",
      "Premium client portal",
      "Custom project templates",
      "Advanced analytics",
      "Priority support"
    ]
  }
} as const;

export type PlanType = keyof typeof POLAR_PLANS;