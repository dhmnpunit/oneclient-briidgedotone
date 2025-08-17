"use client";

import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Send } from "lucide-react";
import Image from 'next/image';
import { useInvitations } from '@/hooks/useInvitations';
import { BillingPreview } from '@/components/BillingPreview';
// import { useUsageLimits } from '@/hooks/useUsageLimits';
// import { InvitationFormData } from '@/hooks/useInvitations'; // Commented out as unused

interface InvitationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function InvitationForm({ isOpen, onClose, onSuccess }: InvitationFormProps) {
  const {
    invitationForm,
    formErrors,
    isInviting,
    handleInvitationInputChange,
    sendInvitation,
    resetInvitationForm,
  } = useInvitations();
  // const { usage, canAddTeamMembers } = useUsageLimits();
  const canAddTeamMembers = true;

  // Generate Dicebear avatar URL
  const getAvatarUrl = (seed: string) => {
    return `https://api.dicebear.com/7.x/micah/svg?seed=${encodeURIComponent(seed)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check team member limit
    if (!canAddTeamMembers) {
      alert(`You've reached your team member limit (${usage?.teamMemberLimit || 0} members). Please upgrade your plan to invite more team members.`);
      return;
    }
    
    const result = await sendInvitation();
    
    if (result.success) {
      onSuccess?.();
      onClose();
      alert("Invitation sent successfully!");
    } else {
      alert(result.error || "Failed to send invitation. Please try again.");
    }
  };

  const handleClose = () => {
    resetInvitationForm();
    onClose();
  };

  return (
    <div 
      className={`fixed top-0 right-0 w-full md:w-[500px] h-full bg-[#EFEFEF] shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="p-6 h-full flex flex-col">
        <div className="mb-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Invite Team Member</h2>
            <button onClick={handleClose} className="text-gray-500 hover:text-gray-700">
              <X className="h-6 w-6" />
            </button>
          </div>
          {usage && (
            <div className="mt-2 text-sm text-gray-600">
              {usage.teamMemberCount} of {usage.teamMemberLimit} team members
              {!canAddTeamMembers && (
                <span className="ml-2 text-red-600 font-medium">• Limit reached</span>
              )}
            </div>
          )}
        </div>
        
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          {/* Avatar Preview */}
          <div className="flex flex-col items-center mb-6">
            <div className="h-24 w-24 rounded-full overflow-hidden mb-4 bg-white flex items-center justify-center border border-gray-200">
              {invitationForm.name ? (
                <Image 
                  src={getAvatarUrl(invitationForm.name.replace(/\s+/g, '-'))}
                  alt="Avatar preview"
                  width={96}
                  height={96}
                  style={{ width: '100%', height: 'auto' }}
                  className="object-cover"
                />
              ) : (
                <div className="flex items-center justify-center h-full w-full bg-gray-100 text-gray-400 text-2xl">
                  <Send className="h-8 w-8" />
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500">Team member will be invited via email</p>
          </div>

          {/* Billing Preview */}
          <BillingPreview type="add" memberName={invitationForm.name || 'this member'} />

          {/* Invitation Information */}
          <div className="bg-white rounded-lg p-4 mb-4 border border-[#E0E0E0]">
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
              <Send className="h-4 w-4 mr-2 text-gray-500" />
              Invitation Details
            </h4>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-sm text-gray-500 mb-1.5 block">
                  Full Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Enter full name"
                  value={invitationForm.name}
                  onChange={handleInvitationInputChange}
                  className="w-full"
                />
                {formErrors.name && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>
                )}
              </div>
              
              <div>
                <Label htmlFor="email" className="text-sm text-gray-500 mb-1.5 block">
                  Email Address <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter email address"
                  value={invitationForm.email}
                  onChange={handleInvitationInputChange}
                  className="w-full"
                />
                {formErrors.email && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.email}</p>
                )}
              </div>
              
              <div>
                <Label htmlFor="message" className="text-sm text-gray-500 mb-1.5 block">
                  Personal Message (Optional)
                </Label>
                <textarea
                  id="message"
                  name="message"
                  placeholder="Add a personal message to the invitation..."
                  value={invitationForm.message}
                  onChange={handleInvitationInputChange}
                  className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  rows={3}
                />
                {formErrors.message && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.message}</p>
                )}
              </div>
            </div>
          </div>
          
          <div className="mt-6 space-y-3">
            <Button 
              type="submit" 
              disabled={isInviting || !canAddTeamMembers}
              className="w-full bg-black hover:bg-gray-800 text-white h-10 disabled:opacity-50"
            >
              {!canAddTeamMembers ? (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Team Member Limit Reached
                </>
              ) : isInviting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Sending Invitation...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Invitation
                </>
              )}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              className="w-full h-10"
              onClick={handleClose}
              disabled={isInviting}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}