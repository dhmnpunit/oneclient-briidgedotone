"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface ClientInvitationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface InviteForm {
  email: string;
  companyName: string;
  personalMessage: string;
}

export default function ClientInvitationForm({ 
  isOpen, 
  onClose, 
  onSuccess 
}: ClientInvitationFormProps) {
  const [inviteForm, setInviteForm] = useState<InviteForm>({
    email: "",
    companyName: "",
    personalMessage: ""
  });
  const [isInviting, setIsInviting] = useState(false);
  const [errors, setErrors] = useState<Partial<InviteForm>>({});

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
    
    if (!inviteForm.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteForm.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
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
        setInviteForm({ email: "", companyName: "", personalMessage: "" });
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
      setInviteForm({ email: "", companyName: "", personalMessage: "" });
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
        className={`fixed top-0 right-0 w-full md:w-[450px] h-full bg-[#EFEFEF] shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-6 h-full flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Invite Client</h2>
            <button 
              onClick={handleClose} 
              disabled={isInviting}
              className="text-gray-500 hover:text-gray-700 disabled:opacity-50"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          
          <form onSubmit={handleSendInvitation} className="flex-1 overflow-y-auto">
            {/* Client Information */}
            <div className="bg-white rounded-lg p-4 mb-4 border border-[#E0E0E0]">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Client Information</h4>
              
              <div className="divide-y divide-gray-100">
                <div className="py-2 flex items-start">
                  <label htmlFor="invite-email" className="w-1/3 text-sm text-gray-500 pt-2">
                    Email Address *
                  </label>
                  <div className="w-2/3">
                    <input
                      type="email"
                      id="invite-email"
                      name="email"
                      value={inviteForm.email}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-sm font-medium ${
                        errors.email ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="client@company.com"
                      disabled={isInviting}
                      required
                    />
                    {errors.email && (
                      <p className="text-red-600 text-xs mt-1">{errors.email}</p>
                    )}
                  </div>
                </div>
                
                <div className="py-2 flex items-center">
                  <label htmlFor="invite-company" className="w-1/3 text-sm text-gray-500">
                    Company Name
                  </label>
                  <div className="w-2/3">
                    <input
                      type="text"
                      id="invite-company"
                      name="companyName"
                      value={inviteForm.companyName}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-sm font-medium"
                      placeholder="Company Inc."
                      disabled={isInviting}
                    />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Personal Message */}
            <div className="bg-white rounded-lg p-4 mb-4 border border-[#E0E0E0]">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Personal Message (Optional)</h4>
              
              <textarea
                name="personalMessage"
                value={inviteForm.personalMessage}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white text-sm resize-none"
                placeholder="We're excited to work with you on your upcoming project..."
                disabled={isInviting}
              />
            </div>
            
            <div className="mt-6">
              <Button 
                type="submit" 
                disabled={isInviting}
                className="w-full bg-black hover:bg-gray-800 text-white h-10 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isInviting ? 'Sending Invitation...' : 'Send Invitation'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}