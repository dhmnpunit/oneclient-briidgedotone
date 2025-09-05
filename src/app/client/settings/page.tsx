"use client";

import React, { useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Button } from "@/components/ui/button";
import { User, Mail, LogOut } from 'lucide-react';

export default function ClientSettingsPage() {
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  
  // Get client data to find company name
  const clientData = useQuery(
    api.clients.getClientByUserId,
    user?.id ? { userId: user.id } : "skip"
  );
  

  if (!isLoaded || !user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account and notification preferences</p>
        </div>
      </div>

      {/* Profile & Company */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 max-w-2xl">
        <div className="flex items-start gap-3 mb-4">
          <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
            {user?.imageUrl ? (
              <img 
                src={user.imageUrl} 
                alt={user.fullName || ''} 
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-6 w-6 text-gray-400" />
            )}
          </div>
          <div className="flex-1">
            <p className="font-medium text-[#444]">{user?.fullName || 'User'}</p>
            <p className="text-sm text-gray-500">Client</p>
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Mail className="h-3 w-3" />
              {user?.primaryEmailAddress?.emailAddress || 'No email'}
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => openUserProfile()}
          >
            Manage Account
          </Button>
        </div>
        
        {clientData?.name && (
          <div className="border-t pt-3">
            <div className="space-y-1">
              <p className="text-sm text-gray-600">Company Name</p>
              <p className="text-[#444]">{clientData.name}</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Logout Section */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-[#444] mb-1">Sign Out</h3>
            <p className="text-sm text-gray-500">Sign out of your account</p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => signOut()}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}