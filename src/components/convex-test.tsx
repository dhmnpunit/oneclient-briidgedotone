"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";

export function ConvexTest() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  
  const user = useQuery(api.auth.getUser, email ? { email } : "skip");
  const createUser = useMutation(api.auth.createUser);
  
  const handleCreateUser = async () => {
    if (email) {
      await createUser({ email, name: name || undefined });
      alert("User created!");
    }
  };
  
  return (
    <div className="p-4 border rounded-lg max-w-md">
      <h3 className="text-lg font-semibold mb-4">Convex Test</h3>
      <div className="space-y-4">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 border rounded"
        />
        <input
          type="text"
          placeholder="Name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 border rounded"
        />
        <button
          onClick={handleCreateUser}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Create User
        </button>
        
        {user && (
          <div className="mt-4 p-3 bg-gray-100 rounded">
            <p>User found:</p>
            <p>Email: {user.email}</p>
            <p>Name: {user.name || "N/A"}</p>
          </div>
        )}
      </div>
    </div>
  );
}