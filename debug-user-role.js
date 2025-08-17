// Debug script to check user role data
const { ConvexHttpClient } = require("convex/browser");

async function debugUserRole() {
  const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);
  
  try {
    // Get all users to see their data
    const users = await client.query("users.getAllUsers");
    console.log("All users in database:");
    users.forEach(user => {
      console.log({
        clerkId: user.clerkId,
        email: user.email,
        name: user.name,
        businessRole: user.businessRole,
        planType: user.planType,
        subscriptionId: user.subscriptionId
      });
    });
  } catch (error) {
    console.error("Error:", error);
  }
}

debugUserRole();