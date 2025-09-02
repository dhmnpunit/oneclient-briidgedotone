"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, Loader2 } from "lucide-react";
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';

export interface NotificationSettings {
  emailNotifications: boolean;
  projectUpdates: boolean;
  taskAssignments?: boolean;
  clientMessages?: boolean;
  invoiceNotifications?: boolean;
  teamMessages?: boolean;
  marketingEmails: boolean;
}

interface NotificationsSectionProps {
  userRole: 'agency-owner' | 'agency-member' | 'freelancer' | 'client';
  initialSettings?: NotificationSettings;
}

export function NotificationsSection({ userRole, initialSettings }: NotificationsSectionProps) {
  const [isSaving, setIsSaving] = useState(false);
  const updateNotifications = useMutation(api.userSettings.updateNotificationSettings);
  
  const [settings, setSettings] = useState<NotificationSettings>({
    emailNotifications: initialSettings?.emailNotifications ?? true,
    projectUpdates: initialSettings?.projectUpdates ?? true,
    taskAssignments: initialSettings?.taskAssignments ?? true,
    clientMessages: initialSettings?.clientMessages ?? true,
    invoiceNotifications: initialSettings?.invoiceNotifications ?? true,
    teamMessages: initialSettings?.teamMessages ?? true,
    marketingEmails: initialSettings?.marketingEmails ?? false,
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateNotifications(settings);
    } catch (error) {
      console.error('Failed to save notifications:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = (key: keyof NotificationSettings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Card className="bg-white border border-[#E0E0E0]">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold text-[#333333]">Notifications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <label className="flex items-center justify-between cursor-pointer py-2">
          <span className="text-sm text-[#333333]">Email notifications</span>
          <input
            type="checkbox"
            checked={settings.emailNotifications}
            onChange={() => handleToggle('emailNotifications')}
            className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer py-2">
          <span className="text-sm text-[#333333]">Project updates</span>
          <input
            type="checkbox"
            checked={settings.projectUpdates}
            onChange={() => handleToggle('projectUpdates')}
            className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
          />
        </label>

        {(userRole === 'agency-owner' || userRole === 'agency-member') && (
          <>
            <label className="flex items-center justify-between cursor-pointer py-2">
              <span className="text-sm text-[#333333]">Task assignments</span>
              <input
                type="checkbox"
                checked={settings.taskAssignments}
                onChange={() => handleToggle('taskAssignments')}
                className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer py-2">
              <span className="text-sm text-[#333333]">Team messages</span>
              <input
                type="checkbox"
                checked={settings.teamMessages}
                onChange={() => handleToggle('teamMessages')}
                className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
              />
            </label>
          </>
        )}

        {(userRole === 'freelancer' || userRole === 'agency-owner') && (
          <>
            <label className="flex items-center justify-between cursor-pointer py-2">
              <span className="text-sm text-[#333333]">Client messages</span>
              <input
                type="checkbox"
                checked={settings.clientMessages}
                onChange={() => handleToggle('clientMessages')}
                className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer py-2">
              <span className="text-sm text-[#333333]">Invoice notifications</span>
              <input
                type="checkbox"
                checked={settings.invoiceNotifications}
                onChange={() => handleToggle('invoiceNotifications')}
                className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
              />
            </label>
          </>
        )}

        <label className="flex items-center justify-between cursor-pointer py-2">
          <span className="text-sm text-[#333333]">Marketing emails</span>
          <input
            type="checkbox"
            checked={settings.marketingEmails}
            onChange={() => handleToggle('marketingEmails')}
            className="h-4 w-4 rounded border-[#E0E0E0] text-blue-600 focus:ring-blue-500"
          />
        </label>
      </CardContent>
      <CardFooter className="pt-4">
        <Button 
          onClick={handleSave}
          disabled={isSaving}
          className="ml-auto bg-[#333333] text-white hover:bg-[#565656]"
          size="sm"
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
  );
}