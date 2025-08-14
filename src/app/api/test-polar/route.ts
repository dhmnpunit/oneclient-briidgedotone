import { NextResponse } from "next/server";
import { polar } from "@/lib/polar";

export async function GET() {
  try {
    // Test Polar API connection by getting organization info
    const organizations = await polar.organizations.list({});
    
    return NextResponse.json({ 
      success: true, 
      message: "Polar API connection successful",
      organizationCount: organizations.result?.items?.length || 0
    });
  } catch (error) {
    console.error("Polar API test failed:", error);
    return NextResponse.json(
      { success: false, message: "Polar API connection failed", error: String(error) },
      { status: 500 }
    );
  }
}