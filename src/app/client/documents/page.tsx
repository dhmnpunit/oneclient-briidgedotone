"use client";

import { useState } from "react";
import {
  Loader2,
  FileText,
  Share,
  Folder as FolderOutline
} from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import ClientDocumentsV2 from "@/components/documents-v2/ClientDocumentsV2";

export default function ClientDocumentsPage() {
  const { user } = useUser();

  // Get document stats
  const docStats = useQuery(
    api.documentsV2.getClientDocumentStats,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  const isLoading = docStats === undefined;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <p className="text-gray-600">Please sign in to view documents.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground">View and download documents shared with you</p>
        </div>
      </div>

      {/* Document Stats Cards (simplified for client) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Available Documents <FileText className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{docStats?.total || 0}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Recent (7 days) <Share className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{docStats?.recent || 0}</div>
        </div>
      </div>

      {/* Client Documents V2 */}
      <ClientDocumentsV2 />
    </div>
  );
}