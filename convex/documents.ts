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

// Get documents for a specific project
export const getDocumentsByProject = query({
  args: {
    projectId: v.id("projects")
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new ConvexError("Authentication required");
    }

    // Check if user can access this project
    const hasAccess = await canAccessProject(ctx, args.projectId, user.clerkId, user.businessRole || "");
    if (!hasAccess) {
      throw new ConvexError("You don't have permission to view documents for this project");
    }

    // Get documents based on user role
    let documents;
    if (user.businessRole === "client") {
      // Clients only see documents marked as visible to them
      documents = await ctx.db
        .query("projectDocuments")
        .withIndex("by_client_visible", (q: any) =>
          q.eq("projectId", args.projectId).eq("visibleToClient", true))
        .collect();
    } else {
      // Agency members, owners, and freelancers see all documents
      documents = await ctx.db
        .query("projectDocuments")
        .withIndex("by_project", (q: any) => q.eq("projectId", args.projectId))
        .collect();
    }

    // Enrich with uploader information
    const enrichedDocuments = await Promise.all(
      documents.map(async (doc) => {
        try {
          // Check if uploadedBy is valid before querying
          if (!doc.uploadedBy || typeof doc.uploadedBy !== 'string') {
            console.log("Document has invalid uploadedBy field:", { docId: doc._id, uploadedBy: doc.uploadedBy });
            return {
              ...doc,
              uploaderName: "Unknown User",
              uploaderAvatar: undefined
            };
          }

          const uploader = await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", doc.uploadedBy))
            .first();

          return {
            ...doc,
            uploaderName: uploader?.name || "Unknown User",
            uploaderAvatar: uploader?.avatar
          };
        } catch (error) {
          console.error("Error enriching document with uploader info:", {
            docId: doc._id,
            uploadedBy: doc.uploadedBy,
            error: error instanceof Error ? error.message : String(error)
          });
          // Return document with safe fallback values
          return {
            ...doc,
            uploaderName: "Unknown User",
            uploaderAvatar: undefined
          };
        }
      })
    );

    return enrichedDocuments;
  }
});

// Get all documents for current user (grouped by project)
export const getDocumentsForUser = query({
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      return [];
    }

    // Validate required user fields
    if (!user.businessRole || !user.clerkId) {
      console.log("User missing required fields:", { businessRole: user.businessRole, clerkId: user.clerkId });
      return [];
    }

    // Get projects user has access to
    let projects: any[] = [];

    if (user.businessRole === "agency_owner" || user.businessRole === "agency_member") {
      // Check if user has customAgencyId before querying
      if (!user.customAgencyId) {
        console.log("Agency user missing customAgencyId:", user.clerkId);
        return [];
      }
      // Get agency projects using proper index
      projects = await ctx.db
        .query("projects")
        .withIndex("by_agency", (q: any) => q.eq("agencyId", user.customAgencyId))
        .collect();
    } else if (user.businessRole === "freelancer") {
      // Get freelancer's projects using proper index and correct field
      projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q: any) => q.eq("ownerId", user.clerkId))
        .collect();
    } else if (user.businessRole === "client") {
      // Get client's projects
      projects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
        .collect();
    }

    // Get documents for each project
    const projectsWithDocuments = await Promise.all(
      projects.map(async (project) => {
        let documents;

        if (user.businessRole === "client") {
          // Clients only see visible documents
          documents = await ctx.db
            .query("projectDocuments")
            .withIndex("by_client_visible", (q: any) =>
              q.eq("projectId", project._id).eq("visibleToClient", true))
            .collect();
        } else {
          // Others see all documents
          documents = await ctx.db
            .query("projectDocuments")
            .withIndex("by_project", (q: any) => q.eq("projectId", project._id))
            .collect();
        }

        // Enrich documents with uploader info
        const enrichedDocuments = await Promise.all(
          documents.map(async (doc) => {
            try {
              // Check if uploadedBy is valid before querying
              if (!doc.uploadedBy || typeof doc.uploadedBy !== 'string') {
                console.log("Document has invalid uploadedBy field:", { docId: doc._id, uploadedBy: doc.uploadedBy });
                return {
                  ...doc,
                  uploaderName: "Unknown User",
                  uploaderAvatar: undefined
                };
              }

              const uploader = await ctx.db
                .query("users")
                .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", doc.uploadedBy))
                .first();

              return {
                ...doc,
                uploaderName: uploader?.name || "Unknown User",
                uploaderAvatar: uploader?.avatar
              };
            } catch (error) {
              console.error("Error enriching document with uploader info:", {
                docId: doc._id,
                uploadedBy: doc.uploadedBy,
                error: error instanceof Error ? error.message : String(error)
              });
              // Return document with safe fallback values
              return {
                ...doc,
                uploaderName: "Unknown User",
                uploaderAvatar: undefined
              };
            }
          })
        );

        return {
          project,
          documents: enrichedDocuments
        };
      })
    );

    // Filter out projects with no documents (optional)
    return projectsWithDocuments.filter(p => p.documents.length > 0);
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
    const hasAccess = await canAccessProject(ctx, document.projectId, user.clerkId, user.businessRole || "");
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

    // Check permissions
    const hasAccess = await canAccessProject(ctx, document.projectId, user.clerkId, user.businessRole || "");
    if (!hasAccess) {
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

// Get document stats for dashboard
export const getDocumentStats = query({
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      return {
        total: 0,
        recent: 0,
        shared: 0,
        projects: 0
      };
    }

    // Validate required user fields
    if (!user.businessRole || !user.clerkId) {
      console.log("getDocumentStats - User missing required fields:", { businessRole: user.businessRole, clerkId: user.clerkId });
      return {
        total: 0,
        recent: 0,
        shared: 0,
        projects: 0
      };
    }

    // Get projects user has access to (duplicated logic from getDocumentsForUser)
    let projects: any[] = [];

    if (user.businessRole === "agency_owner" || user.businessRole === "agency_member") {
      // Check if user has customAgencyId before querying
      if (!user.customAgencyId) {
        console.log("getDocumentStats - Agency user missing customAgencyId:", user.clerkId);
        return {
          total: 0,
          recent: 0,
          shared: 0,
          projects: 0
        };
      }
      // Get agency projects using proper index
      projects = await ctx.db
        .query("projects")
        .withIndex("by_agency", (q: any) => q.eq("agencyId", user.customAgencyId))
        .collect();
    } else if (user.businessRole === "freelancer") {
      // Get freelancer's projects using proper index and correct field
      projects = await ctx.db
        .query("projects")
        .withIndex("by_owner", (q: any) => q.eq("ownerId", user.clerkId))
        .collect();
    } else if (user.businessRole === "client") {
      // Get client's projects
      projects = await ctx.db
        .query("projects")
        .withIndex("by_client", (q: any) => q.eq("clientId", user.clerkId))
        .collect();
    }

    // Get all documents from these projects
    const allDocuments = [];
    for (const project of projects) {
      let documents;
      if (user.businessRole === "client") {
        // Clients only see visible documents
        documents = await ctx.db
          .query("projectDocuments")
          .withIndex("by_client_visible", (q: any) =>
            q.eq("projectId", project._id).eq("visibleToClient", true))
          .collect();
      } else {
        // Others see all documents
        documents = await ctx.db
          .query("projectDocuments")
          .withIndex("by_project", (q: any) => q.eq("projectId", project._id))
          .collect();
      }
      allDocuments.push(...documents);
    }

    const now = Date.now();
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

    return {
      total: allDocuments.length,
      recent: allDocuments.filter(doc => doc.uploadedAt > oneWeekAgo).length,
      shared: allDocuments.filter(doc => doc.visibleToClient).length,
      projects: projects.length
    };
  }
});