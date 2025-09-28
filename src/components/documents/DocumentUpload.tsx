"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Upload, X, FileText, Loader2 } from "lucide-react";
import {
  DocumentTextIcon,
  DocumentIcon,
  PhotoIcon,
  TableCellsIcon,
  CodeBracketIcon,
  ArchiveBoxIcon
} from "@heroicons/react/24/solid";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface DocumentUploadProps {
  projects: Array<{ _id: string; title: string }>;
  onUploadComplete?: () => void;
  defaultProjectId?: string;
  userRole?: string;
}

interface UploadFile {
  file: File;
  type: string;
  preview?: string;
}

// Get file type based on extension
function getFileType(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop();

  switch (ext) {
    case 'pdf':
      return 'pdf';
    case 'doc':
    case 'docx':
    case 'txt':
    case 'rtf':
      return 'doc';
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'svg':
    case 'webp':
      return 'image';
    case 'xls':
    case 'xlsx':
    case 'csv':
      return 'spreadsheet';
    case 'js':
    case 'ts':
    case 'jsx':
    case 'tsx':
    case 'html':
    case 'css':
    case 'json':
    case 'xml':
    case 'sql':
      return 'code';
    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return 'archive';
    default:
      return 'other';
  }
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

// Format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export default function DocumentUpload({
  projects,
  onUploadComplete,
  defaultProjectId,
  userRole = "agency_owner"
}: DocumentUploadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<UploadFile[]>([]);
  const [selectedProject, setSelectedProject] = useState(defaultProjectId || "");
  const [visibleToClient, setVisibleToClient] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const generateUploadUrl = useMutation(api.documents.generateUploadUrl);
  const uploadDocument = useMutation(api.documents.uploadDocument);

  // Handle file selection
  const handleFileSelect = useCallback((files: FileList) => {
    const newFiles: UploadFile[] = [];

    Array.from(files).forEach((file) => {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert(`File ${file.name} is too large. Maximum size is 10MB.`);
        return;
      }

      const fileType = getFileType(file.name);
      newFiles.push({
        file,
        type: fileType
      });
    });

    setSelectedFiles(prev => [...prev, ...newFiles]);
  }, []);

  // Handle drag events
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  // Handle drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files);
    }
  }, [handleFileSelect]);

  // Remove file from selection
  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Handle upload
  const handleUpload = async () => {
    if (!selectedProject) {
      alert("Please select a project");
      return;
    }

    if (selectedFiles.length === 0) {
      alert("Please select files to upload");
      return;
    }

    setIsUploading(true);

    try {
      for (const uploadFile of selectedFiles) {
        // Get upload URL
        const uploadUrl = await generateUploadUrl();

        // Upload file to Convex storage
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": uploadFile.file.type },
          body: uploadFile.file,
        });

        if (!result.ok) {
          throw new Error(`Upload failed for ${uploadFile.file.name}`);
        }

        const { storageId } = await result.json();

        // Create document record
        await uploadDocument({
          projectId: selectedProject as any,
          name: uploadFile.file.name,
          fileId: storageId,
          fileSize: uploadFile.file.size,
          fileType: uploadFile.type,
          visibleToClient: visibleToClient,
        });
      }

      // Reset form
      setSelectedFiles([]);
      setSelectedProject(defaultProjectId || "");
      setVisibleToClient(false);
      setIsOpen(false);

      // Notify parent
      onUploadComplete?.();

      alert("Files uploaded successfully!");
    } catch (error) {
      console.error("Upload error:", error);
      alert("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  // Reset form when dialog closes
  const handleClose = () => {
    setSelectedFiles([]);
    setSelectedProject(defaultProjectId || "");
    setVisibleToClient(false);
    setIsOpen(false);
  };

  const showClientVisibility = userRole !== "client";

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <Upload className="h-4 w-4 mr-2" />
          Upload Files
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Documents</DialogTitle>
          <DialogDescription>
            Upload files to share with your team and clients
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Project Selection */}
          <div>
            <Label htmlFor="project">Project</Label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger>
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project._id} value={project._id}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* File Upload Area */}
          <div>
            <Label>Files</Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                dragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
              <p className="text-sm text-gray-600">
                Drag & drop files here, or{" "}
                <button
                  type="button"
                  className="text-blue-600 hover:text-blue-700 font-medium"
                  onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.multiple = true;
                    input.onchange = (e) => {
                      const target = e.target as HTMLInputElement;
                      if (target.files) {
                        handleFileSelect(target.files);
                      }
                    };
                    input.click();
                  }}
                >
                  browse
                </button>
              </p>
              <p className="text-xs text-gray-500">
                Maximum file size: 10MB
              </p>
            </div>
          </div>

          {/* Selected Files */}
          {selectedFiles.length > 0 && (
            <div>
              <Label>Selected Files ({selectedFiles.length})</Label>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {selectedFiles.map((uploadFile, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-gray-50 rounded"
                  >
                    <div className="flex items-center space-x-2">
                      {getFileIcon(uploadFile.type)}
                      <div>
                        <p className="text-sm font-medium">{uploadFile.file.name}</p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(uploadFile.file.size)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Client Visibility */}
          {showClientVisibility && (
            <div className="flex items-center space-x-2">
              <Checkbox
                id="visibleToClient"
                checked={visibleToClient}
                onCheckedChange={(checked) => setVisibleToClient(checked as boolean)}
              />
              <Label htmlFor="visibleToClient" className="text-sm">
                Visible to client
              </Label>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-2 pt-4">
          <Button variant="outline" onClick={handleClose} disabled={isUploading}>
            Cancel
          </Button>
          <Button
            onClick={handleUpload}
            disabled={isUploading || selectedFiles.length === 0 || !selectedProject}
          >
            {isUploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Upload {selectedFiles.length > 0 && `(${selectedFiles.length})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}