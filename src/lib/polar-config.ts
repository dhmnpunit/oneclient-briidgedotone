// Polar product configuration
export const POLAR_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID!,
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
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_SMALL_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_SMALL_YEARLY_PRICE_ID!,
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
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_LARGE_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_TEAM_LARGE_YEARLY_PRICE_ID!,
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