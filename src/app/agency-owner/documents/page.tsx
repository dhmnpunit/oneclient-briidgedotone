"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  FileText,
  Upload,
  Share,
  Folder as FolderOutline
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import DocumentUploadV2 from "@/components/documents-v2/DocumentUploadV2";
import DocumentsV2 from "@/components/documents-v2/DocumentsV2";

export default function AgencyOwnerDocumentsPage() {
  const { user } = useUser();
  const [refreshKey, setRefreshKey] = useState(0);

  // Enhanced authentication-aware queries with proper skip patterns
  const documentsData = useQuery(
    api.documentsV2.getBasicDocuments,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  // Get document stats
  const docStats = useQuery(
    api.documentsV2.getBasicDocumentStats,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  const isLoading = documentsData === undefined;

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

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
          <p className="text-muted-foreground">Access and manage all your project documents in one place</p>
        </div>
        <DocumentUploadV2
          onUploadComplete={handleRefresh}
        />
      </div>

      {/* Document Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Total Documents <FileText className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{docStats?.total || 0}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Recent Uploads <Upload className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{docStats?.recent || 0}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Shared with Clients <Share className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{docStats?.shared || 0}</div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Active Projects <FolderOutline className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{docStats?.projects || 0}</div>
        </div>
      </div>

      {/* Documents V2 */}
      <DocumentsV2 />
    </div>
  );
}