"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  User, 
  Bell, 
  CreditCard, 
  Shield, 
  Save,
  Mail,
  Building,
  Plus,
  Check,
  AlertCircle,
  Clock,
  Download,
  Loader2
} from "lucide-react";
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from '@/components/ui/badge';
import { useSettings } from '@/hooks/useSettings';
import { useUser, useSessionList, useClerk } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { POLAR_PLANS } from '@/lib/polar-config';
import { useUsageLimits } from '@/hooks/useUsageLimits';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";

interface SettingsTab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

// Define the payment method interface
interface PaymentMethod {
  id: string;
  type: 'visa' | 'mastercard' | 'amex';
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

// Define the transaction interface
interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: 'success' | 'pending' | 'failed';
}

// Sample payment methods
const paymentMethodsData: PaymentMethod[] = [
  {
    id: "1",
    type: 'visa',
    last4: '4242',
    expMonth: 12,
    expYear: 2025,
    isDefault: true,
  },
  {
    id: "2",
    type: 'mastercard',
    last4: '5555',
    expMonth: 3,
    expYear: 2024,
    isDefault: false,
  }
];

// Sample transaction history
const transactionHistoryData: Transaction[] = [
  {
    id: "1",
    date: "2023-10-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  },
  {
    id: "2",
    date: "2023-09-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  },
  {
    id: "3",
    date: "2023-08-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  },
  {
    id: "4",
    date: "2023-07-01",
    description: "Payment failed - Business Plan",
    amount: 49.99,
    status: "failed"
  },
  {
    id: "5",
    date: "2023-06-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  }
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const { user } = useUser();
  const { sessions, isLoaded: sessionsLoaded } = useSessionList();
  const { openUserProfile } = useClerk();
  const { 
    profile: userProfile, 
    notificationSettings,
    updateProfile,
    updateNotifications,
    // updateAvatar, // TODO: Implement avatar upload functionality
    isLoading 
  } = useSettings();
  
  // Get agency data
  const agency = useQuery(api.agencies.getCurrentUserAgency);
  const updateAgencyMutation = useMutation(api.agencies.updateAgencyName);
  
  // Get real subscription data
  const subscription = useQuery(
    api.subscriptions.getSubscriptionDetails,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Get usage limits
  const { usage } = useUsageLimits();
  
  // Local state for form editing
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    role: 'Agency Owner',
    avatarSrc: ''
  });
  
  const [agencyName, setAgencyName] = useState('');
  
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    projectUpdates: true,
    teamMessages: true,
    clientMessages: true,
    invoiceNotifications: true,
    taskUpdates: false,
    marketingEmails: false
  });
  
  const [isSaving, setIsSaving] = useState(false);
  
  // Initialize form data when user data loads
  useEffect(() => {
    if (userProfile && !isLoading && userProfile.name) {
      setProfile(prev => {
        const newProfile = {
          name: userProfile.name,
          email: userProfile.email,
          role: userProfile.businessRole === 'agency_owner' ? 'Agency Owner' : 'User',
          avatarSrc: userProfile.avatar
        };
        // Only update if values have actually changed
        if (prev.name !== newProfile.name || prev.email !== newProfile.email || 
            prev.role !== newProfile.role || prev.avatarSrc !== newProfile.avatarSrc) {
          return newProfile;
        }
        return prev;
      });
    }
  }, [userProfile?.name, userProfile?.email, userProfile?.businessRole, userProfile?.avatar, isLoading]);
  
  // Initialize agency name when agency data loads
  useEffect(() => {
    if (agency?.name) {
      setAgencyName(prev => {
        if (prev !== agency.name) {
          return agency.name || '';
        }
        return prev;
      });
    }
  }, [agency?.name]);
  
  useEffect(() => {
    if (notificationSettings && !isLoading) {
      setNotifications(prev => {
        const newNotifications = {
          emailNotifications: notificationSettings.emailNotifications,
          projectUpdates: notificationSettings.projectUpdates,
          teamMessages: notificationSettings.teamMessages,
          clientMessages: notificationSettings.clientMessages,
          invoiceNotifications: notificationSettings.invoiceNotifications,
          taskUpdates: notificationSettings.taskUpdates,
          marketingEmails: notificationSettings.marketingEmails
        };
        // Only update if values have changed
        const hasChanged = Object.keys(newNotifications).some(key => 
          prev[key as keyof typeof prev] !== newNotifications[key as keyof typeof newNotifications]
        );
        return hasChanged ? newNotifications : prev;
      });
    }
  }, [
    notificationSettings?.emailNotifications,
    notificationSettings?.projectUpdates,
    notificationSettings?.teamMessages,
    notificationSettings?.clientMessages,
    notificationSettings?.invoiceNotifications,
    notificationSettings?.taskUpdates,
    notificationSettings?.marketingEmails,
    isLoading
  ]);
  
  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    passwordLastChanged: 'N/A'
  });
  
  // Update security settings when user data loads
  useEffect(() => {
    if (user) {
      setSecuritySettings(prev => {
        const newSettings = {
          twoFactorAuth: user.twoFactorEnabled || false,
          passwordLastChanged: user.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : 'N/A'
        };
        // Only update if values have changed
        if (prev.twoFactorAuth !== newSettings.twoFactorAuth || 
            prev.passwordLastChanged !== newSettings.passwordLastChanged) {
          return newSettings;
        }
        return prev;
      });
    }
  }, [user?.twoFactorEnabled, user?.updatedAt]);

  // Billing state
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(paymentMethodsData);
  const [transactions] = useState<Transaction[]>(transactionHistoryData);
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  const [newCard, setNewCard] = useState({
    cardNumber: '',
    cardholderName: '',
    expiryDate: '',
    cvc: ''
  });

  const tabs: SettingsTab[] = [
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
    // { id: 'notifications', label: 'Notifications', icon: <Bell className="h-5 w-5" /> },
    // { id: 'security', label: 'Security', icon: <Shield className="h-5 w-5" /> },
    { id: 'billing', label: 'Billing', icon: <CreditCard className="h-5 w-5" /> }
  ];

  // Initialize from URL query parameter if available
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    
    // Check if the tab parameter exists and is valid
    if (tabParam && ['profile', 'notifications', 'security', 'billing'].includes(tabParam)) {
      setActiveTab(tabParam);
      
      // Update the URL without the query parameter (clean URL)
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      window.history.replaceState({}, '', url);
    }
  }, []);

  // Format date for billing
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Get card brand icon
  const getCardBrandIcon = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'visa':
        return '💳';
      case 'mastercard':
        return '💳';
      case 'amex':
        return '💳';
      default:
        return '💳';
    }
  };

  // Format card expiry
  const formatCardExpiry = (month: number, year: number) => {
    return `${month.toString().padStart(2, '0')}/${year.toString().substring(2)}`;
  };

  // Get status badge
  const getStatusBadge = (status: Transaction['status']) => {
    switch (status) {
      case 'success':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
            <Check className="mr-1 h-3 w-3" /> Success
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
            <Clock className="mr-1 h-3 w-3" /> Pending
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-200">
            <AlertCircle className="mr-1 h-3 w-3" /> Failed
          </Badge>
        );
      default:
        return null;
    }
  };

  // Set default payment method
  const setDefaultPaymentMethod = (id: string) => {
    setPaymentMethods(paymentMethods.map(method => ({
      ...method,
      isDefault: method.id === id
    })));
  };

  // Handle remove payment method
  const removePaymentMethod = (id: string) => {
    setPaymentMethods(paymentMethods.filter(method => method.id !== id));
  };

  // Handle customer portal redirect
  const handleCustomerPortal = async () => {
    try {
      const response = await fetch('/api/customer-portal');
      const data = await response.json();
      
      if (data.url) {
        window.open(data.url, '_blank');
      } else {
        alert('Unable to open customer portal. Please try again.');
      }
    } catch (error) {
      console.error('Failed to open customer portal:', error);
      alert('Unable to open customer portal. Please try again.');
    }
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile({ ...profile, [name]: value });
  };

  const handleNotificationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setNotifications({ ...notifications, [name]: checked });
  };

  // const handleSecurityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const { name, checked } = e.target;
  //   setSecuritySettings({ ...securitySettings, [name]: checked });
  // };
  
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
      if (agencyName && agencyName !== agency?.name) {
        await updateAgencyMutation({ name: agencyName });
      }
      // Success feedback could be added here
    } catch (error) {
      console.error('Failed to save agency name:', error);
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
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>Profile Information</CardTitle>
                      <CardDescription>
                        View your account details and update your agency information
                      </CardDescription>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => openUserProfile()}
                    >
                      Manage Account
                    </Button>
                  </div>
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
                        {agencyName && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Building className="h-3 w-3" /> {agencyName}
                          </Badge>
                        )}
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
                        disabled
                        className="bg-muted"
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
                        disabled
                        className="bg-muted"
                      />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                      <Label htmlFor="agencyName">Agency Name</Label>
                      <Input 
                        id="agencyName" 
                        name="agencyName"
                        value={agencyName} 
                        onChange={(e) => setAgencyName(e.target.value)}
                        placeholder="Enter your agency name"
                      />
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="ml-auto flex items-center gap-1.5"
                    onClick={handleSaveProfile}
                    disabled={isSaving || agencyName === agency?.name || !agencyName.trim()}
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
                    <Badge variant={securitySettings.twoFactorAuth ? "default" : "secondary"} 
                           className={securitySettings.twoFactorAuth ? "bg-green-100 text-green-800" : ""}>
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
                              Current Session
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {session.status === 'active' 
                                ? 'Active now' 
                                : `Last active: ${new Date(session.lastActiveAt).toLocaleString()}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {session.status === 'active' ? (
                              <Badge variant="default" className="bg-green-100 text-green-800">Current</Badge>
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

          {activeTab === 'billing' && (
            <>
              {/* Current Subscription */}
              {subscription ? (
                <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                  <CardHeader>
                    <CardTitle>
                      {subscription.planType === 'team_small' ? POLAR_PLANS.team_small.name :
                       subscription.planType === 'team_large' ? POLAR_PLANS.team_large.name :
                       POLAR_PLANS.freelancer.name}
                    </CardTitle>
                    <CardDescription className="text-blue-100">
                      {subscription.daysUntilRenewal 
                        ? `Your subscription will renew in ${subscription.daysUntilRenewal} days`
                        : 'Subscription active'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="text-3xl font-bold">
                        ${subscription.planType === 'team_small' ? POLAR_PLANS.team_small.monthlyPrice :
                          subscription.planType === 'team_large' ? POLAR_PLANS.team_large.monthlyPrice :
                          POLAR_PLANS.freelancer.monthlyPrice}
                        <span className="text-base font-normal">/month</span>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className="text-blue-600"
                          onClick={handleCustomerPortal}
                        >
                          Change Plan
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="bg-transparent border-white text-white hover:bg-white hover:text-blue-600"
                          onClick={handleCustomerPortal}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-gradient-to-r from-gray-400 to-gray-500 text-white">
                  <CardHeader>
                    <CardTitle>No Active Subscription</CardTitle>
                    <CardDescription className="text-gray-100">
                      You don't have an active subscription
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="text-xl">Choose a plan to get started</div>
                      <a href="/subscribe">
                        <Button variant="secondary" size="sm" className="text-gray-600">
                          View Plans
                        </Button>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Usage Limits Card */}
              {subscription && usage && (
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Plan Usage</CardTitle>
                    <CardDescription>
                      Current usage for your {usage.planType === 'team_small' ? 'Team Small' : 
                                              usage.planType === 'team_large' ? 'Team Large' : 
                                              'Freelancer'} plan
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Team Members</span>
                          <span className="text-sm text-muted-foreground">
                            {usage.teamMemberCount} of {usage.teamMemberLimit}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${usage.canAddTeamMembers ? 'bg-green-500' : 'bg-red-500'}`}
                            style={{ width: `${Math.min((usage.teamMemberCount / usage.teamMemberLimit) * 100, 100)}%` }}
                          ></div>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {usage.canAddTeamMembers 
                            ? `${usage.teamMemberLimit - usage.teamMemberCount} slots available`
                            : 'Limit reached'}
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Clients</span>
                          <span className="text-sm text-muted-foreground">
                            {usage.clientCount} of {usage.clientLimit}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${usage.canAddClients ? 'bg-green-500' : 'bg-red-500'}`}
                            style={{ width: `${Math.min((usage.clientCount / usage.clientLimit) * 100, 100)}%` }}
                          ></div>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {usage.canAddClients 
                            ? `${usage.clientLimit - usage.clientCount} slots available`
                            : 'Limit reached'}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Payment Methods and Transaction History */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Payment Methods</h2>
                    <Button 
                      onClick={() => setShowAddPaymentMethod(!showAddPaymentMethod)}
                      variant="outline" 
                      size="sm"
                      className="flex items-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Add Method
                    </Button>
                  </div>
                  
                  {/* Add Payment Method Form */}
                  {showAddPaymentMethod && (
                    <Card className="mb-4">
                      <CardHeader>
                        <CardTitle>Add Payment Method</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="cardNumber">Card Number</Label>
                            <Input 
                              id="cardNumber" 
                              placeholder="1234 5678 9012 3456" 
                              value={newCard.cardNumber}
                              onChange={e => setNewCard({...newCard, cardNumber: e.target.value})}
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="cardholderName">Cardholder Name</Label>
                            <Input 
                              id="cardholderName" 
                              placeholder="John Smith" 
                              value={newCard.cardholderName}
                              onChange={e => setNewCard({...newCard, cardholderName: e.target.value})}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                              <Label htmlFor="expiryDate">Expiry Date</Label>
                              <Input 
                                id="expiryDate" 
                                placeholder="MM/YY" 
                                value={newCard.expiryDate}
                                onChange={e => setNewCard({...newCard, expiryDate: e.target.value})}
                              />
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="cvc">CVC</Label>
                              <Input 
                                id="cvc" 
                                placeholder="123" 
                                value={newCard.cvc}
                                onChange={e => setNewCard({...newCard, cvc: e.target.value})}
                              />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="flex justify-between">
                        <Button variant="ghost" onClick={() => setShowAddPaymentMethod(false)}>Cancel</Button>
                        <Button>Add Card</Button>
                      </CardFooter>
                    </Card>
                  )}
                  
                  {/* Existing Payment Methods */}
                  {paymentMethods.map((method) => (
                    <Card key={method.id} className="mb-4">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="text-2xl">{getCardBrandIcon(method.type)}</div>
                            <div>
                              <div className="font-medium">
                                {method.type.charAt(0).toUpperCase() + method.type.slice(1)} ending in {method.last4}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Expires {formatCardExpiry(method.expMonth, method.expYear)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {method.isDefault ? (
                              <Badge>Default</Badge>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDefaultPaymentMethod(method.id)}
                              >
                                Set Default
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removePaymentMethod(method.id)}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Transaction History */}
                <div>
                  <h2 className="text-xl font-semibold mb-4">Billing History</h2>
                  <Card>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {transactions.map((transaction) => (
                            <TableRow key={transaction.id}>
                              <TableCell>{formatDate(transaction.date)}</TableCell>
                              <TableCell>{transaction.description}</TableCell>
                              <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(transaction.amount)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                    <CardFooter className="border-t px-6 py-3">
                      <Button variant="outline" className="ml-auto flex items-center gap-1.5">
                        <Download className="h-4 w-4" /> Download Invoices
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
} 