"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Filter,
  Loader2,
  FileText,
  Upload,
  Share,
  Folder as FolderOutline
} from "lucide-react";
import {
  FolderIcon
} from "@heroicons/react/24/solid";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import DocumentUpload from "@/components/documents/DocumentUpload";
import DocumentTable from "@/components/documents/DocumentTable";

export default function AgencyOwnerDocumentsPage() {
  const { user } = useUser();
  const [projectFilter, setProjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [refreshKey, setRefreshKey] = useState(0);

  // Enhanced authentication-aware queries with proper skip patterns
  const documentsData = useQuery(
    api.documents.getDocumentsForUser,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  // Get document stats
  const docStats = useQuery(
    api.documents.getDocumentStats,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? {} : "skip"
  );

  // Get projects for upload dropdown
  const allProjects = useQuery(
    api.projects.getProjectsForUser,
    user?.id && user?.emailAddresses?.[0]?.emailAddress ? { userId: user.id } : "skip"
  );

  const isLoading = documentsData === undefined || allProjects === undefined;

  // Filter documents by project and type
  const filteredProjectsWithDocuments = useMemo(() => {
    if (!documentsData) return [];

    return documentsData
      .map(({ project, documents }) => ({
        project,
        documents: documents.filter(doc => {
          const matchesProject = projectFilter === 'all' || project._id === projectFilter;
          const matchesType = typeFilter === 'all' || doc.fileType === typeFilter;
          return matchesProject && matchesType;
        })
      }))
      .filter(item => item.documents.length > 0);
  }, [documentsData, projectFilter, typeFilter]);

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
        <div className="flex items-center gap-3">
          {/* Project Filter */}
          <div className="w-40">
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger>
                <div className="flex items-center">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Projects" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {allProjects?.map(project => (
                  <SelectItem key={project._id} value={project._id}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Type Filter */}
          <div className="w-40">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <div className="flex items-center">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Types" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="doc">Documents</SelectItem>
                <SelectItem value="image">Images</SelectItem>
                <SelectItem value="spreadsheet">Spreadsheets</SelectItem>
                <SelectItem value="code">Code</SelectItem>
                <SelectItem value="archive">Archives</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Upload Button */}
          <DocumentUpload
            projects={allProjects || []}
            onUploadComplete={handleRefresh}
            userRole="agency_owner"
          />
        </div>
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

      {/* Documents Table */}
      <DocumentTable
        key={refreshKey}
        projectsWithDocuments={filteredProjectsWithDocuments}
        userRole="agency_owner"
        onRefresh={handleRefresh}
      />
    </div>
  );
}