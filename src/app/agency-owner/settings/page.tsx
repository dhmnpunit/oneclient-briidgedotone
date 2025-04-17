"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  User, 
  Lock, 
  Bell, 
  CreditCard, 
  Globe, 
  Shield, 
  Save,
  Mail,
  Phone,
  Calendar,
  Building,
  MapPin
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from '@/components/ui/badge';

interface SettingsTab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState({
    name: 'Alex Johnson',
    email: 'alex@company.com',
    phone: '+90 555 123 4567',
    role: 'Agency Owner',
    company: 'Design Agency LLC',
    location: 'Istanbul, Turkey',
    bio: 'Creative director with 10+ years of experience in design and team management.',
    avatarSrc: '/avatars/placeholder.svg'
  });
  
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    projectUpdates: true,
    teamMessages: true,
    clientMessages: true,
    marketingEmails: false
  });
  
  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    passwordLastChanged: '2023-08-15'
  });

  const tabs: SettingsTab[] = [
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-5 w-5" /> },
    { id: 'security', label: 'Security', icon: <Shield className="h-5 w-5" /> }
  ];

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile({ ...profile, [name]: value });
  };

  const handleNotificationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setNotifications({ ...notifications, [name]: checked });
  };

  const handleSecurityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setSecuritySettings({ ...securitySettings, [name]: checked });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] gap-6">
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

        {/* Content */}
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
                        <img src={profile.avatarSrc} alt={profile.name} />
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
                      <Label htmlFor="role">Job Title</Label>
                      <Input 
                        id="role" 
                        name="role"
                        value={profile.role} 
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
                  <Button className="ml-auto flex items-center gap-1.5">
                    <Save className="h-4 w-4" /> Save Changes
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
                        Receive notifications for project status changes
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
                <Button className="ml-auto flex items-center gap-1.5">
                  <Save className="h-4 w-4" /> Save Changes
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
                  <div className="grid gap-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input id="currentPassword" type="password" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" type="password" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input id="confirmPassword" type="password" />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Password last changed: {securitySettings.passwordLastChanged}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="ml-auto">Update Password</Button>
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
                      <h3 className="font-medium">Enable Two-Factor Authentication</h3>
                      <p className="text-sm text-muted-foreground">
                        Require a security code in addition to your password when signing in
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="twoFactorAuth" 
                        name="twoFactorAuth"
                        className="h-4 w-4 rounded border-gray-300 focus:ring-primary" 
                        checked={securitySettings.twoFactorAuth}
                        onChange={handleSecurityChange}
                      />
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="ml-auto" variant="outline">
                    Setup Two-Factor Authentication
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
                  <div className="rounded-md border p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">Current Session</h3>
                        <p className="text-sm text-muted-foreground">
                          MacBook Pro • Istanbul, Turkey • Active now
                        </p>
                      </div>
                      <Badge>Current</Badge>
                    </div>
                  </div>
                  <div className="rounded-md border p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">iPhone 13</h3>
                        <p className="text-sm text-muted-foreground">
                          Istanbul, Turkey • Last active: 2 hours ago
                        </p>
                      </div>
                      <Button variant="outline" size="sm">Sign out</Button>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="ml-auto" variant="destructive">
                    Sign Out of All Devices
                  </Button>
                </CardFooter>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 