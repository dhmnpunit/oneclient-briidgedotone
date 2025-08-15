// Polar product configuration
export const POLAR_PLANS = {
  freelancer: {
    name: "Freelancer",
    monthlyPrice: 25,
    yearlyPrice: 240,
    monthlyPriceId: process.env.NEXT_PUBLIC_POLAR_FREELANCER_MONTHLY_PRICE_ID!,
    yearlyPriceId: process.env.NEXT_PUBLIC_POLAR_FREELANCER_YEARLY_PRICE_ID!,
    clientLimit: 10,
    features: [
      "Up to 10 clients",
      "Project management", 
      "Invoice generation",
      "Basic client portal",
      "Email support"
    ]
  }
} as const;

export type PlanType = keyof typeof POLAR_PLANS;