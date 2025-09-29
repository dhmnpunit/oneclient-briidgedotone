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

// Upload a document (basic version)
export const uploadDocumentV2 = mutation({
  args: {
    name: v.string(),
    fileId: v.string(), // Convex file storage ID
    fileSize: v.number(),
    fileType: v.string(),
    projectId: v.optional(v.id("projects")),
    visibleToClient: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    try {
      console.log("uploadDocumentV2 - Starting upload:", {
        name: args.name,
        fileType: args.fileType,
        fileSize: args.fileSize
      });

      // Step 1: Authenticate user
      const user = await getSimpleCurrentUser(ctx);
      if (!user) {
        console.log("uploadDocumentV2 - Authentication failed");
        throw new ConvexError("Authentication required");
      }

      // Step 2: Get file URL from storage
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

      // Step 3: Create document record
      const documentId = await ctx.db.insert("projectDocuments", {
        projectId: args.projectId, // Now properly optional in schema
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
        fileName: args.name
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

      // Step 2: Get documents uploaded by this user (simple approach)
      const documents = await ctx.db
        .query("projectDocuments")
        .withIndex("by_uploaded_by", (q: any) => q.eq("uploadedBy", user.clerkId))
        .collect();

      console.log("getBasicDocuments - Found documents:", {
        userId: user.clerkId,
        count: documents.length
      });

      // Step 3: Return documents with basic info (no complex lookups)
      const basicDocuments = documents.map(doc => ({
        _id: doc._id,
        name: doc.name,
        fileUrl: doc.fileUrl,
        fileSize: doc.fileSize,
        fileType: doc.fileType,
        uploadedAt: doc.uploadedAt,
        visibleToClient: doc.visibleToClient,
        uploaderName: user.name || "You",
      }));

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

// Get documents visible to clients (for client portal)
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

      // Step 2: Get documents marked as visible to clients
      const documents = await ctx.db
        .query("projectDocuments")
        .withIndex("by_client_visible", (q: any) => q.eq("visibleToClient", true))
        .collect();

      console.log("getClientVisibleDocuments - Found documents:", {
        userId: user.clerkId,
        count: documents.length
      });

      // Step 3: Return documents with basic info (no complex lookups)
      const visibleDocuments = documents.map(doc => ({
        _id: doc._id,
        name: doc.name,
        fileUrl: doc.fileUrl,
        fileSize: doc.fileSize,
        fileType: doc.fileType,
        uploadedAt: doc.uploadedAt,
        visibleToClient: doc.visibleToClient,
        uploaderName: "Agency", // Simple label for client view
      }));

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

// Get client document stats (ultra-simple version)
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

      // Step 2: Get client-visible documents
      const documents = await ctx.db
        .query("projectDocuments")
        .withIndex("by_client_visible", (q: any) => q.eq("visibleToClient", true))
        .collect();

      // Step 3: Calculate simple stats
      const now = Date.now();
      const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

      const stats = {
        total: documents.length,
        recent: documents.filter(doc => doc.uploadedAt > oneWeekAgo).length,
        projects: 0, // Simplified for now since V2 doesn't track projects
      };

      console.log("getClientDocumentStats - Success:", {
        userId: user.clerkId,
        stats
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

// Delete document (ultra-simple version)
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

      // Step 4: Delete document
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