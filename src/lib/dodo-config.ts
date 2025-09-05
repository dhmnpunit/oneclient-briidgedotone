// Dodo Payments product configuration
// Note: Dodo uses product_id instead of price_id concept
export const DODO_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 250,
    monthlyProductId: process.env.NEXT_PUBLIC_DODO_FREELANCER_MONTHLY_PRODUCT_ID!,
    yearlyProductId: process.env.NEXT_PUBLIC_DODO_FREELANCER_YEARLY_PRODUCT_ID!,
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
    monthlyPrice: 145,
    yearlyPrice: 1450,
    monthlyProductId: process.env.NEXT_PUBLIC_DODO_TEAM_SMALL_MONTHLY_PRODUCT_ID!,
    yearlyProductId: process.env.NEXT_PUBLIC_DODO_TEAM_SMALL_YEARLY_PRODUCT_ID!,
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
    monthlyPrice: 261,
    yearlyPrice: 2610,
    monthlyProductId: process.env.NEXT_PUBLIC_DODO_TEAM_LARGE_MONTHLY_PRODUCT_ID!,
    yearlyProductId: process.env.NEXT_PUBLIC_DODO_TEAM_LARGE_YEARLY_PRODUCT_ID!,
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

export type DodoPlanType = keyof typeof DODO_PLANS;