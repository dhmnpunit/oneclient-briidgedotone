"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Download,
  Eye,
  MoreHorizontal,
  Folder,
  Trash2,
  Users,
  UserX,
  Loader2
} from "lucide-react";
import {
  DocumentTextIcon,
  DocumentIcon,
  PhotoIcon,
  TableCellsIcon,
  CodeBracketIcon,
  ArchiveBoxIcon,
} from "@heroicons/react/24/solid";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";

interface Document {
  _id: string;
  name: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  uploadedBy: string;
  uploadedAt: number;
  visibleToClient: boolean;
  uploaderName: string;
  uploaderAvatar?: string;
  tags?: string[];
}

interface Project {
  _id: string;
  title: string;
}

interface ProjectWithDocuments {
  project: Project;
  documents: Document[];
}

interface DocumentTableProps {
  projectsWithDocuments: ProjectWithDocuments[];
  userRole: string;
  onRefresh?: () => void;
}

// Get file icon based on type
function getFileIcon(type: string) {
  switch (type) {
    case 'pdf':
      return <DocumentTextIcon className="h-6 w-6 text-red-400" />;
    case 'doc':
      return <DocumentIcon className="h-6 w-6 text-blue-400" />;
    case 'image':
      return <PhotoIcon className="h-6 w-6 text-purple-400" />;
    case 'spreadsheet':
      return <TableCellsIcon className="h-6 w-6 text-green-400" />;
    case 'code':
      return <CodeBracketIcon className="h-6 w-6 text-yellow-400" />;
    case 'archive':
      return <ArchiveBoxIcon className="h-6 w-6 text-orange-400" />;
    default:
      return <DocumentIcon className="h-6 w-6 text-gray-400" />;
  }
}

// Get type badge
function getTypeBadge(type: string) {
  let badgeClasses = "text-xs font-medium px-2 py-0.5 rounded-full";
  let typeLabel = "File";

  switch (type) {
    case 'pdf':
      badgeClasses += " bg-red-50 text-red-700";
      typeLabel = 'PDF';
      break;
    case 'doc':
      badgeClasses += " bg-blue-50 text-blue-700";
      typeLabel = 'Document';
      break;
    case 'image':
      badgeClasses += " bg-purple-50 text-purple-700";
      typeLabel = 'Image';
      break;
    case 'spreadsheet':
      badgeClasses += " bg-green-50 text-green-700";
      typeLabel = 'Spreadsheet';
      break;
    case 'code':
      badgeClasses += " bg-yellow-50 text-yellow-700";
      typeLabel = 'Code';
      break;
    case 'archive':
      badgeClasses += " bg-orange-50 text-orange-700";
      typeLabel = 'Archive';
      break;
    default:
      badgeClasses += " bg-gray-100 text-gray-700";
      typeLabel = 'File';
  }

  return <Badge className={badgeClasses}>{typeLabel}</Badge>;
}

// Format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Format date
function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export default function DocumentTable({
  projectsWithDocuments,
  userRole,
  onRefresh
}: DocumentTableProps) {
  const [deleteDocumentId, setDeleteDocumentId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteDocument = useMutation(api.documents.deleteDocument);
  const updateVisibility = useMutation(api.documents.updateDocumentVisibility);

  const canEdit = userRole !== "client";

  // Handle document preview
  const handlePreview = (document: Document) => {
    window.open(document.fileUrl, '_blank');
  };

  // Handle document download
  const handleDownload = (document: Document) => {
    const link = document.createElement('a');
    link.href = document.fileUrl;
    link.download = document.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle delete document
  const handleDelete = async () => {
    if (!deleteDocumentId) return;

    setIsDeleting(true);
    try {
      await deleteDocument({ documentId: deleteDocumentId as any });
      onRefresh?.();
      setDeleteDocumentId(null);
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete document");
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle visibility toggle
  const handleToggleVisibility = async (documentId: string, currentVisibility: boolean) => {
    try {
      await updateVisibility({
        documentId: documentId as any,
        visibleToClient: !currentVisibility
      });
      onRefresh?.();
    } catch (error) {
      console.error("Visibility update error:", error);
      alert("Failed to update visibility");
    }
  };

  if (projectsWithDocuments.length === 0) {
    return (
      <div className="text-center py-10 border rounded-lg bg-white">
        <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
          <DocumentIcon className="h-12 w-12" />
        </div>
        <h3 className="text-lg font-medium">No documents found</h3>
        <p className="text-gray-500 mt-1">
          {canEdit ? "Upload some documents to get started." : "No documents have been shared with you yet."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-8">
        {projectsWithDocuments.map(({ project, documents }) => (
          <div key={project._id} className="space-y-4">
            {/* Project Header */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-gray-700">
                <Folder className="h-5 w-5 text-gray-400 flex-shrink-0" />
                <h2 className="text-base font-semibold text-black">{project.title}</h2>
              </div>
              <Badge variant="outline">
                {documents.length} {documents.length === 1 ? 'document' : 'documents'}
              </Badge>
            </div>

            {/* Documents Table */}
            <div className="rounded-md border overflow-hidden bg-white shadow-sm">
              <table className="min-w-full divide-y divide-gray-200 table-fixed">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[40%]">
                      File
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">
                      Size
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">
                      Uploaded By
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">
                      Date
                    </th>
                    <th scope="col" className="relative px-6 py-3 w-[15%]">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <tr key={doc._id} className="hover:bg-gray-50">
                      {/* File Column */}
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-6 w-6 mr-3">
                            {getFileIcon(doc.fileType)}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-sm font-medium text-gray-900 truncate" title={doc.name}>
                              {doc.name}
                            </div>
                            {getTypeBadge(doc.fileType)}
                            {doc.visibleToClient && (
                              <Badge variant="outline" className="text-xs">
                                <Users className="h-3 w-3 mr-1" />
                                Client
                              </Badge>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Size Column */}
                      <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">
                        {formatFileSize(doc.fileSize)}
                      </td>

                      {/* Uploaded By Column */}
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={doc.uploaderAvatar || `https://api.dicebear.com/8.x/micah/svg?seed=${encodeURIComponent(doc.uploaderName)}`}
                              alt={doc.uploaderName}
                            />
                            <AvatarFallback>{doc.uploaderName.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <span className="ml-2 text-sm text-gray-900">{doc.uploaderName}</span>
                        </div>
                      </td>

                      {/* Date Column */}
                      <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(doc.uploadedAt)}
                      </td>

                      {/* Actions Column */}
                      <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex gap-2 justify-end">
                          {/* View Button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePreview(doc)}
                            title="View File"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>

                          {/* Download Button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload(doc)}
                            title="Download File"
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>

                          {/* More Actions (only for non-clients) */}
                          {canEdit && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  title="More Actions"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleToggleVisibility(doc._id, doc.visibleToClient)}
                                >
                                  {doc.visibleToClient ? (
                                    <>
                                      <UserX className="h-4 w-4 mr-2" />
                                      Hide from client
                                    </>
                                  ) : (
                                    <>
                                      <Users className="h-4 w-4 mr-2" />
                                      Share with client
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDeleteDocumentId(doc._id)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteDocumentId} onOpenChange={() => setDeleteDocumentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the document.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}