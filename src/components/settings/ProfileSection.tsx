"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User, Mail } from "lucide-react";
import { useUser, useClerk } from '@clerk/nextjs';

interface ProfileSectionProps {
  role: string;
  agencyName?: string;
  companyName?: string;
}

export function ProfileSection({ role, agencyName, companyName }: ProfileSectionProps) {
  const { user } = useUser();
  const { openUserProfile } = useClerk();

  return (
    <Card className="bg-white border border-[#E0E0E0]">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold text-[#333333]">Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-4">
          <Avatar className="h-16 w-16">
            {user?.imageUrl ? (
              <img 
                src={user.imageUrl} 
                alt={user.fullName || ''} 
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-[#F5F5F5] flex items-center justify-center">
                <User className="h-8 w-8 text-[#707070]" />
              </div>
            )}
          </Avatar>
          
          <div className="flex-1 space-y-2">
            <div>
              <h3 className="text-base font-medium text-[#333333]">
                {user?.fullName || 'User'}
              </h3>
              <p className="text-sm text-[#707070]">{role}</p>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="border-[#E0E0E0] text-[#565656]">
                <Mail className="h-3 w-3 mr-1" />
                {user?.primaryEmailAddress?.emailAddress || 'No email'}
              </Badge>
              
              {agencyName && (
                <Badge variant="outline" className="border-[#E0E0E0] text-[#565656]">
                  Agency: {agencyName}
                </Badge>
              )}
              
              {companyName && (
                <Badge variant="outline" className="border-[#E0E0E0] text-[#565656]">
                  Company: {companyName}
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <div className="pt-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => openUserProfile()}
            className="border-[#E0E0E0] text-[#333333] hover:bg-[#F5F5F5]"
          >
            Manage Account
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}