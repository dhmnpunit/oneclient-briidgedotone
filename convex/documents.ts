import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { ConvexError } from "convex/values";

// Helper function to get current user from auth context (safe version with auth timing debug)
async function getCurrentUser(ctx: any) {
  try {
    // Debug logging for authentication state as recommended by Convex docs
    const identity = await ctx.auth.getUserIdentity();
    console.log("getCurrentUser - server identity:", identity ? "authenticated" : "null");

    // Handle authentication timing race condition
    if (!identity) {
      console.log("getCurrentUser - No authentication identity found, returning null");
      return null;
    }

    // Validate identity structure
    if (!identity.subject) {
      console.log("getCurrentUser - Identity missing subject field:", identity);
      return null;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) {
      console.log("getCurrentUser - No user found for clerkId:", identity.subject);
    } else {
      console.log("getCurrentUser - User found:", {
        clerkId: user.clerkId,
        businessRole: user.businessRole,
        customAgencyId: user.customAgencyId
      });
    }

    return user;
  } catch (error) {
    console.error("Error in getCurrentUser:", {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    return null;
  }
}

// Helper function to check if user can access project documents
async function canAccessProject(ctx: any, projectId: string, userId: string, userRole: string) {
  const project = await ctx.db.get(projectId);
  if (!project) {
    return false;
  }

  // Agency owners and members can access agency projects
  if (userRole === "agency_owner" || userRole === "agency_member") {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", userId))
      .first();

    if (user?.customAgencyId === project.agencyId) {
      return true;
    }
  }

  // Freelancers can access their own projects
  if (userRole === "freelancer" && project.createdBy === userId) {
    return true;
  }

  // Clients can access their assigned projects
  if (userRole === "client" && project.clientId === userId) {
    return true;
  }

  return false;
}

// Get upload URL for file uploads
export const generateUploadUrl = mutation(async (ctx) => {
  const user = await getCurrentUser(ctx);
  if (!user) {
    throw new ConvexError("Authentication required");
  }
  return await ctx.storage.generateUploadUrl();
});

// Upload a document
export const uploadDocument = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.string(),
    fileId: v.string(), // Convex file storage ID
    fileSize: v.number(),
    fileType: v.string(),
    visibleToClient: v.optional(v.boolean()),
    tags: v.optional(v.array(v.string()))
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new ConvexError("Authentication required");
    }

    // Check if user can upload to this project
    const hasAccess = await canAccessProject(ctx, args.projectId, user.clerkId, user.businessRole || "");
    if (!hasAccess) {
      throw new ConvexError("You don't have permission to upload to this project");
    }

    // Get file URL from storage
    const fileUrl = await ctx.storage.getUrl(args.fileId);
    if (!fileUrl) {
      throw new ConvexError("Failed to get file URL");
    }

    // Create document record
    const documentId = await ctx.db.insert("projectDocuments", {
      projectId: args.projectId,
      name: args.name,
      fileUrl: fileUrl,
      fileSize: args.fileSize,
      fileType: args.fileType,
      uploadedBy: user.clerkId,
      uploadedAt: Date.now(),
      visibleToClient: args.visibleToClient ?? false,
      tags: args.tags
    });

    return documentId;
  }
});

// Get documents for a specific project - Enterprise-grade error recovery
export const getDocumentsByProject = query({
  args: {
    projectId: v.id("projects")
  },
  handler: async (ctx, args) => {
    try {
      // Phase 1: Authentication Validation
      const user = await getCurrentUser(ctx);
      if (!user) {
        console.log("getDocumentsByProject - No authenticated user found");
        throw new ConvexError("Authentication required");
      }

      // Phase 2: Project Access Validation
      let hasAccess = false;
      try {
        hasAccess = await canAccessProject(ctx, args.projectId, user.clerkId, user.businessRole || "");
      } catch (accessError) {
        console.error("getDocumentsByProject - Error checking project access:", {
          projectId: args.projectId,
          userId: user.clerkId,
          error: accessError instanceof Error ? accessError.message : String(accessError)
        });
        throw new ConvexError("Error verifying project access");
      }

      if (!hasAccess) {
        console.warn("getDocumentsByProject - Access denied:", {
          projectId: args.projectId,
          userId: user.clerkId,
          userRole: user.businessRole
        });
        throw new ConvexError("You don't have permission to view documents for this project");
      }

      // Phase 3: Safe Document Retrieval
      let documents: any[] = [];

      try {
        if (user.businessRole === "client") {
          documents = await ctx.db
            .query("projectDocuments")
            .withIndex("by_client_visible", (q: any) =>
              q.eq("projectId", args.projectId).eq("visibleToClient", true))
            .collect();
        } else {
          documents = await ctx.db
            .query("projectDocuments")
            .withIndex("by_project", (q: any) => q.eq("projectId", args.projectId))
            .collect();
        }
      } catch (queryError) {
        console.error("getDocumentsByProject - Error querying documents:", {
          projectId: args.projectId,
          userRole: user.businessRole,
          error: queryError instanceof Error ? queryError.message : String(queryError)
        });
        throw new ConvexError("Error retrieving project documents");
      }

      // Phase 4: Safe Document Enrichment (Sequential to avoid Promise.all failures)
      const enrichedDocuments: any[] = [];

      for (const doc of documents) {
        try {
          if (!doc?._id) {
            console.warn("getDocumentsByProject - Invalid document found:", doc);
            continue;
          }

          // Safe uploader enrichment
          let uploaderName = "Unknown User";
          let uploaderAvatar = undefined;

          if (doc.uploadedBy && typeof doc.uploadedBy === 'string') {
            try {
              const uploader = await ctx.db
                .query("users")
                .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", doc.uploadedBy))
                .first();

              if (uploader) {
                uploaderName = uploader.name || "Unknown User";
                uploaderAvatar = uploader.avatar;
              } else {
                console.warn("getDocumentsByProject - Uploader not found:", {
                  docId: doc._id,
                  uploadedBy: doc.uploadedBy
                });
              }
            } catch (uploaderError) {
              console.warn("getDocumentsByProject - Error fetching uploader:", {
                docId: doc._id,
                uploadedBy: doc.uploadedBy,
                error: uploaderError instanceof Error ? uploaderError.message : String(uploaderError)
              });
            }
          } else if (doc.uploadedBy) {
            console.warn("getDocumentsByProject - Invalid uploadedBy field:", {
              docId: doc._id,
              uploadedBy: doc.uploadedBy,
              type: typeof doc.uploadedBy
            });
          }

          enrichedDocuments.push({
            ...doc,
            uploaderName,
            uploaderAvatar
          });

        } catch (docEnrichError) {
          console.error("getDocumentsByProject - Error enriching document:", {
            docId: doc?._id || 'unknown',
            error: docEnrichError instanceof Error ? docEnrichError.message : String(docEnrichError)
          });

          // Include document with fallback values rather than skipping
          enrichedDocuments.push({
            ...doc,
            uploaderName: "Unknown User",
            uploaderAvatar: undefined
          });
        }
      }

      console.log("getDocumentsByProject - Successfully processed:", {
        projectId: args.projectId,
        userRole: user.businessRole,
        userId: user.clerkId,
        totalDocuments: documents.length,
        enrichedDocuments: enrichedDocuments.length
      });

      return enrichedDocuments;

    } catch (globalError) {
      console.error("getDocumentsByProject - Global error occurred:", {
        projectId: args.projectId,
        error: globalError instanceof Error ? globalError.message : String(globalError),
        stack: globalError instanceof Error ? globalError.stack : undefined
      });

      // For this function, we re-throw ConvexErrors as they contain proper client messages
      if (globalError instanceof ConvexError) {
        throw globalError;
      }

      // For other errors, throw a generic ConvexError to prevent exposing internal details
      throw new ConvexError("An unexpected error occurred while retrieving project documents");
    }
  }
});

// Get all documents for current user (grouped by project) - Enterprise-grade error recovery
export const getDocumentsForUser = query({
  handler: async (ctx) => {
    try {
      // Phase 1: Authentication and User Validation
      const user = await getCurrentUser(ctx);
      if (!user) {
        console.log("getDocumentsForUser - No authenticated user found, returning empty array");
        return [];
      }

      // Enhanced user validation with detailed logging
      if (!user.businessRole || !user.clerkId) {
        console.error("getDocumentsForUser - User missing critical fields:", {
          userId: user._id,
          clerkId: user.clerkId,
          businessRole: user.businessRole,
          hasName: !!user.name
        });
        return [];
      }

      // Phase 2: Safe Project Retrieval
      let projects: any[] = [];

      try {
        if (user.businessRole === "agency_owner" || user.businessRole === "agency_member") {
          if (!user.customAgencyId) {
            console.log("getDocumentsForUser - Agency user missing customAgencyId:", user.clerkId);
            return [];
          }

          projects = await ctx.db
            .query("projects")
            .withIndex("by_agency", (q: any) => q.eq("agencyId", user.customAgencyId))
            .collect();

        } else if (user.businessRole === "freelancer") {
          projects = await ctx.db
            .query("projects")
            .withIndex("by_owner", (q: any) => q.eq("ownerId", user.clerkId))
            .collect();

        } else if (user.businessRole === "client") {
          projects = await ctx.db
            .query("projects")
            .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
            .collect();
        }

        console.log("getDocumentsForUser - Retrieved projects:", {
          userRole: user.businessRole,
          projectCount: projects.length,
          userId: user.clerkId
        });
      } catch (projectError) {
        console.error("getDocumentsForUser - Error retrieving projects:", {
          error: projectError instanceof Error ? projectError.message : String(projectError),
          userRole: user.businessRole,
          userId: user.clerkId
        });
        return [];
      }

      // Phase 3: Safe Document Processing (Sequential to avoid Promise.all failures)
      const projectsWithDocuments: any[] = [];

      for (const project of projects) {
        try {
          if (!project?._id) {
            console.warn("getDocumentsForUser - Invalid project found:", project);
            continue;
          }

          // Safe document retrieval
          let documents: any[] = [];
          try {
            if (user.businessRole === "client") {
              documents = await ctx.db
                .query("projectDocuments")
                .withIndex("by_client_visible", (q: any) =>
                  q.eq("projectId", project._id).eq("visibleToClient", true))
                .collect();
            } else {
              documents = await ctx.db
                .query("projectDocuments")
                .withIndex("by_project", (q: any) => q.eq("projectId", project._id))
                .collect();
            }
          } catch (docQueryError) {
            console.error("getDocumentsForUser - Error querying documents for project:", {
              projectId: project._id,
              projectTitle: project.title,
              error: docQueryError instanceof Error ? docQueryError.message : String(docQueryError)
            });
            continue; // Skip this project but continue with others
          }

          // Phase 4: Safe Document Enrichment (Sequential processing)
          const enrichedDocuments: any[] = [];

          for (const doc of documents) {
            try {
              // Validate document structure
              if (!doc?._id) {
                console.warn("getDocumentsForUser - Invalid document found:", doc);
                continue;
              }

              // Safe uploader enrichment
              let uploaderName = "Unknown User";
              let uploaderAvatar = undefined;

              if (doc.uploadedBy && typeof doc.uploadedBy === 'string') {
                try {
                  const uploader = await ctx.db
                    .query("users")
                    .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", doc.uploadedBy))
                    .first();

                  if (uploader) {
                    uploaderName = uploader.name || "Unknown User";
                    uploaderAvatar = uploader.avatar;
                  }
                } catch (uploaderError) {
                  console.warn("getDocumentsForUser - Error fetching uploader for document:", {
                    docId: doc._id,
                    uploadedBy: doc.uploadedBy,
                    error: uploaderError instanceof Error ? uploaderError.message : String(uploaderError)
                  });
                  // Continue with fallback values
                }
              } else if (doc.uploadedBy) {
                console.warn("getDocumentsForUser - Invalid uploadedBy field:", {
                  docId: doc._id,
                  uploadedBy: doc.uploadedBy,
                  type: typeof doc.uploadedBy
                });
              }

              enrichedDocuments.push({
                ...doc,
                uploaderName,
                uploaderAvatar
              });

            } catch (docEnrichError) {
              console.error("getDocumentsForUser - Error enriching document:", {
                docId: doc?._id || 'unknown',
                error: docEnrichError instanceof Error ? docEnrichError.message : String(docEnrichError)
              });

              // Include document with safe fallback values rather than skipping
              enrichedDocuments.push({
                ...doc,
                uploaderName: "Unknown User",
                uploaderAvatar: undefined
              });
            }
          }

          // Only include projects that have documents
          if (enrichedDocuments.length > 0) {
            projectsWithDocuments.push({
              project,
              documents: enrichedDocuments
            });
          }

        } catch (projectProcessError) {
          console.error("getDocumentsForUser - Error processing project:", {
            projectId: project?._id || 'unknown',
            projectTitle: project?.title || 'unknown',
            error: projectProcessError instanceof Error ? projectProcessError.message : String(projectProcessError)
          });
          // Continue with next project
        }
      }

      console.log("getDocumentsForUser - Successfully processed:", {
        userRole: user.businessRole,
        userId: user.clerkId,
        totalProjects: projects.length,
        projectsWithDocuments: projectsWithDocuments.length,
        totalDocuments: projectsWithDocuments.reduce((sum, p) => sum + p.documents.length, 0)
      });

      return projectsWithDocuments;

    } catch (globalError) {
      console.error("getDocumentsForUser - Global error occurred:", {
        error: globalError instanceof Error ? globalError.message : String(globalError),
        stack: globalError instanceof Error ? globalError.stack : undefined
      });

      // Return empty array instead of throwing to prevent client-side crashes
      return [];
    }
  }
});

// Delete a document
export const deleteDocument = mutation({
  args: {
    documentId: v.id("projectDocuments")
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new ConvexError("Authentication required");
    }

    const document = await ctx.db.get(args.documentId);
    if (!document) {
      throw new ConvexError("Document not found");
    }

    // Check permissions - user must be uploader or have project access
    const hasAccess = document.projectId ? await canAccessProject(ctx, document.projectId, user.clerkId, user.businessRole || "") : false;
    const isUploader = document.uploadedBy === user.clerkId;

    if (!hasAccess && !isUploader) {
      throw new ConvexError("You don't have permission to delete this document");
    }

    // Clients cannot delete documents
    if (user.businessRole === "client") {
      throw new ConvexError("Clients cannot delete documents");
    }

    // Delete the document record
    await ctx.db.delete(args.documentId);

    // TODO: Also delete from file storage
    // await ctx.storage.delete(document.fileId);

    return { success: true };
  }
});

// Update document visibility to client
export const updateDocumentVisibility = mutation({
  args: {
    documentId: v.id("projectDocuments"),
    visibleToClient: v.boolean()
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new ConvexError("Authentication required");
    }

    const document = await ctx.db.get(args.documentId);
    if (!document) {
      throw new ConvexError("Document not found");
    }

    // Check permissions - if no projectId, only allow uploader and owner roles
    const hasAccess = document.projectId ? await canAccessProject(ctx, document.projectId, user.clerkId, user.businessRole || "") : false;
    const isUploader = document.uploadedBy === user.clerkId;

    if (!hasAccess && !isUploader) {
      throw new ConvexError("You don't have permission to modify this document");
    }

    // Clients cannot modify visibility
    if (user.businessRole === "client") {
      throw new ConvexError("Clients cannot modify document visibility");
    }

    await ctx.db.patch(args.documentId, {
      visibleToClient: args.visibleToClient
    });

    return { success: true };
  }
});

// Get document stats for dashboard - Enterprise-grade error recovery
export const getDocumentStats = query({
  handler: async (ctx) => {
    const defaultStats = {
      total: 0,
      recent: 0,
      shared: 0,
      projects: 0
    };

    try {
      // Phase 1: Authentication and User Validation
      const user = await getCurrentUser(ctx);
      if (!user) {
        console.log("getDocumentStats - No authenticated user found, returning default stats");
        return defaultStats;
      }

      // Enhanced user validation
      if (!user.businessRole || !user.clerkId) {
        console.error("getDocumentStats - User missing critical fields:", {
          userId: user._id,
          clerkId: user.clerkId,
          businessRole: user.businessRole
        });
        return defaultStats;
      }

      // Phase 2: Safe Project Retrieval
      let projects: any[] = [];

      try {
        if (user.businessRole === "agency_owner" || user.businessRole === "agency_member") {
          if (!user.customAgencyId) {
            console.log("getDocumentStats - Agency user missing customAgencyId:", user.clerkId);
            return defaultStats;
          }

          projects = await ctx.db
            .query("projects")
            .withIndex("by_agency", (q: any) => q.eq("agencyId", user.customAgencyId))
            .collect();

        } else if (user.businessRole === "freelancer") {
          projects = await ctx.db
            .query("projects")
            .withIndex("by_owner", (q: any) => q.eq("ownerId", user.clerkId))
            .collect();

        } else if (user.businessRole === "client") {
          projects = await ctx.db
            .query("projects")
            .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
            .collect();
        }
      } catch (projectError) {
        console.error("getDocumentStats - Error retrieving projects:", {
          error: projectError instanceof Error ? projectError.message : String(projectError),
          userRole: user.businessRole,
          userId: user.clerkId
        });
        return defaultStats;
      }

      // Phase 3: Safe Document Collection
      const allDocuments: any[] = [];
      let failedProjectCount = 0;

      for (const project of projects) {
        try {
          if (!project?._id) {
            console.warn("getDocumentStats - Invalid project found:", project);
            continue;
          }

          let documents: any[] = [];

          try {
            if (user.businessRole === "client") {
              documents = await ctx.db
                .query("projectDocuments")
                .withIndex("by_client_visible", (q: any) =>
                  q.eq("projectId", project._id).eq("visibleToClient", true))
                .collect();
            } else {
              documents = await ctx.db
                .query("projectDocuments")
                .withIndex("by_project", (q: any) => q.eq("projectId", project._id))
                .collect();
            }

            // Validate documents before adding
            const validDocuments = documents.filter(doc => doc && doc._id && typeof doc.uploadedAt === 'number');
            if (validDocuments.length !== documents.length) {
              console.warn("getDocumentStats - Found invalid documents in project:", {
                projectId: project._id,
                total: documents.length,
                valid: validDocuments.length
              });
            }

            allDocuments.push(...validDocuments);

          } catch (docQueryError) {
            console.error("getDocumentStats - Error querying documents for project:", {
              projectId: project._id,
              error: docQueryError instanceof Error ? docQueryError.message : String(docQueryError)
            });
            failedProjectCount++;
            // Continue with other projects
          }
        } catch (projectProcessError) {
          console.error("getDocumentStats - Error processing project:", {
            projectId: project?._id || 'unknown',
            error: projectProcessError instanceof Error ? projectProcessError.message : String(projectProcessError)
          });
          failedProjectCount++;
        }
      }

      // Phase 4: Safe Statistics Calculation
      try {
        const now = Date.now();
        const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

        const stats = {
          total: allDocuments.length,
          recent: allDocuments.filter(doc => {
            try {
              return doc.uploadedAt && doc.uploadedAt > oneWeekAgo;
            } catch {
              return false;
            }
          }).length,
          shared: allDocuments.filter(doc => {
            try {
              return doc.visibleToClient === true;
            } catch {
              return false;
            }
          }).length,
          projects: projects.length
        };

        console.log("getDocumentStats - Successfully calculated:", {
          userRole: user.businessRole,
          userId: user.clerkId,
          stats,
          failedProjectCount,
          processedDocuments: allDocuments.length
        });

        return stats;

      } catch (calculationError) {
        console.error("getDocumentStats - Error calculating statistics:", {
          error: calculationError instanceof Error ? calculationError.message : String(calculationError),
          documentCount: allDocuments.length
        });
        return defaultStats;
      }

    } catch (globalError) {
      console.error("getDocumentStats - Global error occurred:", {
        error: globalError instanceof Error ? globalError.message : String(globalError),
        stack: globalError instanceof Error ? globalError.stack : undefined
      });
      return defaultStats;
    }
  }
});