"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Download, Trash2, Loader2 } from "lucide-react";
import {
  DocumentTextIcon,
  DocumentIcon,
  PhotoIcon,
} from "@heroicons/react/24/solid";
import DocumentUploadV2 from "./DocumentUploadV2";

interface DocumentsV2Props {
  className?: string;
}

export default function DocumentsV2({ className }: DocumentsV2Props) {
  const { user } = useUser();
  const [refreshKey, setRefreshKey] = useState(0);

  // Ultra-simple queries with bulletproof skip patterns
  const documents = useQuery(
    api.documentsV2.getBasicDocuments,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  const stats = useQuery(
    api.documentsV2.getBasicDocumentStats,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  const isLoading = documents === undefined || stats === undefined;

  // Handle upload completion
  const handleUploadComplete = () => {
    console.log("Upload completed, refreshing data");
    setRefreshKey(prev => prev + 1);
  };

  // Get file icon
  const getFileIcon = (fileType: string) => {
    if (fileType.includes('image')) return PhotoIcon;
    if (fileType.includes('pdf') || fileType.includes('document')) return DocumentTextIcon;
    return DocumentIcon;
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Format date
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  if (!user) {
    return (
      <div className={`flex items-center justify-center min-h-96 ${className || ''}`}>
        <div className="text-center">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600">Please sign in to view your documents.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center min-h-96 ${className || ''}`}>
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Header with Upload */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Documents V2</h1>
          <p className="text-muted-foreground">Simple, reliable document management</p>
        </div>

        <DocumentUploadV2 onUploadComplete={handleUploadComplete} />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Documents</p>
              <p className="text-2xl font-bold">{stats?.total || 0}</p>
            </div>
            <FileText className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Recent (7 days)</p>
              <p className="text-2xl font-bold">{stats?.recent || 0}</p>
            </div>
            <Upload className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Shared</p>
              <p className="text-2xl font-bold">{stats?.shared || 0}</p>
            </div>
            <Download className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="bg-white rounded-lg border">
        <div className="p-6">
          <h2 className="text-lg font-semibold mb-4">Your Documents</h2>

          {!documents || documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 mb-4">No documents uploaded yet</p>
              <p className="text-sm text-gray-500">
                Use the upload button above to add your first document
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {documents.map((doc) => {
                const IconComponent = getFileIcon(doc.fileType);

                return (
                  <div key={doc._id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center space-x-4">
                      <IconComponent className="h-8 w-8 text-blue-500" />
                      <div>
                        <h3 className="font-medium">{doc.name}</h3>
                        <p className="text-sm text-gray-500">
                          {formatFileSize(doc.fileSize)} • {formatDate(doc.uploadedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {doc.visibleToClient && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                          Shared
                        </span>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(doc.fileUrl, '_blank')}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}