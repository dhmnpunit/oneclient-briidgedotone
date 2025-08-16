"use client";

import { useState, useEffect } from 'react';
import { useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
// import { Button } from "@/components/ui/button"; // Commented out as unused
import { X, Mail, Clock, MoreHorizontal } from "lucide-react";

interface PendingClientInvitationsProps {
  onInvitationUpdate?: () => void;
}

export default function PendingClientInvitations({ 
  onInvitationUpdate 
}: PendingClientInvitationsProps) {
  const { user, isLoaded } = useUser();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  
  // Get pending invitations for current user
  const pendingInvitations = useQuery(
    api.clientInvitations.getPendingInvitations,
    isLoaded && user?.id ? { inviterUserId: user.id } : "skip"
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeDropdown && 
          !(event.target as Element).closest('.dropdown-menu') && 
          !(event.target as Element).closest('.dropdown-trigger')) {
        setActiveDropdown(null);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeDropdown]);

  const handleCancelInvitation = async (invitationId: string) => {
    if (!confirm('Are you sure you want to cancel this invitation?')) {
      return;
    }

    try {
      const response = await fetch('/api/invitations/client/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ invitationId }),
      });

      if (response.ok) {
        alert('Invitation cancelled successfully');
        if (onInvitationUpdate) {
          onInvitationUpdate();
        }
      } else {
        const result = await response.json();
        alert(`Failed to cancel invitation: ${result.error}`);
      }
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      alert('Failed to cancel invitation. Please try again.');
    }
    
    setActiveDropdown(null);
  };

  const handleResendInvitation = async (email: string, companyName?: string, personalMessage?: string) => {
    try {
      const response = await fetch('/api/invitations/client/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          companyName: companyName || "",
          personalMessage: personalMessage || ""
        }),
      });

      if (response.ok) {
        alert('Invitation resent successfully');
        if (onInvitationUpdate) {
          onInvitationUpdate();
        }
      } else {
        const result = await response.json();
        alert(`Failed to resend invitation: ${result.error}`);
      }
    } catch (error) {
      console.error('Error resending invitation:', error);
      alert('Failed to resend invitation. Please try again.');
    }
    
    setActiveDropdown(null);
  };

  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (days > 0) {
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

  const getDaysUntilExpiry = (expiresAt: number) => {
    const now = Date.now();
    const diff = expiresAt - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return Math.max(0, days);
  };

  // Don't render anything if user isn't loaded yet
  if (!isLoaded) {
    return null;
  }

  // Don't render if no user or no pending invitations
  if (!user || !pendingInvitations || pendingInvitations.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-blue-900 flex items-center">
            <Mail className="h-4 w-4 mr-2" />
            Pending Client Invitations ({pendingInvitations.length})
          </h3>
        </div>
        
        <div className="space-y-3">
          {pendingInvitations.map((invitation) => (
            <div 
              key={invitation._id} 
              className="bg-white rounded-md p-3 border border-blue-100"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                    <span className="text-sm font-medium text-gray-900 truncate">
                      {invitation.email}
                    </span>
                  </div>
                  
                  <div className="flex items-center mt-1 text-xs text-gray-500">
                    {invitation.companyName && (
                      <span className="mr-3">{invitation.companyName}</span>
                    )}
                    <Clock className="h-3 w-3 mr-1" />
                    <span className="mr-3">Sent {formatTimeAgo(invitation.createdAt)}</span>
                    <span className="text-amber-600">
                      Expires in {getDaysUntilExpiry(invitation.expiresAt)} days
                    </span>
                  </div>
                </div>
                
                <div className="relative ml-2">
                  <button 
                    className="text-gray-400 hover:text-gray-600 dropdown-trigger"
                    onClick={() => setActiveDropdown(
                      activeDropdown === invitation._id ? null : invitation._id
                    )}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                  
                  {activeDropdown === invitation._id && (
                    <div className="absolute right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-10 w-48 dropdown-menu">
                      <button
                        className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left flex items-center"
                        onClick={() => handleResendInvitation(
                          invitation.email, 
                          invitation.companyName, 
                          invitation.personalMessage
                        )}
                      >
                        <Mail className="h-4 w-4 mr-2 text-gray-500" />
                        Resend Invitation
                      </button>
                      
                      <div className="border-t border-gray-100 my-1"></div>
                      
                      <button
                        className="px-3 py-2 text-sm text-red-600 hover:bg-gray-50 w-full text-left flex items-center"
                        onClick={() => handleCancelInvitation(invitation._id)}
                      >
                        <X className="h-4 w-4 mr-2 text-red-500" />
                        Cancel Invitation
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}