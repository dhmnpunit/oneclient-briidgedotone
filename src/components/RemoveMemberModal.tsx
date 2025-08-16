'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import { X, AlertTriangle } from "lucide-react";
import { BillingPreview } from './BillingPreview';

interface RemoveMemberModalProps {
  isOpen: boolean;
  memberName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RemoveMemberModal({ isOpen, memberName, onConfirm, onCancel }: RemoveMemberModalProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-50" onClick={onCancel} />
      
      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
                <h3 className="text-lg font-semibold">Remove Team Member</h3>
              </div>
              <button onClick={onCancel} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <p className="text-gray-600 mb-4">
              Are you sure you want to remove <strong>{memberName}</strong> from your team? 
              This action cannot be undone.
            </p>
            
            {/* Billing Preview */}
            <BillingPreview type="remove" memberName={memberName} />
            
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={onConfirm}
              >
                Remove Member
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}