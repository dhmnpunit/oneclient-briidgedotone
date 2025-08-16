# Invoice Integration Architecture

## System Architecture Overview

The OneClient invoice management system integrates multiple services and technologies to provide a comprehensive invoicing solution. This document outlines the technical architecture, integration patterns, and system dependencies.

## High-Level Architecture Diagram

```mermaid
graph TB
    %% Client Layer
    subgraph "Client Layer"
        WebApp[Next.js Web Application]
        MobileApp[Mobile Interface<br/>Responsive Design]
    end
    
    %% API Layer
    subgraph "API Layer"
        NextAPI[Next.js API Routes]
        Webhooks[Webhook Handlers]
        Auth[Clerk Authentication]
    end
    
    %% Business Logic Layer
    subgraph "Business Logic Layer"
        Convex[Convex Real-time Database]
        InvoiceEngine[Invoice Processing Engine]
        EmailService[Email Service]
        PDFGen[PDF Generation Service]
    end
    
    %% External Services
    subgraph "External Services"
        Stripe[Stripe Payment Processing]
        Resend[Resend Email Delivery]
        ClerkAuth[Clerk Authentication Service]
        FileStorage[File Storage<br/>AWS S3 / Vercel Blob]
    end
    
    %% Data Flow
    WebApp --> NextAPI
    MobileApp --> NextAPI
    NextAPI --> Auth
    Auth --> ClerkAuth
    
    NextAPI --> Convex
    NextAPI --> InvoiceEngine
    NextAPI --> Stripe
    
    Webhooks --> InvoiceEngine
    InvoiceEngine --> Convex
    InvoiceEngine --> EmailService
    InvoiceEngine --> PDFGen
    
    EmailService --> Resend
    PDFGen --> FileStorage
    
    Stripe --> Webhooks
    ClerkAuth --> Auth
    
    %% Styling
    classDef client fill:#e3f2fd
    classDef api fill:#f1f8e9
    classDef business fill:#fff3e0
    classDef external fill:#fce4ec
    
    class WebApp,MobileApp client
    class NextAPI,Webhooks,Auth api
    class Convex,InvoiceEngine,EmailService,PDFGen business
    class Stripe,Resend,ClerkAuth,FileStorage external
```

## Component Integration Details

### 1. Authentication Integration

#### Clerk Authentication Flow
```typescript
// middleware.ts - Route protection
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/api/invoices(.*)',
  '/api/payments(.*)',
  '/agency-owner(.*)',
  '/freelancer(.*)',
  '/agency-member(.*)',
  '/client(.*)'
])

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) auth().protect()
})

// User role verification
const getUserRole = async (userId: string) => {
  const user = await convex.query(api.users.getByClerkId, { clerkId: userId })
  return user?.role
}

// Role-based route access
const enforceRole = (allowedRoles: string[]) => {
  return async (req: NextRequest) => {
    const { userId } = auth()
    const userRole = await getUserRole(userId)
    
    if (!allowedRoles.includes(userRole)) {
      return NextResponse.redirect('/unauthorized')
    }
  }
}
```

#### Integration Points
- **User Registration**: Webhook sync between Clerk and Convex
- **Organization Management**: Clerk organizations map to agencies
- **Role Management**: Custom role handling in Convex database
- **Session Management**: JWT token validation for API routes

### 2. Database Integration (Convex)

#### Real-time Data Synchronization
```typescript
// Invoice queries with real-time updates
export const getInvoicesForUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId)
    
    // Role-based data filtering
    const invoicesQuery = user.role === 'agency_owner'
      ? ctx.db.query("invoices").withIndex("by_agency", q => q.eq("agencyId", user.agencyId))
      : user.role === 'client'
      ? ctx.db.query("invoices").withIndex("by_client", q => q.eq("clientId", args.userId))
      : ctx.db.query("invoices").withIndex("by_creator", q => q.eq("createdBy", args.userId))
    
    const invoices = await invoicesQuery.collect()
    
    // Include related data
    const invoicesWithItems = await Promise.all(
      invoices.map(async (invoice) => {
        const items = await ctx.db
          .query("invoiceItems")
          .withIndex("by_invoice", q => q.eq("invoiceId", invoice._id))
          .collect()
        
        return { ...invoice, items }
      })
    )
    
    return invoicesWithItems
  }
})

// Invoice mutations with validation
export const createInvoice = mutation({
  args: {
    clientId: v.id("users"),
    projectId: v.optional(v.id("projects")),
    items: v.array(v.object({
      description: v.string(),
      quantity: v.number(),
      unitPrice: v.number()
    })),
    dueDate: v.number(),
    taxRate: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx)
    
    // Generate invoice number
    const invoiceNumber = await generateInvoiceNumber(ctx, user)
    
    // Calculate totals
    const subtotal = args.items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice), 0)
    const taxAmount = args.taxRate ? subtotal * (args.taxRate / 100) : 0
    const total = subtotal + taxAmount
    
    // Create invoice
    const invoiceId = await ctx.db.insert("invoices", {
      number: invoiceNumber,
      clientId: args.clientId,
      projectId: args.projectId,
      createdBy: user._id,
      agencyId: user.agencyId,
      status: "draft",
      issueDate: Date.now(),
      dueDate: args.dueDate,
      subtotal,
      taxRate: args.taxRate,
      taxAmount,
      total,
      currency: "USD",
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
    
    // Create invoice items
    for (const [index, item] of args.items.entries()) {
      await ctx.db.insert("invoiceItems", {
        invoiceId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalAmount: item.quantity * item.unitPrice,
        order: index,
        createdAt: Date.now()
      })
    }
    
    return invoiceId
  }
})
```

#### Integration Features
- **Real-time Updates**: Automatic UI updates when data changes
- **Optimistic Mutations**: Immediate UI feedback with rollback capability
- **Role-based Queries**: Data filtering at the database level
- **Relationship Management**: Automated foreign key handling

### 3. Payment Processing Integration (Stripe)

#### Stripe Checkout Integration
```typescript
// API Route: /api/invoices/[id]/create-payment
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = auth()
    const invoiceId = params.id
    
    // Get invoice data
    const invoice = await convex.query(api.invoices.getById, { 
      id: invoiceId as Id<"invoices"> 
    })
    
    // Verify user can pay this invoice
    if (invoice.clientId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    
    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: invoice.currency.toLowerCase(),
            product_data: {
              name: `Invoice ${invoice.number}`,
              description: `Payment for invoice ${invoice.number}`,
            },
            unit_amount: Math.round(invoice.total * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/client/invoices/${invoiceId}/success`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/client/invoices/${invoiceId}`,
      metadata: {
        invoiceId,
        userId,
      },
    })
    
    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Error creating payment session:', error)
    return NextResponse.json({ error: 'Payment setup failed' }, { status: 500 })
  }
}

// Webhook handler: /api/webhooks/stripe
export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')!
  
  let event: Stripe.Event
  
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const { invoiceId, userId } = session.metadata!
    
    // Record payment in database
    await convex.mutation(api.invoices.recordPayment, {
      invoiceId: invoiceId as Id<"invoices">,
      amount: session.amount_total! / 100, // Convert from cents
      paymentMethod: 'stripe',
      transactionId: session.payment_intent as string,
      stripeSessionId: session.id,
    })
    
    // Send payment confirmation email
    await sendPaymentConfirmationEmail(invoiceId, userId)
  }
  
  return NextResponse.json({ received: true })
}
```

#### Stripe Integration Features
- **Secure Payment Processing**: PCI-compliant payment handling
- **Webhook Verification**: Cryptographic verification of payment events
- **Multiple Payment Methods**: Credit cards, bank transfers, digital wallets
- **International Support**: Multi-currency payment processing

### 4. Email Service Integration (Resend)

#### Email Template System
```typescript
// Email service abstraction
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export class EmailService {
  async sendInvoiceEmail(invoice: InvoiceWithItems, client: User) {
    const pdfBuffer = await generateInvoicePDF(invoice)
    
    const { data, error } = await resend.emails.send({
      from: 'OneClient <invoices@oneclient.app>',
      to: [client.email],
      subject: `Invoice ${invoice.number} from ${invoice.createdBy.name}`,
      html: await renderInvoiceEmailTemplate(invoice, client),
      attachments: [
        {
          filename: `Invoice-${invoice.number}.pdf`,
          content: pdfBuffer,
        },
      ],
    })
    
    if (error) {
      console.error('Failed to send invoice email:', error)
      throw new Error('Email delivery failed')
    }
    
    // Log email delivery
    await convex.mutation(api.emails.logDelivery, {
      invoiceId: invoice._id,
      recipientEmail: client.email,
      emailType: 'invoice_sent',
      deliveryId: data?.id,
      sentAt: Date.now(),
    })
    
    return data
  }
  
  async sendPaymentConfirmation(invoice: InvoiceWithItems, payment: Payment) {
    const receiptPDF = await generateReceiptPDF(invoice, payment)
    
    const { data, error } = await resend.emails.send({
      from: 'OneClient <payments@oneclient.app>',
      to: [invoice.client.email, invoice.createdBy.email],
      subject: `Payment Confirmation - Invoice ${invoice.number}`,
      html: await renderPaymentConfirmationTemplate(invoice, payment),
      attachments: [
        {
          filename: `Receipt-${invoice.number}.pdf`,
          content: receiptPDF,
        },
      ],
    })
    
    return data
  }
  
  async sendOverdueReminder(invoice: InvoiceWithItems, reminderCount: number) {
    const templateName = getReminderTemplate(reminderCount)
    
    const { data, error } = await resend.emails.send({
      from: 'OneClient <reminders@oneclient.app>',
      to: [invoice.client.email],
      subject: `Payment Reminder - Invoice ${invoice.number}`,
      html: await renderReminderTemplate(invoice, reminderCount),
    })
    
    // Update reminder tracking
    await convex.mutation(api.invoices.updateReminderSent, {
      invoiceId: invoice._id,
      reminderCount: reminderCount + 1,
      sentAt: Date.now(),
    })
    
    return data
  }
}

// Email template rendering
const renderInvoiceEmailTemplate = async (invoice: InvoiceWithItems, client: User) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invoice.number}</title>
        <style>
          /* Professional email styles */
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
          .header { background-color: #f8f9fa; padding: 20px; }
          .content { padding: 20px; }
          .footer { background-color: #f8f9fa; padding: 15px; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>New Invoice from ${invoice.createdBy.name}</h1>
        </div>
        <div class="content">
          <p>Dear ${client.name},</p>
          <p>You have received a new invoice:</p>
          <ul>
            <li><strong>Invoice Number:</strong> ${invoice.number}</li>
            <li><strong>Amount:</strong> ${formatCurrency(invoice.total)}</li>
            <li><strong>Due Date:</strong> ${formatDate(invoice.dueDate)}</li>
          </ul>
          <p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/client/invoices/${invoice._id}" 
               style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
              View & Pay Invoice
            </a>
          </p>
        </div>
        <div class="footer">
          <p>This email was sent from OneClient invoice management system.</p>
        </div>
      </body>
    </html>
  `
}
```

#### Email Integration Features
- **Template System**: Reusable HTML email templates
- **Attachment Support**: PDF invoice and receipt attachments
- **Delivery Tracking**: Email delivery status and analytics
- **Automated Scheduling**: Reminder emails and follow-ups

### 5. PDF Generation Integration

#### Advanced PDF Generation Service
```typescript
// PDF generation service using jsPDF
import jsPDF from 'jspdf'
import 'jspdf-autotable'

export class PDFService {
  async generateInvoicePDF(invoice: InvoiceWithItems): Promise<Buffer> {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })
    
    // Company branding
    await this.addCompanyHeader(pdf, invoice.createdBy)
    
    // Invoice details
    this.addInvoiceDetails(pdf, invoice)
    
    // Line items table
    this.addLineItemsTable(pdf, invoice.items)
    
    // Totals section
    this.addTotalsSection(pdf, invoice)
    
    // Terms and notes
    this.addTermsAndNotes(pdf, invoice)
    
    // Footer
    this.addFooter(pdf)
    
    return Buffer.from(pdf.output('arraybuffer'))
  }
  
  private async addCompanyHeader(pdf: jsPDF, creator: User) {
    // Load company logo if available
    if (creator.companyLogoUrl) {
      const logoImg = await this.loadImage(creator.companyLogoUrl)
      pdf.addImage(logoImg, 'JPEG', 20, 20, 30, 15)
    }
    
    // Company info
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'bold')
    pdf.text(creator.companyName || creator.name, 190, 25, { align: 'right' })
    
    pdf.setFontSize(10)
    pdf.setFont('helvetica', 'normal')
    pdf.text(creator.companyAddress || '', 190, 32, { align: 'right' })
    pdf.text(creator.email, 190, 38, { align: 'right' })
  }
  
  private addInvoiceDetails(pdf: jsPDF, invoice: InvoiceWithItems) {
    pdf.setFontSize(24)
    pdf.setFont('helvetica', 'bold')
    pdf.text('INVOICE', 20, 60)
    
    pdf.setFontSize(12)
    pdf.setFont('helvetica', 'normal')
    pdf.text(`Invoice #: ${invoice.number}`, 20, 70)
    pdf.text(`Issue Date: ${formatDate(invoice.issueDate)}`, 20, 78)
    pdf.text(`Due Date: ${formatDate(invoice.dueDate)}`, 20, 86)
    
    // Client details
    pdf.setFont('helvetica', 'bold')
    pdf.text('Bill To:', 20, 100)
    pdf.setFont('helvetica', 'normal')
    pdf.text(invoice.client.name, 20, 108)
    pdf.text(invoice.client.email, 20, 116)
  }
  
  private addLineItemsTable(pdf: jsPDF, items: InvoiceItem[]) {
    const tableData = items.map(item => [
      item.description,
      item.quantity.toString(),
      formatCurrency(item.unitPrice),
      formatCurrency(item.totalAmount)
    ])
    
    // @ts-ignore - jsPDF autoTable types
    pdf.autoTable({
      head: [['Description', 'Qty', 'Unit Price', 'Total']],
      body: tableData,
      startY: 130,
      theme: 'striped',
      headStyles: {
        fillColor: [66, 139, 202],
        textColor: 255,
        fontSize: 12,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 10
      },
      columnStyles: {
        1: { halign: 'center' },
        2: { halign: 'right' },
        3: { halign: 'right' }
      }
    })
  }
  
  private addTotalsSection(pdf: jsPDF, invoice: InvoiceWithItems) {
    // @ts-ignore - Access finalY from autoTable
    const finalY = pdf.lastAutoTable.finalY + 20
    
    const totalsX = 140
    let currentY = finalY
    
    pdf.setFontSize(11)
    
    // Subtotal
    pdf.setFont('helvetica', 'normal')
    pdf.text('Subtotal:', totalsX, currentY)
    pdf.text(formatCurrency(invoice.subtotal), 190, currentY, { align: 'right' })
    currentY += 8
    
    // Tax
    if (invoice.taxRate && invoice.taxAmount) {
      pdf.text(`Tax (${invoice.taxRate}%):`, totalsX, currentY)
      pdf.text(formatCurrency(invoice.taxAmount), 190, currentY, { align: 'right' })
      currentY += 8
    }
    
    // Discount
    if (invoice.discount) {
      pdf.text('Discount:', totalsX, currentY)
      pdf.text(`-${formatCurrency(invoice.discount)}`, 190, currentY, { align: 'right' })
      currentY += 8
    }
    
    // Total
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(14)
    pdf.text('Total:', totalsX, currentY)
    pdf.text(formatCurrency(invoice.total), 190, currentY, { align: 'right' })
  }
  
  async generateReceiptPDF(invoice: InvoiceWithItems, payment: Payment): Promise<Buffer> {
    // Similar structure but for payment receipts
    // Include payment method, transaction ID, payment date
    // Add "PAID" watermark
    // Different styling to distinguish from invoices
    
    // Implementation details...
    return Buffer.from('') // Placeholder
  }
}
```

#### PDF Integration Features
- **Professional Templates**: Branded PDF layouts with company logos
- **Dynamic Content**: Variable invoice data and line items
- **Multiple Formats**: Invoices, receipts, statements
- **High Performance**: Optimized generation for large invoices

### 6. File Storage Integration

#### Blob Storage for PDFs
```typescript
// File storage service
import { put, del } from '@vercel/blob'

export class FileStorageService {
  async storePDF(
    filename: string, 
    pdfBuffer: Buffer, 
    metadata: Record<string, string>
  ): Promise<string> {
    const blob = await put(filename, pdfBuffer, {
      access: 'public',
      addRandomSuffix: true,
      metadata
    })
    
    return blob.url
  }
  
  async deleteFile(url: string): Promise<void> {
    await del(url)
  }
  
  async getFileMetadata(url: string) {
    // Implementation for retrieving file metadata
  }
}

// Usage in invoice service
export const storeInvoicePDF = async (invoice: InvoiceWithItems) => {
  const pdfBuffer = await generateInvoicePDF(invoice)
  
  const filename = `invoices/${invoice.number}-${Date.now()}.pdf`
  const metadata = {
    invoiceId: invoice._id,
    invoiceNumber: invoice.number,
    clientId: invoice.clientId,
    generatedAt: new Date().toISOString()
  }
  
  const url = await fileStorage.storePDF(filename, pdfBuffer, metadata)
  
  // Update invoice with PDF URL
  await convex.mutation(api.invoices.updatePDFUrl, {
    invoiceId: invoice._id,
    pdfUrl: url
  })
  
  return url
}
```

### 7. Monitoring and Observability

#### Error Tracking and Logging
```typescript
// Error tracking integration
import * as Sentry from '@sentry/nextjs'

export const errorHandler = (error: Error, context: any) => {
  // Log to console for development
  console.error('Invoice system error:', error, context)
  
  // Send to Sentry for production monitoring
  Sentry.captureException(error, {
    tags: {
      component: 'invoice-system',
      operation: context.operation
    },
    extra: context
  })
}

// Usage in API routes
export async function POST(request: Request) {
  try {
    // Invoice processing logic
  } catch (error) {
    errorHandler(error, {
      operation: 'create-invoice',
      userId: auth().userId,
      timestamp: new Date().toISOString()
    })
    
    return NextResponse.json(
      { error: 'Invoice creation failed' }, 
      { status: 500 }
    )
  }
}
```

#### Performance Monitoring
```typescript
// Performance tracking
export const performanceMonitor = {
  async trackOperation<T>(
    operation: string, 
    fn: () => Promise<T>
  ): Promise<T> {
    const startTime = performance.now()
    
    try {
      const result = await fn()
      const duration = performance.now() - startTime
      
      // Log performance metrics
      console.log(`Operation ${operation} completed in ${duration}ms`)
      
      // Send to analytics service
      analytics.track('invoice_operation_performance', {
        operation,
        duration,
        success: true
      })
      
      return result
    } catch (error) {
      const duration = performance.now() - startTime
      
      analytics.track('invoice_operation_performance', {
        operation,
        duration,
        success: false,
        error: error.message
      })
      
      throw error
    }
  }
}

// Usage
const invoice = await performanceMonitor.trackOperation(
  'create-invoice-with-pdf',
  async () => {
    const invoice = await createInvoice(data)
    await generateAndStorePDF(invoice)
    return invoice
  }
)
```

## Security Considerations

### Data Protection
```typescript
// Data encryption for sensitive fields
export const encryptSensitiveData = (data: string): string => {
  const cipher = crypto.createCipher('aes-256-cbc', process.env.ENCRYPTION_KEY!)
  let encrypted = cipher.update(data, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return encrypted
}

// Role-based access control
export const enforcePermissions = async (
  userId: string, 
  resource: string, 
  action: string
) => {
  const user = await getUserWithPermissions(userId)
  const hasPermission = user.permissions.some(p => 
    p.resource === resource && p.actions.includes(action)
  )
  
  if (!hasPermission) {
    throw new Error('Insufficient permissions')
  }
}
```

### API Security
```typescript
// Rate limiting
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 requests per minute
})

export const withRateLimit = (handler: any) => {
  return async (request: Request) => {
    const { success } = await ratelimit.limit(
      request.headers.get('x-forwarded-for') ?? 'anonymous'
    )
    
    if (!success) {
      return NextResponse.json(
        { error: 'Too many requests' }, 
        { status: 429 }
      )
    }
    
    return handler(request)
  }
}
```

## Deployment Architecture

### Production Environment
```yaml
# docker-compose.yml for containerized deployment
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - CONVEX_DEPLOYMENT=${CONVEX_DEPLOYMENT}
      - CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
      - STRIPE_SECRET_KEY=${STRIPE_SECRET_KEY}
      - RESEND_API_KEY=${RESEND_API_KEY}
    depends_on:
      - redis
      
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
      
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app

volumes:
  redis_data:
```

### Infrastructure as Code
```typescript
// Vercel deployment configuration
// vercel.json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "routes": [
    {
      "src": "/api/webhooks/(.*)",
      "dest": "/api/webhooks/$1",
      "methods": ["POST"]
    }
  ],
  "env": {
    "CONVEX_DEPLOYMENT": "@convex_deployment",
    "CLERK_SECRET_KEY": "@clerk_secret_key",
    "STRIPE_SECRET_KEY": "@stripe_secret_key",
    "RESEND_API_KEY": "@resend_api_key"
  }
}
```

This integration architecture provides a robust, scalable foundation for the OneClient invoice management system, with proper separation of concerns, security measures, and monitoring capabilities.