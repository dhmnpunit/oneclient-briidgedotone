"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, SignUp } from '@clerk/nextjs';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, Mail, User, Clock, X } from "lucide-react";

interface TeamInvitationData {
  email: string;
  name?: string;
  agencyName: string;
  inviterName: string;
  personalMessage?: string;
  expiresAt: number;
}

export default function TeamInvitationPage() {
  const { token } = useParams();
  const router = useRouter();
  const { user, isLoaded } = useUser();
  
  const [invitation, setInvitation] = useState<TeamInvitationData | null>(null);
  const [isValidating, setIsValidating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    if (token) {
      validateInvitation(token as string);
    }
  }, [token]);

  useEffect(() => {
    console.log('Team invitation effect:', { isLoaded, hasUser: !!user, hasInvitation: !!invitation, isAccepting });
    
    // If user is already signed in and we have a valid invitation, accept it
    if (isLoaded && user && invitation && !isAccepting) {
      console.log('Auto-accepting team invitation for user:', user.id);
      
      // Add delay to ensure Clerk's server-side auth is synchronized
      const timer = setTimeout(() => {
        handleAcceptInvitation();
      }, 2000); // 2 second delay for auth sync
      
      return () => clearTimeout(timer);
    }
  }, [isLoaded, user, invitation]);

  const validateInvitation = async (invitationToken: string) => {
    try {
      const response = await fetch(`/api/invitations/team/validate?token=${invitationToken}`);
      const result = await response.json();

      if (response.ok && result.valid) {
        setInvitation(result.invitation);
      } else {
        setError(result.error || 'Invalid invitation');
      }
    } catch (err) {
      console.error('Error validating team invitation:', err);
      setError('Failed to validate invitation');
    } finally {
      setIsValidating(false);
    }
  };

  const handleAcceptInvitation = async () => {
    console.log('handleAcceptInvitation called:', { user: user?.id, token });
    
    if (!user || !token) {
      console.log('Missing user or token, cannot accept invitation');
      return;
    }
    
    setIsAccepting(true);
    try {
      console.log('Sending invitation acceptance request...');
      const response = await fetch('/api/invitations/team/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });

      const result = await response.json();
      
      if (response.ok) {
        // Redirect to agency member dashboard
        router.push('/agency-member/dashboard');
      } else {
        setError(result.error || 'Failed to accept invitation');
        setIsAccepting(false);
      }
    } catch (err) {
      console.error('Error accepting team invitation:', err);
      setError('Failed to accept invitation');
      setIsAccepting(false);
    }
  };

  if (isValidating) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Validating your invitation...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <X className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Invalid Invitation</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button 
              onClick={() => router.push('/')}
              variant="outline"
              className="w-full"
            >
              Go to Homepage
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invitation) {
    return null;
  }

  // Check if invitation is expired
  const isExpired = Date.now() > invitation.expiresAt;
  
  if (isExpired) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-yellow-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Clock className="h-12 w-12 text-orange-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Invitation Expired</h1>
            <p className="text-gray-600 mb-6">
              This team invitation has expired. Please contact {invitation.inviterName} for a new invitation.
            </p>
            <Button 
              onClick={() => router.push('/')}
              variant="outline"
              className="w-full"
            >
              Go to Homepage
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isAccepting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Joining Team...</h1>
            <p className="text-gray-600">Setting up your account and redirecting to your dashboard.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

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
                  <p className="text-[#444] font-semibold text-lg mb-1">{invitation.agencyName}</p>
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
                      <p className="text-gray-900 font-medium text-sm">{invitation.inviterName}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                      <Mail className="w-4 h-4 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-0.5">Your email</p>
                      <p className="text-gray-900 font-medium text-sm">{invitation.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                      <Building2 className="w-4 h-4 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-0.5">Agency</p>
                      <p className="text-gray-900 font-medium text-sm">{invitation.agencyName}</p>
                    </div>
                  </div>
                </div>

                {/* Personal Message */}
                {invitation.personalMessage && (
                  <div className="bg-white rounded-lg p-4 mb-8 border border-gray-200">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Personal Message</p>
                    <p className="text-gray-700 text-sm italic leading-relaxed">"{invitation.personalMessage}"</p>
                  </div>
                )}
                
                {/* Expiration */}
                <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                  <Clock className="w-4 h-4" />
                  <p>Invitation expires {new Date(invitation.expiresAt).toLocaleDateString()}</p>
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
                    forceRedirectUrl={`/invite/team/${token}`}
                    signInUrl="/sign-in"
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