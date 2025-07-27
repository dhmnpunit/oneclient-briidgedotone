"use client";

import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Send } from "lucide-react";
import { useInvitations } from '@/hooks/useInvitations';

export function PendingInvitations() {
  const { pendingInvitations } = useInvitations();

  if (!pendingInvitations || pendingInvitations.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold mb-4">Pending Invitations</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pendingInvitations.map((invitation) => (
          <Card key={invitation.id} className="overflow-hidden border-dashed border-orange-200 bg-orange-50">
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mr-3">
                    <Send className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-base">{invitation.emailAddress}</h3>
                    <p className="text-sm text-orange-600">Invitation Pending</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <span className="text-sm capitalize">{invitation.status}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Sent</span>
                  <span className="text-sm">{new Date(invitation.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}