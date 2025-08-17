"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { X, CheckIcon } from "lucide-react";
// import { useUsageLimits } from "@/hooks/useUsageLimits";

interface ClientInvitationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface InviteForm {
  name: string;
  email: string;
  phone: string;
  personalMessage: string;
}

export default function ClientInvitationForm({ 
  isOpen, 
  onClose, 
  onSuccess 
}: ClientInvitationFormProps) {
  const [inviteForm, setInviteForm] = useState<InviteForm>({
    name: "",
    email: "",
    phone: "",
    personalMessage: ""
  });
  const [isInviting, setIsInviting] = useState(false);
  const [errors, setErrors] = useState<Partial<InviteForm>>({});
  // const { usage, canAddClients, loading } = useUsageLimits();
  const canAddClients = true;
  const loading = false;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setInviteForm(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name as keyof InviteForm]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<InviteForm> = {};
    
    if (!inviteForm.name.trim()) {
      newErrors.name = "Name is required";
    }
    
    if (!inviteForm.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteForm.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendInvitation = async () => {
    if (!validateForm()) {
      return;
    }

    // Check client limit
    if (!canAddClients) {
      alert(`You've reached your client limit (${usage?.clientLimit || 0} clients). Please upgrade your plan to invite more clients.`);
      return;
    }

    setIsInviting(true);
    
    try {
      const response = await fetch('/api/invitations/client/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(inviteForm),
      });

      const result = await response.json();

      if (response.ok) {
        // Reset form
        setInviteForm({ name: "", email: "", phone: "", personalMessage: "" });
        setErrors({});
        
        // Call success callback if provided
        if (onSuccess) {
          onSuccess();
        }
        
        // Show success message
        alert('Invitation sent successfully!');
        
        // Close form
        onClose();
      } else {
        alert(`Failed to send invitation: ${result.error}`);
      }
    } catch (error) {
      console.error('Error sending invitation:', error);
      alert('Failed to send invitation. Please try again.');
    } finally {
      setIsInviting(false);
    }
  };

  const handleClose = () => {
    if (!isInviting) {
      setInviteForm({ name: "", email: "", phone: "", personalMessage: "" });
      setErrors({});
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-black/10 z-40"
        onClick={handleClose}
      />
      
      {/* Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[450px] h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">Invite Client</h3>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleClose} disabled={isInviting} title="Close Panel">
              <X className="h-5 w-5 text-gray-500" />
            </Button>
          </div>
          {usage && (
            <div className="mt-2 text-sm text-gray-600">
              {usage.clientCount} of {usage.clientLimit} clients used
              {!canAddClients && (
                <span className="ml-2 text-red-600 font-medium">• Limit reached</span>
              )}
            </div>
          )}
        </div>

        {/* Body (Form) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 pb-20">
          {/* Client Name (Required) */}
          <div>
            <label htmlFor="invite-name" className="block text-sm font-medium text-gray-700 mb-1">
              Client Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="invite-name"
              type="text"
              name="name"
              value={inviteForm.name}
              onChange={handleInputChange}
              placeholder="John Doe"
              required
              autoFocus
              disabled={isInviting}
              className={errors.name ? 'border-red-300' : ''}
            />
            {errors.name && (
              <p className="text-red-600 text-xs mt-1">{errors.name}</p>
            )}
          </div>

          {/* Email Address (Required) */}
          <div>
            <label htmlFor="invite-email" className="block text-sm font-medium text-gray-700 mb-1">
              Email Address <span className="text-red-500">*</span>
            </label>
            <Input
              id="invite-email"
              type="email"
              name="email"
              value={inviteForm.email}
              onChange={handleInputChange}
              placeholder="client@company.com"
              required
              disabled={isInviting}
              className={errors.email ? 'border-red-300' : ''}
            />
            {errors.email && (
              <p className="text-red-600 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          {/* Phone Number (Optional) */}
          <div>
            <label htmlFor="invite-phone" className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <Input
              id="invite-phone"
              type="tel"
              name="phone"
              value={inviteForm.phone}
              onChange={handleInputChange}
              placeholder="+1 (555) 123-4567"
              disabled={isInviting}
            />
          </div>

          {/* Personal Message (Optional) */}
          <div>
            <label htmlFor="invite-message" className="block text-sm font-medium text-gray-700 mb-1">
              Personal Message
            </label>
            <Textarea
              id="invite-message"
              name="personalMessage"
              value={inviteForm.personalMessage}
              onChange={handleInputChange}
              placeholder="We're excited to work with you on your upcoming project..."
              rows={4}
              disabled={isInviting}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 absolute bottom-0 left-0 right-0 flex justify-end space-x-3">
          <Button variant="ghost" onClick={handleClose} disabled={isInviting}>
            Cancel
          </Button>
          <Button
            onClick={handleSendInvitation}
            disabled={!inviteForm.name.trim() || !inviteForm.email.trim() || isInviting || !canAddClients}
          >
            <CheckIcon className="h-4 w-4 mr-2"/>
            {!canAddClients ? 'Client Limit Reached' : isInviting ? 'Sending...' : 'Send Invitation'}
          </Button>
        </div>
      </div>
    </>
  );
}