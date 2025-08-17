"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

export default function DebugAuthPage() {
  const { user, isLoaded, isSignedIn } = useUser();
  const convexUser = useQuery(api.users.getCurrentUser);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Debug Auth Status</h1>
      
      <div className="space-y-4">
        <div className="border p-4 rounded">
          <h2 className="font-bold">Clerk Status:</h2>
          <p>isLoaded: {String(isLoaded)}</p>
          <p>isSignedIn: {String(isSignedIn)}</p>
          <p>user.id: {user?.id || 'null'}</p>
          <p>user.email: {user?.emailAddresses?.[0]?.emailAddress || 'null'}</p>
        </div>

        <div className="border p-4 rounded">
          <h2 className="font-bold">Convex User:</h2>
          <pre>{JSON.stringify(convexUser, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
}