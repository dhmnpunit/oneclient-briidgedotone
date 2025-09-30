"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Upload, X, FileText, Loader2, ChevronsUpDown, Check as CheckIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { useUser } from "@clerk/nextjs";

interface DocumentUploadSliderProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadComplete?: () => void;
  userRole?: "agency_owner" | "agency_member" | "freelancer" | "client";
}

export default function DocumentUploadSlider({
  isOpen,
  onClose,
  onUploadComplete,
  userRole
}: DocumentUploadSliderProps) {
  const { user } = useUser();

  // Simple notification system (console for now, toast system to be added later)
  const showNotification = (title: string, description: string, type: "success" | "error" = "success") => {
    console.log(`[${type.toUpperCase()}] ${title}: ${description}`);
    // TODO: Implement proper toast notifications
  };

  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [visibleToClient, setVisibleToClient] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);

  // Query user's accessible projects
  const projectsFromDb = useQuery(
    api.projects.getProjectsForUser,
    user?.id ? { userId: user.id } : "skip"
  );

  // Convex mutations
  const generateUploadUrl = useMutation(api.documentsV2.generateUploadUrlV2);
  const uploadDocument = useMutation(api.documentsV2.uploadDocumentV2);

  // Handle file selection
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setFileName(file.name);
    console.log("File selected:", { name: file.name, size: file.size, type: file.type });
  }, []);

  // Handle upload
  const handleUpload = async () => {
    if (!selectedFile || !fileName.trim()) {
      showNotification("Error", "Please select a file and enter a name", "error");
      return;
    }

    if (!selectedProjectId) {
      showNotification("Error", "Please select a project", "error");
      return;
    }

    setIsUploading(true);

    try {
      console.log("Starting upload process for:", fileName, "to project:", selectedProjectId);

      // Step 1: Get upload URL
      const uploadUrl = await generateUploadUrl();
      console.log("Got upload URL");

      // Step 2: Upload file to Convex storage
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": selectedFile.type },
        body: selectedFile,
      });

      if (!result.ok) {
        throw new Error(`Upload failed: ${result.statusText}`);
      }

      const { storageId } = await result.json();
      console.log("File uploaded to storage:", storageId);

      // Step 3: Create document record with project association
      const documentId = await uploadDocument({
        name: fileName.trim(),
        fileId: storageId,
        fileSize: selectedFile.size,
        fileType: selectedFile.type,
        visibleToClient: visibleToClient,
        projectId: selectedProjectId,
      });

      console.log("Document created:", documentId);

      showNotification("Success", "Document uploaded successfully!", "success");

      // Reset form
      resetForm();
      onClose();

      // Notify parent component
      onUploadComplete?.();

    } catch (error) {
      console.error("Upload failed:", error);
      showNotification(
        "Upload Failed",
        error instanceof Error ? error.message : "An unexpected error occurred",
        "error"
      );
    } finally {
      setIsUploading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setSelectedFile(null);
    setFileName("");
    setVisibleToClient(false);
    setSelectedProjectId(undefined);
  };

  // Remove selected file
  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileName("");
  };

  // Get file type display
  const getFileTypeDisplay = (type: string) => {
    if (type.startsWith('image/')) return 'Image';
    if (type === 'application/pdf') return 'PDF';
    if (type.includes('document') || type.includes('word')) return 'Document';
    if (type.includes('spreadsheet') || type.includes('excel')) return 'Spreadsheet';
    return 'File';
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <div
      className={`fixed top-0 right-0 w-full md:w-[500px] h-full bg-gray-50 shadow-lg transform transition-transform duration-300 ease-in-out z-50 border-l border-gray-200 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">Upload Document</h3>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleClose} title="Close Panel">
          <X className="h-5 w-5 text-gray-500" />
        </Button>
      </div>

      {/* Body (Form) */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 pb-20">
        {/* File Selection */}
        {!selectedFile ? (
          <div>
            <Label>Select File</Label>
            <div className="mt-2">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer hover:bg-gray-50">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-2 text-gray-400" />
                  <p className="mb-2 text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-500">Any file type (MAX 10MB)</p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleFileSelect}
                  accept="*/*"
                />
              </label>
            </div>
          </div>
        ) : (
          <div>
            <Label>Selected File</Label>
            <div className="mt-2 p-3 border rounded-lg bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <FileText className="h-8 w-8 text-blue-500" />
                  <div>
                    <p className="font-medium">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {getFileTypeDisplay(selectedFile.type)} • {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRemoveFile}
                  disabled={isUploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Project Selection - Required */}
        {selectedFile && (
          <div>
            <Label htmlFor="projectSelection">Project <span className="text-red-500">*</span></Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="w-full justify-between font-normal"
                  disabled={isUploading}
                >
                  {selectedProjectId
                    ? projectsFromDb?.find((p) => p._id === selectedProjectId)?.title
                    : "Select project..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full min-w-[var(--radix-popover-trigger-width)] p-0">
                <Command>
                  <CommandInput placeholder="Search project..." />
                  <CommandEmpty>No project found.</CommandEmpty>
                  <CommandGroup>
                    {(projectsFromDb || []).map((project) => (
                      <CommandItem
                        key={project._id}
                        value={project.title}
                        onSelect={() => {
                          setSelectedProjectId(project._id);
                        }}
                      >
                        <CheckIcon
                          className={`mr-2 h-4 w-4 ${selectedProjectId === project._id ? "opacity-100" : "opacity-0"}`}
                        />
                        {project.title}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Document Name */}
        {selectedFile && (
          <div>
            <Label htmlFor="fileName">Document Name</Label>
            <Input
              id="fileName"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Enter document name"
              disabled={isUploading}
            />
          </div>
        )}

        {/* Visibility Options */}
        {selectedFile && (
          <div className="flex items-center space-x-2">
            <Checkbox
              id="visibleToClient"
              checked={visibleToClient}
              onCheckedChange={(checked) => setVisibleToClient(checked === true)}
              disabled={isUploading}
            />
            <Label
              htmlFor="visibleToClient"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              {userRole === "client"
                ? "Share with agency (make visible to your team)"
                : "Share with clients (make visible in client portal)"}
            </Label>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 absolute bottom-0 left-0 right-0 flex justify-end space-x-3">
        <Button variant="ghost" onClick={handleClose} disabled={isUploading}>
          Cancel
        </Button>
        <Button
          onClick={handleUpload}
          disabled={isUploading || !selectedFile || !fileName.trim() || !selectedProjectId}
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <CheckIcon className="mr-2 h-4 w-4" />
              Upload Document
            </>
          )}
        </Button>
      </div>
    </div>
  );
}