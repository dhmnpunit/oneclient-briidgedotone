"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, SignUp } from '@clerk/nextjs';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Building2, Mail, User, Clock, X, Users } from "lucide-react";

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          {/* Left side - Invitation Details */}
          <Card className="shadow-lg">
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <Users className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  You're Invited to Join
                </h1>
                <p className="text-xl font-semibold text-blue-600">
                  {invitation.agencyName}
                </p>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center space-x-3">
                  <User className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Invited by</p>
                    <p className="font-medium text-gray-900">{invitation.inviterName}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium text-gray-900">{invitation.email}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Building2 className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Agency</p>
                    <p className="font-medium text-gray-900">{invitation.agencyName}</p>
                  </div>
                </div>
              </div>

              {invitation.personalMessage && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
                  <p className="text-sm text-gray-500 mb-1">Personal message</p>
                  <p className="text-gray-900 italic">"{invitation.personalMessage}"</p>
                </div>
              )}

              <div className="text-center">
                <p className="text-sm text-gray-500 mb-4">
                  Join {invitation.agencyName} to collaborate on projects, communicate with team members and clients, and access project resources.
                </p>
                
                <div className="flex items-center justify-center space-x-2 text-xs text-gray-400">
                  <Clock className="h-4 w-4" />
                  <p>
                    Invitation expires {new Date(invitation.expiresAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right side - Signup Form */}
          <Card className="shadow-lg">
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-3" />
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  Create Your Account
                </h2>
                <p className="text-gray-600">
                  Sign up to join {invitation.agencyName} as a team member
                </p>
              </div>

              <div className="clerk-signup-container">
                <SignUp 
                  appearance={{
                    elements: {
                      formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
                      card: 'shadow-none border-0',
                      headerTitle: 'hidden',
                      headerSubtitle: 'hidden',
                      dividerLine: 'bg-gray-200',
                      dividerText: 'text-gray-500',
                      formFieldInput: 'border-gray-300 focus:border-blue-500 focus:ring-blue-500',
                      formFieldLabel: 'text-gray-700',
                      identityPreviewText: 'text-gray-600',
                      identityPreviewEditButtonIcon: 'text-gray-400'
                    }
                  }}
                  forceRedirectUrl={`/invite/team/${token}`}
                  signInUrl="/sign-in"
                />
              </div>

              <div className="mt-6 text-center">
                <p className="text-xs text-gray-500">
                  By signing up, you agree to our Terms of Service and Privacy Policy
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}