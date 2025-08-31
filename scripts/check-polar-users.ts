#!/usr/bin/env tsx

/**
 * Simple script to check if we have any active Polar subscribers
 * This helps determine if we need to migrate users or can safely remove Polar
 */

import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

async function checkPolarUsers() {
  console.log("🔍 Checking for active Polar subscribers...\n");
  
  try {
    // Check all users with polar subscriptions
    const allUsers = await convex.query(api.users.getAllUsers);
    
    const usersWithPolarSubs = allUsers.filter(user => 
      user.subscriptionId || user.polarCustomerId
    );
    
    console.log(`📊 Total users in database: ${allUsers.length}`);
    console.log(`🔵 Users with Polar references: ${usersWithPolarSubs.length}`);
    
    if (usersWithPolarSubs.length > 0) {
      console.log("\n🔵 Polar Users Found:");
      usersWithPolarSubs.forEach((user, index) => {
        console.log(`  ${index + 1}. ${user.email} (${user.businessRole || 'no role'})`);
        console.log(`     Polar Customer ID: ${user.polarCustomerId || 'none'}`);
        console.log(`     Subscription ID: ${user.subscriptionId || 'none'}`);
        console.log(`     Plan Type: ${user.planType || 'none'}\n`);
      });
    }
    
    // Check polar subscriptions table
    let polarSubs = [];
    try {
      polarSubs = await convex.query(api.polarSubscriptions.getAllPolarSubscriptions);
      console.log(`🔵 Active Polar subscriptions: ${polarSubs.length}`);
    } catch (e) {
      console.log("🔵 No polar subscriptions found or table doesn't exist");
    }
    
    // Check dodo users for comparison
    const usersWithDodoSubs = allUsers.filter(user => 
      user.dodoCustomerId || user.dodoSubscriptionId
    );
    console.log(`🟢 Users with Dodo references: ${usersWithDodoSubs.length}`);
    
    console.log("\n" + "=".repeat(50));
    console.log("📋 REMOVAL RECOMMENDATION:");
    console.log("=".repeat(50));
    
    if (usersWithPolarSubs.length === 0) {
      console.log("✅ SAFE TO REMOVE: No active Polar users found");
      console.log("✅ You can proceed with Polar cleanup immediately");
    } else {
      console.log("⚠️  MIGRATION NEEDED: Active Polar users found");
      console.log("⚠️  You should migrate these users to Dodo first");
      console.log(`⚠️  ${usersWithPolarSubs.length} users need to be migrated`);
    }
    
  } catch (error) {
    console.error("❌ Error checking users:", error);
  }
}

// Run the check
checkPolarUsers();