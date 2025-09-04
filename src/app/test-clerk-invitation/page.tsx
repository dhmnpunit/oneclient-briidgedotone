"use client";

import React from 'react';
import { SignUp } from '@clerk/nextjs';
import { User, Mail, Building2, Clock, CheckCircle } from 'lucide-react';

export default function TestClerkInvitationPage() {
  // Mock invitation data for testing
  const mockInvitation = {
    agencyName: "openhub",
    inviterName: "Punit Singh",
    email: "spunit2006@gmail.com",
    personalMessage: "Welcome to our agency! We're excited to have you join our team and work on amazing projects together.",
    expiresAt: new Date("2025-10-09").getTime()
  };

  return (
    <div className="min-h-screen bg-[#EFEFEF] flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="grid lg:grid-cols-2 min-h-[700px]">
            
            {/* Left Panel - Invitation Details */}
            <div className="bg-gray-50 p-12 flex flex-col justify-center border-r border-gray-200">
              <div className="max-w-sm mx-auto w-full">
                
                {/* Header */}
                <div className="text-center mb-10">
                  <div className="w-14 h-14 bg-[#444] rounded-lg flex items-center justify-center mx-auto mb-4">
                    <User className="w-7 h-7 text-white" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-1">Welcome to the Team!</h1>
                  <p className="text-[#444] font-semibold text-lg mb-1">{mockInvitation.agencyName}</p>
                  <p className="text-gray-500 text-sm">You've been invited to join as a team member</p>
                </div>

                {/* Invitation Details */}
                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                      <User className="w-4 h-4 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-0.5">Invited by</p>
                      <p className="text-gray-900 font-medium text-sm">{mockInvitation.inviterName}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                      <Mail className="w-4 h-4 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-0.5">Your email</p>
                      <p className="text-gray-900 font-medium text-sm">{mockInvitation.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                      <Building2 className="w-4 h-4 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-0.5">Agency</p>
                      <p className="text-gray-900 font-medium text-sm">{mockInvitation.agencyName}</p>
                    </div>
                  </div>
                </div>

                {/* Personal Message */}
                {mockInvitation.personalMessage && (
                  <div className="bg-white rounded-lg p-4 mb-8 border border-gray-200">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Personal Message</p>
                    <p className="text-gray-700 text-sm italic leading-relaxed">"{mockInvitation.personalMessage}"</p>
                  </div>
                )}

                
                {/* Expiration */}
                <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                  <Clock className="w-4 h-4" />
                  <p>Invitation expires {new Date(mockInvitation.expiresAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            {/* Right Panel - Signup Form with Clerk */}
            <div className="p-12 flex flex-col justify-center bg-white">
              <div className="max-w-sm mx-auto w-full">
                

                {/* Clerk Signup Component */}
                <div className="clerk-signup-wrapper">
                  <SignUp 
                    appearance={{
                      elements: {
                        // Hide default card styling
                        card: "shadow-none border-0 bg-transparent",
                        
                        // Hide default headers since we have custom ones
                        headerTitle: "hidden",
                        headerSubtitle: "hidden",
                        
                        // Style the form elements to match your design
                        formButtonPrimary: `
                          bg-[#444] hover:bg-[#333] text-white 
                          border-0 rounded-md font-medium
                          transition-colors duration-200
                        `,
                        
                        // Input styling to match your forms
                        formFieldInput: `
                          border-gray-200 rounded-md
                          focus:border-[#444] focus:ring-2 focus:ring-[#444]/20
                          transition-all duration-200
                        `,
                        
                        formFieldLabel: "text-sm font-medium text-gray-700",
                        
                        // Style the divider
                        dividerLine: "bg-gray-200",
                        dividerText: "text-gray-500 text-sm",
                        
                        // Social buttons
                        socialButtonsBlockButton: `
                          border-gray-200 rounded-md
                          hover:bg-gray-50 transition-colors duration-200
                        `,
                        
                        // Form container
                        form: "space-y-4",
                        
                        // Footer links
                        footerActionLink: "text-[#444] hover:text-[#333] font-medium",
                        
                        // Error messages
                        formFieldErrorText: "text-red-600 text-sm mt-1",
                        
                        // Other elements
                        identityPreviewText: "text-gray-600",
                        identityPreviewEditButtonIcon: "text-gray-400 hover:text-gray-600",
                        
                        // Password field
                        formFieldInputShowPasswordButton: "text-gray-400 hover:text-gray-600",
                        
                        // Loading states
                        formButtonPrimaryLoading: "bg-[#444]",
                      },
                      layout: {
                        socialButtonsVariant: "blockButton",
                        socialButtonsPlacement: "top",
                      },
                    }}
                    signInUrl="/sign-in"
                    forceRedirectUrl="/dashboard"
                  />
                </div>

              </div>
            </div>
            
          </div>
        </div>
      </div>
    </div>
  );
}