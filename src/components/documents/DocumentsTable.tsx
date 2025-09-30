"use client";

import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Plus,
  MoreHorizontal,
  User,
  AlertCircle,
  Filter as FilterIcon,
  X,
  FileText,
  Download,
  Share,
  Folder as FolderOutline,
} from "lucide-react";
import { FolderIcon } from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";
import DocumentUploadSlider from "./DocumentUploadSlider";
import DocumentDetailSlider from "./DocumentDetailSlider";

// Define types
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

interface DocumentsTableProps {
  userRole: "agency_owner" | "agency_member" | "freelancer" | "client";
}

// Helper functions
function getFileTypeDisplay(type: string) {
  if (type.startsWith('image/')) return 'Image';
  if (type === 'application/pdf') return 'PDF';
  if (type.includes('document') || type.includes('word')) return 'Document';
  if (type.includes('spreadsheet') || type.includes('excel')) return 'Spreadsheet';
  return 'File';
}

function getFileTypeBadge(type: string) {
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
}

export default function DocumentsTable({ userRole }: DocumentsTableProps) {
  const { user } = useUser();

  // Query documents from database based on user role
  const documentsFromDb = useQuery(
    userRole === "client"
      ? api.documentsV2.getClientVisibleDocuments
      : api.documentsV2.getBasicDocuments,
    user?.id ? {} : "skip"
  );

  // Query projects from database
  const projectsFromDb = useQuery(
    api.projects.getProjectsForUser,
    user?.id ? { userId: user.id } : "skip"
  );

  // Use real data or empty arrays
  const documents = documentsFromDb || [];

  // Consolidated filter state
  const [filters, setFilters] = useState({
    project: 'all',
    fileTypes: new Set<string>(),
    visibility: 'all', // all, shared, private
  });
  const [activeTab, setActiveTab] = useState<'all' | 'my-documents' | 'shared'>('all');

  // State for Document Detail Slider
  const [documentDetailPanelOpen, setDocumentDetailPanelOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  // State for Add Document Slider
  const [isAddDocumentPanelOpen, setIsAddDocumentPanelOpen] = useState(false);

  // Helper to check if any filters are active (excluding 'all')
  const areFiltersActive = useMemo(() => {
    return filters.project !== 'all' ||
           filters.fileTypes.size > 0 ||
           filters.visibility !== 'all';
  }, [filters]);

  // Get project by ID
  const getProject = (id: string) => {
    if (!projectsFromDb || !id) {
      return { title: 'Loading...', client: 'Unknown' };
    }
    const project = projectsFromDb.find(project => project._id === id);
    return project ? { title: project.title, client: 'Client' } : { title: 'Unknown Project', client: 'Unknown' };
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

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Calculate stats based on userRole
  const ownerId = user?.id || '';

  const totalStats = useMemo(() => documents.length, [documents]);
  const sharedStats = useMemo(() => documents.filter(d => d.visibleToClient).length, [documents]);
  const recentStats = useMemo(() => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return documents.filter(d => d.uploadedAt > oneWeekAgo.getTime()).length;
  }, [documents]);
  const projectStats = useMemo(() => {
    const uniqueProjects = new Set(documents.map(d => d.projectId));
    return uniqueProjects.size;
  }, [documents]);

  // Update Filtering Logic
  const filteredDocuments = useMemo(() => {
    return documents.filter(document => {
      // Active tab filtering
      if (activeTab === 'my-documents' && userRole !== 'client') {
        // For non-clients, show documents they uploaded (would need uploader field)
        // For now, just apply other filters
      }
      if (activeTab === 'shared') {
        if (!document.visibleToClient) return false;
      }

      // Standard filtering
      const matchesProject = filters.project === 'all' || document.projectId === filters.project;
      const matchesFileType = filters.fileTypes.size === 0 || filters.fileTypes.has(getFileTypeDisplay(document.fileType));
      const matchesVisibility = filters.visibility === 'all' ||
        (filters.visibility === 'shared' && document.visibleToClient) ||
        (filters.visibility === 'private' && !document.visibleToClient);

      return matchesProject && matchesFileType && matchesVisibility;
    });
  }, [filters, activeTab, documents, userRole]);

  // Group documents by project
  const documentsByProject = useMemo(() => {
    const groupedDocs: Record<string, { documents: Document[], projectTitle: string }> = {};

    filteredDocuments.forEach(doc => {
      const projectKey = doc.projectId || 'unknown';
      if (!groupedDocs[projectKey]) {
        groupedDocs[projectKey] = {
          documents: [],
          projectTitle: (doc as any).projectTitle || 'Unknown Project'
        };
      }
      groupedDocs[projectKey].documents.push(doc);
    });

    return groupedDocs;
  }, [filteredDocuments]);

  // Function to handle file type checkbox changes
  const handleFileTypeChange = (fileType: string, checked: boolean) => {
    setFilters(prev => {
      const newFileTypes = new Set(prev.fileTypes);
      if (checked) {
        newFileTypes.add(fileType);
      } else {
        newFileTypes.delete(fileType);
      }
      return { ...prev, fileTypes: newFileTypes };
    });
  };

  // Function to clear all filters
  const clearFilters = () => {
    setFilters({
      project: 'all',
      fileTypes: new Set<string>(),
      visibility: 'all',
    });
  };

  // Function to handle stat card clicks
  const handleStatCardClick = (type: 'total' | 'shared' | 'recent' | 'projects') => {
    switch (type) {
      case 'shared':
        setActiveTab('shared');
        clearFilters();
        break;
      case 'recent':
        setActiveTab('all');
        // Could implement date filtering here
        clearFilters();
        break;
      case 'total':
        setActiveTab('all');
        clearFilters();
        break;
      case 'projects':
        setActiveTab('all');
        clearFilters();
        break;
      default:
        setActiveTab('all');
        clearFilters();
        break;
    }
  };

  // Handler to open the document detail slider
  const handleOpenDocumentDetail = (document: Document) => {
    setSelectedDocument(document);
    setDocumentDetailPanelOpen(true);
  };

  // Add Document Handlers
  const handleOpenAddDocumentPanel = () => {
    setIsAddDocumentPanelOpen(true);
  };

  const handleCloseAddDocumentPanel = () => {
    setIsAddDocumentPanelOpen(false);
  };

  const handleUploadComplete = () => {
    // Documents will refresh automatically via Convex real-time
    handleCloseAddDocumentPanel();
  };

  // Add error boundary for debugging
  if (!user) {
    return <div className="p-6">Loading user...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground">
            {userRole === 'client'
              ? 'View and download documents shared with you'
              : userRole === 'freelancer'
              ? 'Access and manage all your project documents in one place'
              : userRole === 'agency_member'
              ? 'Access and manage documents for your assigned projects'
              : 'Access and manage all your project documents in one place'
            }
          </p>
        </div>
      </div>

      {/* Document Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <button
          className="bg-white rounded-lg border p-4 text-left hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          onClick={() => handleStatCardClick('total')}
        >
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Total Documents <FileText className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{totalStats}</div>
        </button>
        <button
          className="bg-white rounded-lg border p-4 text-left hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          onClick={() => handleStatCardClick('recent')}
        >
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            Recent (7 days) <Download className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{recentStats}</div>
        </button>
        <button
          className="bg-white rounded-lg border p-4 text-left hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          onClick={() => handleStatCardClick('shared')}
        >
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            {userRole === 'client' ? 'Available Documents' : 'Shared with Clients'} <Share className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{sharedStats}</div>
        </button>
        <button
          className="bg-white rounded-lg border p-4 text-left hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          onClick={() => handleStatCardClick('projects')}
        >
          <div className="flex items-center text-sm text-muted-foreground mb-1">
            {userRole === 'agency_member' ? 'Assigned Projects' : 'Active Projects'} <FolderOutline className="h-4 w-4 ml-1" />
          </div>
          <div className="text-2xl font-bold">{projectStats}</div>
        </button>
      </div>

      {/* Tabs and Filter Bar Row */}
      <div className="flex justify-between items-center">
        {/* Left: Tabs */}
        <Tabs defaultValue="all" value={activeTab} onValueChange={(value) => setActiveTab(value as 'all' | 'my-documents' | 'shared')} variant="folder" className="w-auto">
          <TabsList>
            <TabsTrigger value="all" className="flex-1 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              All Documents
            </TabsTrigger>
            {userRole !== 'client' && (
              <TabsTrigger value="my-documents" className="flex-1 flex items-center gap-2">
                <User className="h-4 w-4" />
                My Documents
              </TabsTrigger>
            )}
            <TabsTrigger value="shared" className="flex-1 flex items-center gap-2">
              <Share className="h-4 w-4" />
              {userRole === 'client' ? 'Shared' : 'Client Shared'}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Right: Filter Button & Actions */}
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 relative">
                <FilterIcon className="h-4 w-4 mr-2" />
                Filter
                {areFiltersActive && (
                  <span className="absolute -top-1 -right-1 block h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Filter Documents</DropdownMenuLabel>
              <DropdownMenuSeparator />

              {/* Project Filter */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>Project</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup value={filters.project} onValueChange={(value) => setFilters(prev => ({ ...prev, project: value }))}>
                    <DropdownMenuRadioItem value="all">All Projects</DropdownMenuRadioItem>
                    {(projectsFromDb || []).map(project => (
                      <DropdownMenuRadioItem key={project._id} value={project._id}>{project.title}</DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              {/* File Type Filter */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>File Type</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {['Image', 'PDF', 'Document', 'Spreadsheet', 'File'].map(fileType => (
                    <DropdownMenuCheckboxItem
                      key={fileType}
                      checked={filters.fileTypes.has(fileType)}
                      onCheckedChange={(checked) => handleFileTypeChange(fileType, Boolean(checked))}
                      onSelect={(e) => e.preventDefault()}
                    >
                      {fileType}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              {/* Visibility Filter - Only for non-clients */}
              {userRole !== 'client' && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Visibility</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuRadioGroup value={filters.visibility} onValueChange={(value) => setFilters(prev => ({ ...prev, visibility: value }))}>
                      <DropdownMenuRadioItem value="all">All Documents</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="shared">Shared with Clients</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="private">Private</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}

              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={clearFilters} disabled={!areFiltersActive}>
                Clear All Filters
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Add Document Button - Only for non-clients */}
          {userRole !== 'client' && (
            <Button size="sm" className="h-9" onClick={handleOpenAddDocumentPanel}>
              <Plus className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          )}
        </div>
      </div>

      {/* Documents tables by project */}
      {Object.keys(documentsByProject).length === 0 ? (
        <div className="text-center py-10">
          <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
            <FileText className="h-12 w-12" />
          </div>
          <h3 className="text-lg font-medium">No documents found</h3>
          <p className="text-gray-500 mt-1">
            {userRole === 'client'
              ? "Your agency hasn't shared any documents with you yet."
              : "Try adjusting your filters or upload your first document"
            }
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(documentsByProject).map(([projectId, projectData]) => (
            <div key={projectId} className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <FolderIcon className="h-5 w-5 text-gray-500 mr-2" />
                  <h2 className="text-base font-medium">{projectData.projectTitle}</h2>
                </div>
                <Badge variant="outline">
                  {projectData.documents.length} {projectData.documents.length === 1 ? 'document' : 'documents'}
                </Badge>
              </div>

              <div className="rounded-md border overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[30%]">Document</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Type</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Size</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Uploaded</th>
                      {userRole !== 'client' && (
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Visibility</th>
                      )}
                      <th scope="col" className="relative px-6 py-3 w-[5%]">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {projectData.documents.map(doc => (
                      <tr key={doc._id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleOpenDocumentDetail(doc)}>
                        <td className="px-6 py-3">
                          <div className="flex items-center">
                            <FileText className="h-5 w-5 text-blue-500 mr-3" />
                            <div>
                              <div className="text-sm font-medium text-gray-900 truncate" title={doc.name}>
                                {doc.name}
                              </div>
                              {doc.uploaderName && (
                                <div className="text-sm text-gray-500">
                                  Uploaded by {doc.uploaderName}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3 whitespace-nowrap text-center">
                          {getFileTypeBadge(doc.fileType)}
                        </td>
                        <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">
                          {formatFileSize(doc.fileSize)}
                        </td>
                        <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(doc.uploadedAt)}
                        </td>
                        {userRole !== 'client' && (
                          <td className="px-6 py-3 whitespace-nowrap">
                            {doc.visibleToClient ? (
                              <Badge className="bg-green-100 text-green-800">Shared</Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-800">Private</Badge>
                            )}
                          </td>
                        )}
                        <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                              <DropdownMenuItem onClick={() => handleOpenDocumentDetail(doc)}>
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => window.open(doc.fileUrl, '_blank')}>
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </DropdownMenuItem>
                              {userRole !== 'client' && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem>Edit Document</DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem className="text-red-600">Delete Document</DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Document Details Slider */}
      <DocumentDetailSlider
        isOpen={documentDetailPanelOpen}
        onClose={() => setDocumentDetailPanelOpen(false)}
        document={selectedDocument}
        userRole={userRole}
      />

      {/* Add Document Slider - Only for non-clients */}
      {userRole !== 'client' && (
        <DocumentUploadSlider
          isOpen={isAddDocumentPanelOpen}
          onClose={handleCloseAddDocumentPanel}
          onUploadComplete={handleUploadComplete}
        />
      )}

      {/* Overlay for sliders */}
      {(documentDetailPanelOpen || isAddDocumentPanelOpen) && (
        <div
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => {
            if (documentDetailPanelOpen) setDocumentDetailPanelOpen(false);
            if (isAddDocumentPanelOpen) setIsAddDocumentPanelOpen(false);
          }}
        />
      )}
    </div>
  );
}