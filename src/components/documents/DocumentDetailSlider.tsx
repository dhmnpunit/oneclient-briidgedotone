"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { X, Download, FileText, Share, Eye, EyeOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";

// Define document type
interface Document {
  _id: string;
  name: string;
  fileId: string;
  fileSize: number;
  fileType: string;
  uploadedAt: number;
  uploaderName?: string;
  projectId: string;
  projectTitle?: string;
  visibleToClient: boolean;
  fileUrl?: string;
}

interface DocumentDetailSliderProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
  userRole: "agency_owner" | "agency_member" | "freelancer" | "client";
}

export default function DocumentDetailSlider({
  isOpen,
  onClose,
  document,
  userRole
}: DocumentDetailSliderProps) {
  const [isEditMode, setIsEditMode] = useState(false);

  // Get file type display
  const getFileTypeDisplay = (type: string) => {
    if (type.startsWith('image/')) return 'Image';
    if (type === 'application/pdf') return 'PDF';
    if (type.includes('document') || type.includes('word')) return 'Document';
    if (type.includes('spreadsheet') || type.includes('excel')) return 'Spreadsheet';
    return 'File';
  };

  // Get file type badge
  const getFileTypeBadge = (type: string) => {
    const displayType = getFileTypeDisplay(type);
    switch (displayType) {
      case 'Image':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Image</Badge>;
      case 'PDF':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">PDF</Badge>;
      case 'Document':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">Document</Badge>;
      case 'Spreadsheet':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Spreadsheet</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">File</Badge>;
    }
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Format date
  const formatDate = (timestamp: number | undefined): string => {
    if (!timestamp) return 'N/A';
    try {
      const date = new Date(timestamp);
      return format(date, 'MMM d, yyyy');
    } catch {
      return 'Invalid Date';
    }
  };

  const handleDownload = () => {
    if (document?.fileUrl) {
      window.open(document.fileUrl, '_blank');
    }
  };

  const handleEditDocument = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
  };

  const handleSaveEdit = () => {
    // TODO: Implement document edit functionality
    setIsEditMode(false);
  };

  if (!document) return null;

  return (
    <div
      className={`fixed top-0 right-0 w-full md:w-[450px] h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <h3 className="text-lg font-semibold text-gray-900">
              {isEditMode ? 'Edit Document' : document.name}
            </h3>
            {!isEditMode && (
              <>
                {getFileTypeBadge(document.fileType)}
                {document.visibleToClient ? (
                  <Badge className="bg-green-100 text-green-800">
                    <Share className="h-3 w-3 mr-1" />
                    Shared
                  </Badge>
                ) : (
                  <Badge className="bg-gray-100 text-gray-800">
                    <EyeOff className="h-3 w-3 mr-1" />
                    Private
                  </Badge>
                )}
              </>
            )}
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose} title="Close Panel">
            <X className="h-5 w-5 text-gray-500" />
          </Button>
        </div>
        {isEditMode && (
          <div className="mt-2 text-sm text-gray-600">
            Update document information
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 pb-20">
        {isEditMode ? (
          /* Edit Mode Form */
          <>
            {/* TODO: Implement edit form similar to task edit mode */}
            <div className="text-center py-8">
              <p className="text-gray-500">Edit functionality will be implemented here</p>
            </div>
          </>
        ) : (
          /* View Mode */
          <>
            {/* Document Overview Information */}
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-3">Document Overview</h5>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">Project</span>
                  <span className="text-sm font-medium text-gray-900">{document.projectTitle || 'Unknown Project'}</span>
                </div>
                <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">File Type</span>
                  <span className="text-sm font-medium text-gray-900">{getFileTypeDisplay(document.fileType)}</span>
                </div>
                <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">File Size</span>
                  <span className="text-sm font-medium text-gray-900">{formatFileSize(document.fileSize)}</span>
                </div>
                <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">Uploaded Date</span>
                  <span className="text-sm font-medium text-gray-900">{formatDate(document.uploadedAt)}</span>
                </div>
                {userRole !== 'client' && (
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Visibility</span>
                    <div className="flex items-center space-x-2">
                      {document.visibleToClient ? (
                        <>
                          <Eye className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-medium text-green-900">Visible to clients</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-4 w-4 text-gray-600" />
                          <span className="text-sm font-medium text-gray-900">Private</span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Document Information */}
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-3">Document Information</h5>
              <div className="space-y-3">
                {document.uploaderName && (
                  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Uploaded By</span>
                    <div className="flex items-center space-x-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={`https://api.dicebear.com/8.x/micah/svg?seed=${encodeURIComponent(document.uploaderName)}`} alt={document.uploaderName} />
                        <AvatarFallback className="text-xs">{document.uploaderName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium text-gray-900">{document.uploaderName}</span>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">File ID</span>
                  <span className="text-sm font-medium text-gray-900 font-mono">{document.fileId.substring(0, 8)}...</span>
                </div>
                <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600">MIME Type</span>
                  <span className="text-sm font-medium text-gray-900 font-mono">{document.fileType}</span>
                </div>
              </div>
            </div>

            {/* File Preview Section (if supported) */}
            {document.fileType.startsWith('image/') && document.fileUrl && (
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-3">Preview</h5>
                <div className="border rounded-lg p-4 bg-gray-50">
                  <img
                    src={document.fileUrl}
                    alt={document.name}
                    className="max-w-full h-auto rounded-lg"
                    style={{ maxHeight: '300px' }}
                  />
                </div>
              </div>
            )}

            {/* Actions Section */}
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-3">Actions</h5>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleDownload}
                  disabled={!document.fileUrl}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Document
                </Button>

                {userRole !== 'client' && (
                  <>
                    <Button variant="outline" className="w-full" onClick={handleEditDocument}>
                      <FileText className="h-4 w-4 mr-2" />
                      Edit Document Info
                    </Button>

                    <Button variant="outline" className="w-full text-blue-600 hover:text-blue-700">
                      <Share className="h-4 w-4 mr-2" />
                      {document.visibleToClient ? 'Update Sharing' : 'Share with Client'}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 absolute bottom-0 left-0 right-0">
        {!isEditMode ? (
          <div className="space-y-3">
            <Button
              className="w-full"
              onClick={handleDownload}
              disabled={!document.fileUrl}
            >
              <Download className="h-4 w-4 mr-2" />
              Download Document
            </Button>
          </div>
        ) : (
          <div className="flex justify-end space-x-3">
            <Button variant="ghost" onClick={handleCancelEdit}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}