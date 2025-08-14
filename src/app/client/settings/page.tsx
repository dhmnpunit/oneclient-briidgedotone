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
  MapPin,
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

export default function ClientSettingsPage() {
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
    role: 'Client',
    company: '',
    location: '',
    bio: '',
    jobTitle: '',
    avatarSrc: ''
  });
  
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    projectUpdates: true,
    invoiceNotifications: true,
    messageNotifications: true,
    taskUpdates: false,
    marketingEmails: false
  });
  
  const [isSaving, setIsSaving] = useState(false);
  
  // Initialize profile from user data
  useEffect(() => {
    if (user) {
      setProfile({
        name: user.fullName || '',
        email: user.primaryEmailAddress?.emailAddress || '',
        phone: userProfile?.phone || '',
        role: 'Client',
        company: userProfile?.company || '',
        location: userProfile?.location || '',
        bio: userProfile?.bio || '',
        jobTitle: userProfile?.jobTitle || '',
        avatarSrc: user.imageUrl || ''
      });
    }
  }, [user, userProfile]);
  
  // Initialize notification settings
  useEffect(() => {
    if (notificationSettings) {
      setNotifications({
        emailNotifications: notificationSettings.emailNotifications ?? true,
        projectUpdates: notificationSettings.projectUpdates ?? true,
        invoiceNotifications: notificationSettings.invoiceNotifications ?? true,
        messageNotifications: notificationSettings.clientMessages ?? true,
        taskUpdates: notificationSettings.taskUpdates ?? false,
        marketingEmails: notificationSettings.marketingEmails ?? false
      });
    }
  }, [notificationSettings]);
  
  const tabs: SettingsTab[] = [
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
    // { id: 'notifications', label: 'Notifications', icon: <Bell className="h-5 w-5" /> },
    // { id: 'security', label: 'Security', icon: <Shield className="h-5 w-5" /> }
  ];
  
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
        clientMessages: notifications.messageNotifications,
        invoiceNotifications: notifications.invoiceNotifications,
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
      <div>
        {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle>Profile Settings</CardTitle>
                <CardDescription>
                  Update your personal information and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar Section */}
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <img 
                      src={profile.avatarSrc || `https://ui-avatars.com/api/?name=${profile.name}&background=0D9488&color=fff`} 
                      alt={profile.name}
                      className="h-full w-full object-cover"
                    />
                  </Avatar>
                  <div>
                    <h3 className="font-medium">{profile.name}</h3>
                    <p className="text-sm text-muted-foreground">{profile.email}</p>
                    <Badge variant="secondary" className="mt-1">Client</Badge>
                  </div>
                </div>

                {/* Profile Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={profile.name}
                      onChange={handleProfileChange}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={profile.email}
                        onChange={handleProfileChange}
                        disabled
                        className="bg-muted"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={profile.phone}
                      onChange={handleProfileChange}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company">Company</Label>
                    <Input
                      id="company"
                      name="company"
                      value={profile.company}
                      onChange={handleProfileChange}
                      placeholder="Your Company Name"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="jobTitle">Job Title</Label>
                    <Input
                      id="jobTitle"
                      name="jobTitle"
                      value={profile.jobTitle}
                      onChange={handleProfileChange}
                      placeholder="e.g., CEO, Product Manager"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="location"
                        name="location"
                        value={profile.location}
                        onChange={handleProfileChange}
                        placeholder="City, Country"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bio">Bio</Label>
                  <textarea
                    id="bio"
                    name="bio"
                    value={profile.bio}
                    onChange={handleProfileChange}
                    rows={4}
                    className="w-full px-3 py-2 border rounded-md text-sm"
                    placeholder="Tell us about yourself and your business..."
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="ml-auto"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </CardFooter>
            </Card>
        )}

        {activeTab === 'notifications' && (
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Choose what notifications you want to receive
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Email Notifications</p>
                      <p className="text-sm text-muted-foreground">
                        Receive notifications via email
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      name="emailNotifications"
                      checked={notifications.emailNotifications}
                      onChange={handleNotificationChange}
                      className="h-4 w-4"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Project Updates</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified about project progress and milestones
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      name="projectUpdates"
                      checked={notifications.projectUpdates}
                      onChange={handleNotificationChange}
                      className="h-4 w-4"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Messages</p>
                      <p className="text-sm text-muted-foreground">
                        Receive notifications for new messages from your team
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      name="messageNotifications"
                      checked={notifications.messageNotifications}
                      onChange={handleNotificationChange}
                      className="h-4 w-4"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Invoice Notifications</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified about new invoices and payment reminders
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      name="invoiceNotifications"
                      checked={notifications.invoiceNotifications}
                      onChange={handleNotificationChange}
                      className="h-4 w-4"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Task Updates</p>
                      <p className="text-sm text-muted-foreground">
                        Receive updates when tasks are assigned or completed
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      name="taskUpdates"
                      checked={notifications.taskUpdates}
                      onChange={handleNotificationChange}
                      className="h-4 w-4"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Marketing Emails</p>
                      <p className="text-sm text-muted-foreground">
                        Receive updates about new features and tips
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      name="marketingEmails"
                      checked={notifications.marketingEmails}
                      onChange={handleNotificationChange}
                      className="h-4 w-4"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={handleSaveNotifications}
                  disabled={isSaving}
                  className="ml-auto"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Preferences
                </Button>
              </CardFooter>
            </Card>
        )}

        {activeTab === 'security' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your account security and access
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Password</p>
                        <p className="text-sm text-muted-foreground">
                          Last changed 3 months ago
                        </p>
                      </div>
                      <Button 
                        variant="outline"
                        onClick={handlePasswordChange}
                      >
                        Change Password
                      </Button>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Two-Factor Authentication</p>
                        <p className="text-sm text-muted-foreground">
                          Add an extra layer of security to your account
                        </p>
                      </div>
                      <Button 
                        variant="outline"
                        onClick={handle2FASetup}
                      >
                        {user?.twoFactorEnabled ? 'Manage 2FA' : 'Enable 2FA'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Active Sessions</CardTitle>
                  <CardDescription>
                    Manage devices where you're currently signed in
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {sessionsLoaded && sessions?.map((session) => (
                    <div key={session.id} className="flex items-center justify-between py-2">
                      <div>
                        <p className="font-medium">
                          {session.latestActivity?.browserName || 'Unknown Browser'} on {session.latestActivity?.deviceType || 'Unknown Device'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {session.latestActivity?.ipAddress || 'Unknown IP'} · 
                          {session.status === 'active' ? ' Current session' : ` Last active ${new Date(session.lastActiveAt).toLocaleDateString()}`}
                        </p>
                      </div>
                      {session.status === 'active' && sessions.length > 1 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRevokeSession(session.id)}
                        >
                          Sign Out
                        </Button>
                      )}
                    </div>
                  ))}
                  
                  {sessions && sessions.length > 1 && (
                    <div className="pt-4 border-t">
                      <Button
                        variant="outline"
                        onClick={handleSignOutAllDevices}
                        className="w-full"
                      >
                        Sign Out All Other Devices
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
        )}
      </div>
    </div>
  );
}