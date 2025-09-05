import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { ConvexError } from "convex/values";

// Helper function to get current user from auth context
async function getCurrentUser(ctx: any) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError("Not authenticated");
  }
  
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", identity.subject))
    .first();
    
  if (!user) {
    throw new ConvexError("User not found in database");
  }
  
  return user;
}

// Basic query functions
export const getInvoicesForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get user to determine role-based access
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.userId))
      .first();

    if (!user) {
      // Return empty array if user not found (for testing purposes)
      return [];
    }

    let invoices;

    // Role-based data access
    if (user.businessRole === "agency_owner") {
      // Agency owner sees all agency invoices
      invoices = await ctx.db
        .query("invoices")
        .withIndex("by_agency", (q) => q.eq("agencyId", user.agencyId))
        .collect();
    } else if (user.businessRole === "client") {
      // Client sees only their invoices
      invoices = await ctx.db
        .query("invoices")
        .withIndex("by_client", (q) => q.eq("clientId", user.clerkId))
        .collect();
    } else {
      // Freelancer or agency member sees only invoices they created
      invoices = await ctx.db
        .query("invoices")
        .withIndex("by_creator", (q) => q.eq("createdBy", user.clerkId))
        .collect();
    }

    // Fetch items for each invoice
    const invoicesWithItems = await Promise.all(
      invoices.map(async (invoice) => {
        const items = await ctx.db
          .query("invoiceItems")
          .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
          .collect();
        return { ...invoice, items };
      })
    );

    return invoicesWithItems;
  },
});

export const getInvoiceById = query({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) {
      throw new Error("Invoice not found");
    }

    // Get invoice items
    const items = await ctx.db
      .query("invoiceItems")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", args.invoiceId))
      .collect();

    return { ...invoice, items };
  },
});

// Basic creation mutation
export const createInvoice = mutation({
  args: {
    clientId: v.string(),
    projectId: v.optional(v.id("projects")),
    items: v.array(v.object({
      description: v.string(),
      quantity: v.number(),
      unitPrice: v.number(),
    })),
    dueDate: v.number(),
    taxRate: v.optional(v.number()),
    notes: v.optional(v.string()),
    // Company info (optional, will use user defaults if not provided)
    companyName: v.optional(v.string()),
    companyAddress: v.optional(v.string()),
    companyCity: v.optional(v.string()),
    companyState: v.optional(v.string()),
    companyZip: v.optional(v.string()),
    companyEmail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Get current user from auth context
    const currentUser = await getCurrentUser(ctx);
    
    // Calculate totals
    const subtotal = args.items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice), 0);
    const taxAmount = args.taxRate ? subtotal * (args.taxRate / 100) : 0;
    const total = subtotal + taxAmount;

    // Generate simple invoice number (timestamp-based for now)
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Date.now()}`;

    const now = Date.now();

    // Create invoice
    const invoiceId = await ctx.db.insert("invoices", {
      number: invoiceNumber,
      clientId: args.clientId,
      projectId: args.projectId,
      createdBy: currentUser.clerkId,
      agencyId: currentUser.agencyId,
      status: "draft",
      issueDate: now,
      dueDate: args.dueDate,
      subtotal,
      taxRate: args.taxRate,
      taxAmount,
      total,
      currency: "USD",
      notes: args.notes,
      // Company info (use provided or fall back to user defaults)
      companyName: args.companyName || currentUser.company || currentUser.name,
      companyAddress: args.companyAddress || currentUser.address,
      companyCity: args.companyCity || currentUser.city,
      companyState: args.companyState || currentUser.state,
      companyZip: args.companyZip || currentUser.zip,
      companyEmail: args.companyEmail || currentUser.email,
      createdAt: now,
      updatedAt: now,
    });

    // Create invoice items
    for (const [index, item] of args.items.entries()) {
      await ctx.db.insert("invoiceItems", {
        invoiceId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalAmount: item.quantity * item.unitPrice,
        order: index,
        createdAt: now,
      });
    }

    return invoiceId;
  },
});

// Basic update mutations
export const updateInvoiceStatus = mutation({
  args: {
    invoiceId: v.id("invoices"),
    status: v.union(
      v.literal("draft"),
      v.literal("sent"),
      v.literal("paid"),
      v.literal("overdue"),
      v.literal("canceled")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.invoiceId, {
      status: args.status,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

// Get all invoices (for testing purposes)
export const getAllInvoices = query({
  handler: async (ctx) => {
    const invoices = await ctx.db.query("invoices").collect();
    return invoices;
  },
});

// Simple test query to verify invoice tables are working
export const testInvoiceSchema = query({
  handler: async (ctx) => {
    // Test that we can query the invoices table (should return empty array initially)
    const invoices = await ctx.db.query("invoices").collect();
    const invoiceItems = await ctx.db.query("invoiceItems").collect();
    const invoicePayments = await ctx.db.query("invoicePayments").collect();
    
    return {
      success: true,
      message: "Invoice schema is working correctly",
      counts: {
        invoices: invoices.length,
        invoiceItems: invoiceItems.length,
        invoicePayments: invoicePayments.length
      }
    };
  },
});