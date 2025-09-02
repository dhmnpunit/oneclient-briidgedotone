"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Loader2 } from "lucide-react";
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';

interface OrganizationSectionProps {
  agencyId?: string;
  agencyName?: string;
  editable?: boolean;
}

export function OrganizationSection({ agencyId, agencyName, editable = false }: OrganizationSectionProps) {
  const [name, setName] = useState(agencyName || '');
  const [isSaving, setIsSaving] = useState(false);
  const updateAgency = useMutation(api.customAgencies.updateAgencyName);

  const handleSave = async () => {
    if (!agencyId || !name.trim() || name === agencyName) return;
    
    setIsSaving(true);
    try {
      await updateAgency({ agencyId, name: name.trim() });
    } catch (error) {
      console.error('Failed to save agency name:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!agencyName) return null;

  return (
    <Card className="bg-white border border-[#E0E0E0]">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold text-[#333333]">Organization</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="agencyName" className="text-sm text-[#565656]">
            Agency Name
          </Label>
          {editable ? (
            <Input
              id="agencyName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter agency name"
              className="border-[#E0E0E0] focus:border-[#333333]"
            />
          ) : (
            <p className="text-sm text-[#333333] py-2">{agencyName}</p>
          )}
        </div>
      </CardContent>
      {editable && (
        <CardFooter className="pt-4">
          <Button 
            onClick={handleSave}
            disabled={isSaving || !name.trim() || name === agencyName}
            className="ml-auto bg-[#333333] text-white hover:bg-[#565656]"
            size="sm"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}