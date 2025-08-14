"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  User, 
  Bell, 
  Shield, 
  Save,
  Mail,
  Building,
  MapPin,
  Check,
  AlertCircle,
  Clock,
  Loader2
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from '@/components/ui/badge';
import { useSettings } from '@/hooks/useSettings';
import { useUser, useSessionList } from '@clerk/nextjs';

interface SettingsTab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export default function AgencyMemberSettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const { user } = useUser();
  const { sessions, isLoaded: sessionsLoaded } = useSessionList();
  const { 
    profile: userProfile, 
    notificationSettings,
    updateProfile,
    updateNotifications,
    isLoading 
  } = useSettings();
  
  // Local state for form editing
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Agency Member',
    company: '',
    location: '',
    bio: '',
    jobTitle: '',
    avatarSrc: ''
  });
  
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    projectUpdates: true,
    teamMessages: true,
    clientMessages: true,
    taskAssignments: true,
    taskUpdates: true,
    marketingEmails: false
  });
  
  const [isSaving, setIsSaving] = useState(false);
  
  // Initialize form data when user data loads
  useEffect(() => {
    if (userProfile && !isLoading) {
      setProfile({
        name: userProfile.name,
        email: userProfile.email,
        phone: userProfile.phone,
        role: userProfile.businessRole === 'agency_member' ? 'Agency Member' : 'User',
        company: userProfile.company,
        location: userProfile.location,
        bio: userProfile.bio,
        jobTitle: userProfile.jobTitle || '',
        avatarSrc: userProfile.avatar
      });
    }
  }, [userProfile, isLoading]);
  
  useEffect(() => {
    if (notificationSettings && !isLoading) {
      setNotifications({
        emailNotifications: notificationSettings.emailNotifications,
        projectUpdates: notificationSettings.projectUpdates,
        teamMessages: notificationSettings.teamMessages,
        clientMessages: notificationSettings.clientMessages,
        taskAssignments: notificationSettings.taskAssignments || true,
        taskUpdates: notificationSettings.taskUpdates,
        marketingEmails: notificationSettings.marketingEmails
      });
    }
  }, [notificationSettings, isLoading]);
  
  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    passwordLastChanged: 'N/A'
  });
  
  // Update security settings when user data loads
  useEffect(() => {
    if (user) {
      setSecuritySettings({
        twoFactorAuth: user.twoFactorEnabled || false,
        passwordLastChanged: user.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : 'N/A'
      });
    }
  }, [user]);

  const tabs: SettingsTab[] = [
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
    // { id: 'notifications', label: 'Notifications', icon: <Bell className="h-5 w-5" /> },
    // { id: 'security', label: 'Security', icon: <Shield className="h-5 w-5" /> }
  ];

  // Initialize from URL query parameter if available
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    
    // Check if the tab parameter exists and is valid
    if (tabParam && ['profile', 'notifications', 'security'].includes(tabParam)) {
      setActiveTab(tabParam);
      
      // Update the URL without the query parameter (clean URL)
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      window.history.replaceState({}, '', url);
    }
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile({ ...profile, [name]: value });
  };

  const handleNotificationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setNotifications({ ...notifications, [name]: checked });
  };
  
  // Security handlers
  const handlePasswordChange = () => {
    // Redirect to Clerk's user profile for password change
    window.location.href = '/user-profile';
  };
  
  const handle2FASetup = () => {
    // Redirect to Clerk's user profile for 2FA setup
    window.location.href = '/user-profile';
  };
  
  const handleRevokeSession = async (sessionId: string) => {
    try {
      const session = sessions?.find(s => s.id === sessionId);
      if (session) {
        await session.revoke();
        // Refresh the sessions list happens automatically
      }
    } catch (error) {
      console.error('Failed to revoke session:', error);
    }
  };
  
  const handleSignOutAllDevices = async () => {
    try {
      const currentSessionId = sessions?.find(s => s.status === 'active')?.id;
      
      for (const session of sessions || []) {
        if (session.id !== currentSessionId && session.status === 'active') {
          await session.revoke();
        }
      }
    } catch (error) {
      console.error('Failed to sign out all devices:', error);
    }
  };
  
  // Save profile to database
  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await updateProfile({
        company: profile.company,
        jobTitle: profile.jobTitle,
        bio: profile.bio,
        location: profile.location,
        phone: profile.phone,
      });
      // Success feedback could be added here
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setIsSaving(false);
    }
  };
  
  // Save notification settings
  const handleSaveNotifications = async () => {
    setIsSaving(true);
    try {
      await updateNotifications({
        emailNotifications: notifications.emailNotifications,
        projectUpdates: notifications.projectUpdates,
        teamMessages: notifications.teamMessages,
        clientMessages: notifications.clientMessages,
        taskAssignments: notifications.taskAssignments,
        taskUpdates: notifications.taskUpdates,
        marketingEmails: notifications.marketingEmails,
      });
    } catch (error) {
      console.error('Failed to save notifications:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Show loading state while data loads
  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      {/* Hidden Sidebar - only one tab remaining */}
      <div className="hidden grid-cols-1 md:grid-cols-[250px_1fr] gap-6">
        {/* Sidebar */}
        <Card>
          <CardContent className="p-4">
            <div className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm",
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content - Full Width */}
      <div className="space-y-6">
        {activeTab === 'profile' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>
                    Update your personal information and public profile
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex flex-col sm:flex-row gap-6 items-start">
                    <div className="relative">
                      <Avatar className="h-24 w-24">
                        {profile.avatarSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profile.avatarSrc} alt={profile.name} />
                        ) : (
                          <div className="h-full w-full bg-gray-200 flex items-center justify-center">
                            <User className="h-8 w-8 text-gray-400" />
                          </div>
                        )}
                      </Avatar>
                      <button className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 shadow-sm">
                        <User className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex-1 space-y-2">
                      <div>
                        <h3 className="text-lg font-semibold">{profile.name}</h3>
                        <p className="text-muted-foreground">{profile.role}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {profile.email}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Building className="h-3 w-3" /> {profile.company}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {profile.location}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input 
                        id="name" 
                        name="name"
                        value={profile.name} 
                        onChange={handleProfileChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                        id="email" 
                        name="email"
                        type="email" 
                        value={profile.email} 
                        onChange={handleProfileChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input 
                        id="phone" 
                        name="phone"
                        value={profile.phone} 
                        onChange={handleProfileChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="jobTitle">Job Title</Label>
                      <Input 
                        id="jobTitle" 
                        name="jobTitle"
                        value={profile.jobTitle} 
                        onChange={handleProfileChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="company">Company</Label>
                      <Input 
                        id="company" 
                        name="company"
                        value={profile.company} 
                        onChange={handleProfileChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="location">Location</Label>
                      <Input 
                        id="location" 
                        name="location"
                        value={profile.location} 
                        onChange={handleProfileChange}
                      />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                      <Label htmlFor="bio">Bio</Label>
                      <textarea
                        id="bio"
                        name="bio"
                        rows={4}
                        className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                        value={profile.bio}
                        onChange={handleProfileChange}
                      />
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="ml-auto flex items-center gap-1.5"
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </>
        )}

        {activeTab === 'notifications' && (
            <Card>
              <CardHeader>
                <CardTitle>Notification Settings</CardTitle>
                <CardDescription>
                  Manage how you receive notifications and updates
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Email Notifications</h3>
                      <p className="text-sm text-muted-foreground">
                        Receive email notifications for important updates
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="emailNotifications" 
                        name="emailNotifications"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.emailNotifications}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-4" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Project Updates</h3>
                      <p className="text-sm text-muted-foreground">
                        Get notified about updates to your assigned projects
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="projectUpdates" 
                        name="projectUpdates"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.projectUpdates}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-4" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Task Assignments</h3>
                      <p className="text-sm text-muted-foreground">
                        Get notified when you&apos;re assigned new tasks
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="taskAssignments" 
                        name="taskAssignments"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.taskAssignments}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-4" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Task Updates</h3>
                      <p className="text-sm text-muted-foreground">
                        Get notified when your tasks are updated or commented on
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="taskUpdates" 
                        name="taskUpdates"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.taskUpdates}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-4" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Team Messages</h3>
                      <p className="text-sm text-muted-foreground">
                        Get notified when team members send you messages
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="teamMessages" 
                        name="teamMessages"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.teamMessages}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-4" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Client Messages</h3>
                      <p className="text-sm text-muted-foreground">
                        Get notified when clients send you messages
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="clientMessages" 
                        name="clientMessages"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.clientMessages}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-4" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Marketing Emails</h3>
                      <p className="text-sm text-muted-foreground">
                        Receive promotional emails and newsletters
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="marketingEmails" 
                        name="marketingEmails"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={notifications.marketingEmails}
                        onChange={handleNotificationChange}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="ml-auto flex items-center gap-1.5"
                  onClick={handleSaveNotifications}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </CardFooter>
            </Card>
        )}

        {activeTab === 'security' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Password</CardTitle>
                  <CardDescription>
                    Update your password to keep your account secure
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    For security reasons, password changes are handled through Clerk&apos;s secure interface.
                  </p>
                  <div className="text-xs text-muted-foreground">
                    Last updated: {securitySettings.passwordLastChanged}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="ml-auto" onClick={handlePasswordChange}>
                    Change Password
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Two-Factor Authentication</CardTitle>
                  <CardDescription>
                    Add an extra layer of security to your account
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">Two-Factor Authentication Status</h3>
                      <p className="text-sm text-muted-foreground">
                        {securitySettings.twoFactorAuth 
                          ? 'Your account is protected with 2FA' 
                          : 'Add an extra layer of security to your account'}
                      </p>
                    </div>
                    <Badge variant={securitySettings.twoFactorAuth ? "default" : "secondary"}>
                      {securitySettings.twoFactorAuth ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="ml-auto" 
                    variant={securitySettings.twoFactorAuth ? "destructive" : "outline"}
                    onClick={handle2FASetup}
                  >
                    {securitySettings.twoFactorAuth ? 'Manage 2FA' : 'Enable 2FA'}
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Sessions</CardTitle>
                  <CardDescription>
                    Manage your active sessions and sign out from other devices
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!sessionsLoaded ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : sessions && sessions.length > 0 ? (
                    sessions.map((session) => (
                      <div key={session.id} className="rounded-md border p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium">
                              {session.latestActivity?.deviceType || 'Unknown Device'}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {session.latestActivity?.city || 'Unknown'}, {session.latestActivity?.country || 'Location'}
                              {' • '}
                              {session.status === 'active' 
                                ? 'Active now' 
                                : `Last active: ${new Date(session.lastActiveAt).toLocaleString()}`}
                            </p>
                            {session.latestActivity?.ipAddress && (
                              <p className="text-xs text-muted-foreground">
                                IP: {session.latestActivity.ipAddress}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {session.status === 'active' ? (
                              <Badge variant="default">Current</Badge>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRevokeSession(session.id)}
                              >
                                Revoke
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No active sessions found
                    </p>
                  )}
                </CardContent>
                <CardFooter>
                  <Button 
                    className="ml-auto" 
                    variant="destructive"
                    onClick={handleSignOutAllDevices}
                    disabled={!sessions || sessions.length <= 1}
                  >
                    Sign Out All Other Devices
                  </Button>
                </CardFooter>
              </Card>
            </div>
        )}
      </div>
    </div>
  );
}