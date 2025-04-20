"use client"

import { useState, useRef, useEffect, useId } from "react"
import { motion, useAnimation, useInView, AnimatePresence } from "framer-motion"
import { Check, Sparkles, Zap, ArrowRight } from "lucide-react"
import { cn } from "../../lib/utils"

// Import the Grid and GridPattern components from FeatureSection
export const Grid = ({ pattern, size }: { pattern?: number[][]; size?: number }) => {
  const p = pattern ?? [
    [Math.floor(Math.random() * 4) + 7, Math.floor(Math.random() * 6) + 1],
    [Math.floor(Math.random() * 4) + 7, Math.floor(Math.random() * 6) + 1],
    [Math.floor(Math.random() * 4) + 7, Math.floor(Math.random() * 6) + 1],
    [Math.floor(Math.random() * 4) + 7, Math.floor(Math.random() * 6) + 1],
    [Math.floor(Math.random() * 4) + 7, Math.floor(Math.random() * 6) + 1],
  ];
  return (
    <div className="pointer-events-none absolute left-1/2 top-0 -ml-20 -mt-2 h-full w-full [mask-image:linear-gradient(white,transparent)]">
      <div className="absolute inset-0 bg-gradient-to-r [mask-image:radial-gradient(farthest-side_at_top,white,transparent)] from-zinc-100/30 to-zinc-300/30 opacity-100">
        <GridPattern
          width={size ?? 20}
          height={size ?? 20}
          x="-12"
          y="4"
          squares={p}
          className="absolute inset-0 h-full w-full mix-blend-overlay stroke-black/10 fill-black/10"
        />
      </div>
    </div>
  );
};

// Define proper types for GridPattern props
interface GridPatternProps {
  width: number;
  height: number;
  x: string;
  y: string;
  squares?: number[][];
  className?: string;
  [key: string]: unknown;
}

export function GridPattern({ width, height, x, y, squares, ...props }: GridPatternProps) {
  const patternId = useId();

  return (
    <svg aria-hidden="true" {...props}>
      <defs>
        <pattern
          id={patternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          x={x}
          y={y}
        >
          <path d={`M.5 ${height}V.5H${width}`} fill="none" />
        </pattern>
      </defs>
      <rect
        width="100%"
        height="100%"
        strokeWidth={0}
        fill={`url(#${patternId})`}
      />
      {squares && (
        <svg x={x} y={y} className="overflow-visible">
          {squares.map(([squareX, squareY], index: number) => (
            <rect
              strokeWidth="0"
              key={`${squareX}-${squareY}-${index}`}
              width={width + 1}
              height={height + 1}
              x={squareX * width}
              y={squareY * height}
            />
          ))}
        </svg>
      )}
    </svg>
  );
}

interface Feature {
  name: string;
  description: string;
  included: boolean;
}

interface PricingTier {
  name: string;
  price: {
    monthly: number;
    yearly: number;
  };
  description: string;
  features: Feature[];
  highlight?: boolean;
  badge?: string;
  icon: React.ReactNode;
  color?: string;
}

interface PricingSectionProps {
  tiers?: PricingTier[];
  className?: string;
}

const defaultTiers: PricingTier[] = [
    {
      name: "Freelancer",
      price: {
        monthly: 25,
        yearly: 240,
      },
      description: "For independent freelancers managing their own clients",
      color: "amber",
      icon: <Zap className="w-7 h-7" />,
      features: [
        {
          name: "Manage up to 10 clients",
          description: "Perfect for solo practitioners",
          included: true,
        },
        {
          name: "Clean, focused dashboard",
          description: "Simple, intuitive interface",
          included: true,
        },
        {
          name: "Basic client portal",
          description: "Client access to essential information",
          included: true,
        },
        {
          name: "Project management",
          description: "Track projects and deadlines",
          included: true,
        },
        {
          name: "Invoice generation",
          description: "Create professional invoices",
          included: true,
        },
        {
          name: "Document storage",
          description: "Store client files securely",
          included: true,
        },
        {
          name: "Email support",
          description: "Get help when you need it",
          included: true,
        },
        {
          name: "Best for solo consultants, coaches, creatives",
          description: "Ideal for independent professionals",
          included: true,
        },
      ],
    },
    {
      name: "Agency",
      price: {
        monthly: 29,
        yearly: 300,
      },
      description: "Each team member gets their own 10-client space",
      highlight: true,
      color: "blue",
      icon: <Sparkles className="w-7 h-7" />,
      features: [
        {
          name: "15 clients per team member",
          description: "Expanded client capacity",
          included: true,
        },
        {
          name: "Central team workspace",
          description: "Collaborate with your team",
          included: true,
        },
        {
          name: "Advanced client portal",
          description: "Enhanced client experience",
          included: true,
        },
        {
          name: "Project management with templates",
          description: "Streamline your workflow",
          included: true,
        },
        {
          name: "Automated invoicing",
          description: "Save time with automation",
          included: true,
        },
        {
          name: "Client onboarding workflows",
          description: "Create professional client experiences",
          included: true,
        },
        {
          name: "Analytics dashboard",
          description: "Track your business performance",
          included: true,
        },
        {
          name: "Priority support",
          description: "Get faster responses",
          included: true,
        },
        {
          name: "Built for studios, agencies, and distributed teams",
          description: "Perfect for collaborative teams",
          included: true,
        },
      ],
    },
    {
      name: "Enterprise",
      price: {
        monthly: 0,
        yearly: 0,
      },
      description: "For large teams or organizations with advanced needs",
      color: "purple",
      icon: <Sparkles className="w-7 h-7" />,
      features: [
        {
          name: "Unlimited clients & team members",
          description: "No limits on your growth",
          included: true,
        },
        {
          name: "Dedicated account manager",
          description: "Personalized support for your business",
          included: true,
        },
        {
          name: "White-labeled client portal",
          description: "Your branding, our technology",
          included: true,
        },
        {
          name: "Custom workflow automation",
          description: "Tailor processes to your needs",
          included: true,
        },
        {
          name: "API access & integrations",
          description: "Connect OneClient to your existing tools",
          included: true,
        },
        {
          name: "Advanced security features",
          description: "Enhanced protection for sensitive data",
          included: true,
        },
        {
          name: "Custom training & onboarding",
          description: "Ensure your team hits the ground running",
          included: true,
        },
        {
          name: "Tailored for enterprises and high-growth companies",
          description: "Scalable solutions for large organizations",
          included: true,
        },
      ],
    },
  ];

const PricingSection = ({ tiers = defaultTiers, className }: PricingSectionProps) => {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });
  const controls = useAnimation();

  useEffect(() => {
    if (isInView) {
      controls.start("visible");
    }
  }, [isInView, controls]);

  return (
    <section
      className={cn("py-12 lg:py-32 px-3 sm:px-4 bg-white", className)}
      id="pricing"
      ref={containerRef}
      aria-labelledby="pricing-heading"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          className="text-center mb-10 md:mb-16"
          initial={{ opacity: 0, y: -20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: -20 }}
          transition={{ duration: 0.6 }}
        >
          <h2 id="pricing-heading" className="hero-text text-2xl md:text-3xl lg:text-5xl font-bold mb-3 md:mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-sm md:text-lg px-2">
            Choose the plan that fits your needs. No hidden fees, cancel anytime.
          </p>
        </motion.div>

        {/* Billing Cycle Toggle */}
        <motion.div
          className="flex justify-center mb-10 md:mb-12"
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="inline-flex bg-gray-100 rounded-full p-1 items-center">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors",
                billingCycle === "monthly"
                  ? "bg-white text-black shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors relative",
                billingCycle === "yearly"
                  ? "bg-white text-black shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              Yearly
              <span className="absolute -top-2 -right-3 bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Save 20%
              </span>
            </button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {tiers.map((tier, index) => (
            <motion.div
              key={tier.name}
              initial="hidden"
              animate={controls}
              variants={{
                hidden: { opacity: 0, y: 50 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, delay: 0.2 + index * 0.1, ease: "easeOut" },
                },
              }}
              whileHover={{ scale: 1.03, transition: { duration: 0.2 } }}
              className={cn(
                "relative rounded-3xl overflow-hidden shadow-md border flex flex-col",
                tier.highlight
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 bg-white"
              )}
            >
              <div className="p-6 flex flex-col flex-grow">
                {/* Highlight Badge */}
                {tier.highlight && (
                  <span className="absolute top-0 right-6 bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-b-lg">
                    Most Popular
                  </span>
                )}

                {/* Header */}
                <div className="mb-4 flex items-center space-x-3">
                  <div
                    className={cn(
                      "p-2 rounded-lg",
                      tier.highlight ? "bg-blue-100" : `bg-${tier.color}-100`
                    )}
                  >
                    <div className={cn(tier.highlight ? "text-blue-600" : `text-${tier.color}-600`)}>{tier.icon}</div>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {tier.name}
                  </h3>
                </div>

                {/* Price */}
                <div className="mb-4">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={billingCycle}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-4xl font-bold text-gray-900"
                    >
                      {tier.price[billingCycle] > 0
                        ? `$${tier.price[billingCycle]}`
                        : "Custom"}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-sm text-gray-500 mt-1">
                    {tier.price[billingCycle] > 0
                      ? billingCycle === "monthly"
                        ? "per month"
                        : "per year (billed annually)"
                      : "Contact us for pricing"}
                  </p>
                </div>

                <p className="text-sm text-gray-600 mb-6 h-10">
                  {tier.description}
                </p>

                {/* Features List */}
                <ul className="space-y-3 mb-8 flex-grow">
                  {tier.features.map((feature) => (
                    <li key={feature.name} className="flex items-start">
                      <Check
                        className={cn(
                          "flex-shrink-0 w-5 h-5 mt-0.5",
                          tier.highlight ? "text-blue-500" : `text-${tier.color}-500`
                        )}
                        aria-hidden="true"
                      />
                      <span className="ml-3 text-sm text-gray-600">
                        {feature.name}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Action Button */}
                <div className="mt-auto">
                  <button
                    className={cn(
                      "w-full text-center px-6 py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center",
                      tier.highlight
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-black text-white hover:bg-gray-800"
                    )}
                  >
                    {tier.price[billingCycle] > 0
                      ? "Get Started"
                      : "Contact Sales"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </button>
                </div>
              </div>
              {/* Background Grid - reuse from FeatureCard if needed */}
              {tier.highlight && (
                <div className="absolute inset-0 pointer-events-none opacity-10 [mask-image:linear-gradient(transparent,white)]">
                    <Grid size={30} />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection; 