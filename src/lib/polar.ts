import { Polar } from "@polar-sh/sdk";

// Initialize Polar API client
const polar = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
});

export { polar };