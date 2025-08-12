"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, SignUp } from '@clerk/nextjs';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Building2, Mail, User, Clock, X } from "lucide-react";

interface InvitationData {
  email: string;
  companyName?: string;
  personalMessage?: string;
  inviterName?: string;
  agencyName?: string;
  createdAt: number;
}

export default function ClientInvitationPage() {
  const { token } = useParams();
  const router = useRouter();
  const { user, isLoaded } = useUser();
  
  const [invitation, setInvitation] = useState<InvitationData | null>(null);
  const [isValidating, setIsValidating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    if (token) {
      validateInvitation(token as string);
    }
  }, [token]);

  useEffect(() => {
    // If user is already signed in and we have a valid invitation, accept it
    if (isLoaded && user && invitation && !isAccepting) {
      // Add delay to ensure Clerk's server-side auth is synchronized
      // This prevents "Unauthorized" errors when redirecting after signup
      const timer = setTimeout(() => {
        handleAcceptInvitation();
      }, 2000); // 2 second delay for auth sync
      
      return () => clearTimeout(timer);
    }
  }, [isLoaded, user, invitation]);

  const validateInvitation = async (invitationToken: string) => {
    try {
      const response = await fetch(`/api/invitations/client/validate?token=${invitationToken}`);
      const result = await response.json();

      if (response.ok && result.valid) {
        setInvitation(result.invitation);
      } else {
        setError(result.error || 'Invalid invitation');
      }
    } catch (err) {
      console.error('Error validating invitation:', err);
      setError('Failed to validate invitation');
    } finally {
      setIsValidating(false);
    }
  };

  const handleAcceptInvitation = async () => {
    if (!user || !token) return;

    setIsAccepting(true);
    
    try {
      const response = await fetch('/api/invitations/client/accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: token as string,
          clerkUserId: user.id,
        }),
      });

      if (response.ok) {
        // Redirect to client dashboard
        router.push('/client/dashboard');
      } else {
        const result = await response.json();
        setError(result.error || 'Failed to accept invitation');
      }
    } catch (err) {
      console.error('Error accepting invitation:', err);
      setError('Failed to accept invitation');
    } finally {
      setIsAccepting(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Loading state
  if (isValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Validating invitation...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
              <X className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">Invalid Invitation</h1>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => router.push('/')} variant="outline">
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Valid invitation - show signup or acceptance
  if (!invitation) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">O</span>
              </div>
              <span className="ml-3 text-2xl font-bold text-gray-900">OneClient</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">You're Invited!</h1>
            <p className="text-gray-600">Join the OneClient platform to collaborate on projects</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            
            {/* Invitation Details */}
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-semibold mb-4">Invitation Details</h2>
                  
                  <div className="space-y-4">
                    {invitation.agencyName && (
                      <div className="flex items-center">
                        <Building2 className="w-5 h-5 text-gray-400 mr-3" />
                        <div>
                          <p className="text-sm text-gray-500">You've been invited by</p>
                          <p className="font-medium">{invitation.agencyName}</p>
                        </div>
                      </div>
                    )}
                    
                    {invitation.inviterName && (
                      <div className="flex items-center">
                        <User className="w-5 h-5 text-gray-400 mr-3" />
                        <div>
                          <p className="text-sm text-gray-500">Contact person</p>
                          <p className="font-medium">{invitation.inviterName}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center">
                      <Mail className="w-5 h-5 text-gray-400 mr-3" />
                      <div>
                        <p className="text-sm text-gray-500">Invitation sent to</p>
                        <p className="font-medium">{invitation.email}</p>
                      </div>
                    </div>
                    
                    {invitation.companyName && (
                      <div className="flex items-center">
                        <Building2 className="w-5 h-5 text-gray-400 mr-3" />
                        <div>
                          <p className="text-sm text-gray-500">Company</p>
                          <p className="font-medium">{invitation.companyName}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center">
                      <Clock className="w-5 h-5 text-gray-400 mr-3" />
                      <div>
                        <p className="text-sm text-gray-500">Invited on</p>
                        <p className="font-medium">{formatDate(invitation.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                  
                  {invitation.personalMessage && (
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-gray-500 mb-1">Personal message:</p>
                      <p className="text-gray-700 italic">"{invitation.personalMessage}"</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Benefits */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">What you'll get access to:</h3>
                  <div className="space-y-3">
                    {[
                      'Project collaboration tools',
                      'Real-time communication',
                      'File sharing and document management',
                      'Progress tracking and updates',
                      'Invoice and billing management'
                    ].map((benefit, index) => (
                      <div key={index} className="flex items-center">
                        <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                        <span className="text-gray-700">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Signup Form */}
            <div>
              <Card>
                <CardContent className="p-6">
                  {isLoaded && user ? (
                    // User is already signed in
                    <div className="text-center">
                      {isAccepting ? (
                        <>
                          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
                          <h3 className="text-xl font-semibold mb-2">Setting up your account...</h3>
                          <p className="text-gray-600">
                            Please wait while we complete your invitation acceptance.
                          </p>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                          <h3 className="text-xl font-semibold mb-2">Welcome back!</h3>
                          <p className="text-gray-600 mb-6">
                            Preparing your invitation...
                          </p>
                          <div className="flex justify-center">
                            <div className="animate-pulse flex space-x-1">
                              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    // User needs to sign up
                    <div>
                      <h3 className="text-xl font-semibold mb-4 text-center">Create Your Account</h3>
                      <SignUp 
                        appearance={{
                          elements: {
                            formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
                            card: 'shadow-none border-0',
                            headerTitle: 'hidden',
                            headerSubtitle: 'hidden',
                          }
                        }}
                        forceRedirectUrl={`/invite/client/${token}`}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}