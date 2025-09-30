import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { ConvexError } from "convex/values";

// Ultra-simple, bulletproof authentication helper
async function getSimpleCurrentUser(ctx: any) {
  try {
    console.log("getSimpleCurrentUser - Starting authentication check");

    // Get authentication identity
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.subject) {
      console.log("getSimpleCurrentUser - No valid identity found");
      return null;
    }

    console.log("getSimpleCurrentUser - Identity found:", identity.subject);

    // Find user in database
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) {
      console.log("getSimpleCurrentUser - User not found in database");
      return null;
    }

    console.log("getSimpleCurrentUser - User authenticated successfully:", {
      id: user._id,
      clerkId: user.clerkId,
      role: user.businessRole
    });

    return user;

  } catch (error) {
    console.error("getSimpleCurrentUser - Error:", {
      error: error instanceof Error ? error.message : String(error)
    });
    return null;
  }
}

// Project access validation helper - SECURITY HELPER
async function validateProjectAccess(ctx: any, user: any, project: any): Promise<boolean> {
  try {
    const userRole = user.businessRole;
    const userId = user.clerkId;

    console.log("validateProjectAccess - Checking access:", {
      userId,
      userRole,
      projectId: project._id,
      projectOwnerId: project.ownerId,
      projectClientId: project.clientId
    });

    // Role-based access control
    switch (userRole) {
      case "agency_owner":
        // Agency owners can upload to any project in their agency
        // Check if they own the project or if it belongs to their agency
        if (project.ownerId === userId) {
          console.log("validateProjectAccess - Agency owner owns project");
          return true;
        }

        // Check if project belongs to their agency (if agencyId matches)
        if (user.customAgencyId && project.agencyId === user.customAgencyId) {
          console.log("validateProjectAccess - Project belongs to agency");
          return true;
        }
        break;

      case "agency_member":
        // Agency members can upload to projects they're assigned to
        // Check if they're assigned to this project via projectAssignments
        const assignment = await ctx.db
          .query("projectAssignments")
          .withIndex("by_user_project", (q: any) =>
            q.eq("userId", userId).eq("projectId", project._id)
          )
          .first();

        if (assignment) {
          console.log("validateProjectAccess - Agency member assigned to project");
          return true;
        }
        break;

      case "freelancer":
        // Freelancers can upload to projects they own
        if (project.ownerId === userId) {
          console.log("validateProjectAccess - Freelancer owns project");
          return true;
        }
        break;

      case "client":
        // Clients can upload documents to projects they are assigned to
        if (project.clientId === userId) {
          console.log("validateProjectAccess - Client can upload to their own project");
          return true;
        }
        console.log("validateProjectAccess - Client not assigned to this project");
        return false;

      default:
        console.log("validateProjectAccess - Unknown user role:", userRole);
        return false;
    }

    console.log("validateProjectAccess - Access denied for user");
    return false;

  } catch (error) {
    console.error("validateProjectAccess - Error:", {
      error: error instanceof Error ? error.message : String(error)
    });
    return false; // Deny access on error for security
  }
}

// Generate upload URL for file uploads
export const generateUploadUrlV2 = mutation(async (ctx) => {
  try {
    console.log("generateUploadUrlV2 - Starting");

    const user = await getSimpleCurrentUser(ctx);
    if (!user) {
      console.log("generateUploadUrlV2 - Authentication failed");
      throw new ConvexError("Authentication required");
    }

    const uploadUrl = await ctx.storage.generateUploadUrl();
    console.log("generateUploadUrlV2 - Success for user:", user.clerkId);

    return uploadUrl;

  } catch (error) {
    console.error("generateUploadUrlV2 - Error:", {
      error: error instanceof Error ? error.message : String(error)
    });
    throw error instanceof ConvexError ? error : new ConvexError("Failed to generate upload URL");
  }
});

// Upload a document with project access validation - SECURITY FIXED
export const uploadDocumentV2 = mutation({
  args: {
    name: v.string(),
    fileId: v.string(), // Convex file storage ID
    fileSize: v.number(),
    fileType: v.string(),
    projectId: v.id("projects"),
    visibleToClient: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    try {
      console.log("uploadDocumentV2 - Starting upload:", {
        name: args.name,
        fileType: args.fileType,
        fileSize: args.fileSize,
        projectId: args.projectId
      });

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("uploadDocumentV2 - Authentication failed");
        throw new ConvexError("Authentication required");
      }

      // Step 2: SECURITY FIX - Validate project access (now required)
      const project = await ctx.db.get(args.projectId);
      if (!project) {
        console.log("uploadDocumentV2 - Project not found:", args.projectId);
        throw new ConvexError("Project not found");
      }

      // Check if user has permission to upload to this project
      const hasAccess = await validateProjectAccess(ctx, user, project);
      if (!hasAccess) {
        console.log("uploadDocumentV2 - Access denied:", {
          userId: user.clerkId,
          userRole: user.businessRole,
          projectId: args.projectId,
          projectOwner: project.ownerId,
          projectClient: project.clientId
        });
        throw new ConvexError("You don't have permission to upload documents to this project");
      }

      console.log("uploadDocumentV2 - Project access validated:", {
        userId: user.clerkId,
        projectId: args.projectId,
        userRole: user.businessRole
      });

      // Step 3: Get file URL from storage
      let fileUrl: string | null = null;
      try {
        fileUrl = await ctx.storage.getUrl(args.fileId);
      } catch (storageError) {
        console.error("uploadDocumentV2 - Storage error:", storageError);
        throw new ConvexError("Failed to process uploaded file");
      }

      if (!fileUrl) {
        console.log("uploadDocumentV2 - No file URL received");
        throw new ConvexError("Failed to get file URL");
      }

      // Step 4: Create document record
      const documentId = await ctx.db.insert("projectDocuments", {
        projectId: args.projectId,
        name: args.name,
        fileUrl: fileUrl,
        fileSize: args.fileSize,
        fileType: args.fileType,
        uploadedBy: user.clerkId,
        uploadedAt: Date.now(),
        visibleToClient: args.visibleToClient ?? false,
        tags: [], // Empty tags for now
      });

      console.log("uploadDocumentV2 - Success:", {
        documentId,
        userId: user.clerkId,
        fileName: args.name,
        projectId: args.projectId
      });

      return documentId;

    } catch (error) {
      console.error("uploadDocumentV2 - Error:", {
        error: error instanceof Error ? error.message : String(error),
        args: args
      });
      throw error instanceof ConvexError ? error : new ConvexError("Document upload failed");
    }
  }
});

// Get basic documents for current user (ultra-simple version)
export const getBasicDocuments = query({
  handler: async (ctx) => {
    try {
      console.log("getBasicDocuments - Starting");

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("getBasicDocuments - No authenticated user, returning empty array");
        return [];
      }

      // Step 2: Get documents based on user role
      let documents = [];

      if (user.businessRole === "client") {
        // Clients see documents from their projects where they are the client
        const clientProjects = await ctx.db
          .query("projects")
          .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
          .collect();

        const projectIds = clientProjects.map(p => p._id);

        // Get all documents from these projects
        const allDocs = await ctx.db
          .query("projectDocuments")
          .collect();

        documents = allDocs.filter(doc => doc.projectId && projectIds.includes(doc.projectId));
      } else {
        // Non-clients see documents from projects they own or are assigned to
        const ownedProjects = await ctx.db
          .query("projects")
          .withIndex("by_owner", (q: any) => q.eq("ownerId", user.clerkId))
          .collect();

        const assignments = await ctx.db
          .query("projectAssignments")
          .withIndex("by_user", (q: any) => q.eq("userId", user.clerkId))
          .collect();

        const assignedProjectIds = assignments.map(a => a.projectId);
        const allProjectIds = [...ownedProjects.map(p => p._id), ...assignedProjectIds];

        // Get all documents from these projects
        const allDocs = await ctx.db
          .query("projectDocuments")
          .collect();

        documents = allDocs.filter(doc => doc.projectId && allProjectIds.includes(doc.projectId));
      }

      console.log("getBasicDocuments - Found documents:", {
        userId: user.clerkId,
        count: documents.length
      });

      // Step 3: Enrich documents with project information and uploader details
      const basicDocuments = await Promise.all(
        documents.map(async (doc) => {
          let projectTitle = "Unknown Project";
          if (doc.projectId) {
            const project = await ctx.db.get(doc.projectId);
            if (project) {
              projectTitle = project.title;
            }
          }

          // Get uploader information
          let uploaderName = "Unknown";
          if (doc.uploadedBy) {
            const uploader = await ctx.db
              .query("users")
              .filter((q: any) => q.eq(q.field("clerkId"), doc.uploadedBy))
              .first();

            if (uploader) {
              // Show "You" if it's the current user, otherwise show their name
              uploaderName = uploader.clerkId === user.clerkId
                ? "You"
                : uploader.name || uploader.email || "User";
            }
          }

          return {
            _id: doc._id,
            name: doc.name,
            fileUrl: doc.fileUrl,
            fileSize: doc.fileSize,
            fileType: doc.fileType,
            uploadedAt: doc.uploadedAt,
            visibleToClient: doc.visibleToClient,
            uploaderName,
            projectId: doc.projectId, // Include project reference
            projectTitle, // Add project title for better UX
          };
        })
      );

      console.log("getBasicDocuments - Success:", {
        userId: user.clerkId,
        documentsReturned: basicDocuments.length
      });

      return basicDocuments;

    } catch (error) {
      console.error("getBasicDocuments - Error:", {
        error: error instanceof Error ? error.message : String(error)
      });
      // Never throw - always return safe data
      return [];
    }
  }
});

// Get document stats (ultra-simple version)
export const getBasicDocumentStats = query({
  handler: async (ctx) => {
    try {
      console.log("getBasicDocumentStats - Starting");

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("getBasicDocumentStats - No authenticated user, returning default stats");
        return { total: 0, recent: 0, shared: 0 };
      }

      // Step 2: Get user's documents
      const documents = await ctx.db
        .query("projectDocuments")
        .withIndex("by_uploaded_by", (q: any) => q.eq("uploadedBy", user.clerkId))
        .collect();

      // Step 3: Calculate simple stats
      const now = Date.now();
      const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

      const stats = {
        total: documents.length,
        recent: documents.filter(doc => doc.uploadedAt > oneWeekAgo).length,
        shared: documents.filter(doc => doc.visibleToClient).length,
      };

      console.log("getBasicDocumentStats - Success:", {
        userId: user.clerkId,
        stats
      });

      return stats;

    } catch (error) {
      console.error("getBasicDocumentStats - Error:", {
        error: error instanceof Error ? error.message : String(error)
      });
      // Never throw - always return safe data
      return { total: 0, recent: 0, shared: 0 };
    }
  }
});

// Get documents visible to clients (for client portal) - SECURITY FIXED
export const getClientVisibleDocuments = query({
  handler: async (ctx) => {
    try {
      console.log("getClientVisibleDocuments - Starting");

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("getClientVisibleDocuments - No authenticated user, returning empty array");
        return [];
      }

      // Step 2: Get client's projects (SECURITY FIX: Only show docs from client's projects)
      const clientProjects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
        .collect();

      if (clientProjects.length === 0) {
        console.log("getClientVisibleDocuments - No projects found for client");
        return [];
      }

      const projectIds = clientProjects.map(project => project._id);
      console.log("getClientVisibleDocuments - Client has access to projects:", {
        userId: user.clerkId,
        projectCount: projectIds.length
      });

      // Step 3: Get documents that are both visible to clients AND from client's projects
      const allClientVisibleDocs = await ctx.db
        .query("projectDocuments")
        .filter((q: any) => q.eq(q.field("visibleToClient"), true))
        .collect();

      // Filter to only include documents from client's projects
      const userProjectDocuments = allClientVisibleDocs.filter(doc =>
        doc.projectId && projectIds.includes(doc.projectId)
      );

      console.log("getClientVisibleDocuments - Found documents:", {
        userId: user.clerkId,
        totalVisible: allClientVisibleDocs.length,
        filteredToUser: userProjectDocuments.length
      });

      // Step 4: Enrich documents with project information and uploader details
      const visibleDocuments = await Promise.all(
        userProjectDocuments.map(async (doc) => {
          let projectTitle = "Unknown Project";
          if (doc.projectId) {
            const project = await ctx.db.get(doc.projectId);
            if (project) {
              projectTitle = project.title;
            }
          }

          // Get uploader information
          let uploaderName = "Unknown";
          if (doc.uploadedBy) {
            const uploader = await ctx.db
              .query("users")
              .filter((q: any) => q.eq(q.field("clerkId"), doc.uploadedBy))
              .first();

            if (uploader) {
              // Show "You" if it's the current user, otherwise show their name or role
              if (uploader.clerkId === user.clerkId) {
                uploaderName = "You";
              } else if (uploader.businessRole === "agency_owner" || uploader.businessRole === "agency_member") {
                uploaderName = uploader.name || "Agency";
              } else if (uploader.businessRole === "freelancer") {
                uploaderName = uploader.name || "Freelancer";
              } else {
                uploaderName = uploader.name || uploader.email || "User";
              }
            }
          }

          return {
            _id: doc._id,
            name: doc.name,
            fileUrl: doc.fileUrl,
            fileSize: doc.fileSize,
            fileType: doc.fileType,
            uploadedAt: doc.uploadedAt,
            visibleToClient: doc.visibleToClient,
            uploaderName,
            projectId: doc.projectId, // Include project reference for transparency
            projectTitle, // Add project title for better UX
          };
        })
      );

      console.log("getClientVisibleDocuments - Success:", {
        userId: user.clerkId,
        documentsReturned: visibleDocuments.length
      });

      return visibleDocuments;

    } catch (error) {
      console.error("getClientVisibleDocuments - Error:", {
        error: error instanceof Error ? error.message : String(error)
      });
      // Never throw - always return safe data
      return [];
    }
  }
});

// Get client document stats (project-filtered version) - SECURITY FIXED
export const getClientDocumentStats = query({
  handler: async (ctx) => {
    try {
      console.log("getClientDocumentStats - Starting");

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("getClientDocumentStats - No authenticated user, returning default stats");
        return { total: 0, recent: 0, projects: 0 };
      }

      // Step 2: Get client's projects (SECURITY FIX: Same filtering as getClientVisibleDocuments)
      const clientProjects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
        .collect();

      if (clientProjects.length === 0) {
        console.log("getClientDocumentStats - No projects found for client");
        return { total: 0, recent: 0, projects: 0 };
      }

      const projectIds = clientProjects.map(project => project._id);

      // Step 3: Get client-visible documents from user's projects only
      const allClientVisibleDocs = await ctx.db
        .query("projectDocuments")
        .filter((q: any) => q.eq(q.field("visibleToClient"), true))
        .collect();

      // Filter to only include documents from client's projects
      const userProjectDocuments = allClientVisibleDocs.filter(doc =>
        doc.projectId && projectIds.includes(doc.projectId)
      );

      // Step 4: Calculate stats from filtered documents
      const now = Date.now();
      const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

      const stats = {
        total: userProjectDocuments.length,
        recent: userProjectDocuments.filter(doc => doc.uploadedAt > oneWeekAgo).length,
        projects: clientProjects.length, // Number of projects client has access to
      };

      console.log("getClientDocumentStats - Success:", {
        userId: user.clerkId,
        stats,
        totalVisibleDocs: allClientVisibleDocs.length,
        filteredToDocs: userProjectDocuments.length
      });

      return stats;

    } catch (error) {
      console.error("getClientDocumentStats - Error:", {
        error: error instanceof Error ? error.message : String(error)
      });
      // Never throw - always return safe data
      return { total: 0, recent: 0, projects: 0 };
    }
  }
});

// Delete document with storage cleanup - SECURITY FIXED
export const deleteDocumentV2 = mutation({
  args: {
    documentId: v.id("projectDocuments")
  },
  handler: async (ctx, args) => {
    try {
      console.log("deleteDocumentV2 - Starting deletion:", args.documentId);

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("deleteDocumentV2 - Authentication failed");
        throw new ConvexError("Authentication required");
      }

      // Step 2: Get document
      const document = await ctx.db.get(args.documentId);
      if (!document) {
        console.log("deleteDocumentV2 - Document not found");
        throw new ConvexError("Document not found");
      }

      // Step 3: Check ownership (simple check)
      if (document.uploadedBy !== user.clerkId) {
        console.log("deleteDocumentV2 - User not owner:", {
          documentOwner: document.uploadedBy,
          currentUser: user.clerkId
        });
        throw new ConvexError("You can only delete documents you uploaded");
      }

      // Step 4: SECURITY FIX - Delete file from storage first
      try {
        // Extract file ID from the fileUrl or use stored fileId
        const fileId = await getFileIdFromDocument(document);
        if (fileId) {
          await ctx.storage.delete(fileId);
          console.log("deleteDocumentV2 - File deleted from storage:", fileId);
        } else {
          console.log("deleteDocumentV2 - No file ID found, skipping storage cleanup");
        }
      } catch (storageError) {
        console.error("deleteDocumentV2 - Storage deletion failed:", {
          error: storageError instanceof Error ? storageError.message : String(storageError),
          documentId: args.documentId
        });
        // Continue with database deletion even if storage deletion fails
        // to avoid orphaned database records
      }

      // Step 5: Delete document record from database
      await ctx.db.delete(args.documentId);

      console.log("deleteDocumentV2 - Success:", {
        documentId: args.documentId,
        userId: user.clerkId
      });

      return { success: true };

    } catch (error) {
      console.error("deleteDocumentV2 - Error:", {
        error: error instanceof Error ? error.message : String(error),
        documentId: args.documentId
      });
      throw error instanceof ConvexError ? error : new ConvexError("Failed to delete document");
    }
  }
});

// Helper function to extract file ID for storage deletion
async function getFileIdFromDocument(document: any): Promise<string | null> {
  try {
    // If document has a fileId field (new uploads), use it
    if (document.fileId) {
      return document.fileId;
    }

    // If no fileId, try to extract from fileUrl (legacy approach)
    if (document.fileUrl) {
      // Convex storage URLs typically contain the file ID
      // Format: https://[deployment].convex.cloud/api/storage/[fileId]
      const urlParts = document.fileUrl.split('/');
      const lastPart = urlParts[urlParts.length - 1];
      if (lastPart && lastPart.length > 10) { // Basic validation
        return lastPart;
      }
    }

    console.log("getFileIdFromDocument - Could not extract file ID from document");
    return null;
  } catch (error) {
    console.error("getFileIdFromDocument - Error:", error);
    return null;
  }
}