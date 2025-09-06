"use client"

import React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Download, X, FileText, Calendar, Clock, Building, CreditCard, AlertCircle, Check, Eye } from "lucide-react"
import { useQuery } from "convex/react"
import { useUser } from "@clerk/nextjs"
import { api } from "../../../../convex/_generated/api"
import jsPDF from 'jspdf'

// Use a specific ClientInvoice interface
interface ClientInvoice {
  id: string;
  number: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: "Paid" | "Pending" | "Overdue"; // Use specific statuses
  pdfUrl: string;
  project?: string; // Add optional project name
}

// Removed mock data - now using real data from database

// Add StatusBadge component copied & adapted from agency owner page
const StatusBadge = ({ status }: { status: ClientInvoice['status'] }) => {
  let className = "px-2 py-1 text-xs font-medium rounded-full";
  switch (status) {
    case "Paid":
      className += " bg-green-100 text-green-800";
      break;
    case "Pending":
      className += " bg-yellow-100 text-yellow-800";
      break;
    case "Overdue":
      className += " bg-red-100 text-red-800";
      break;
    default:
      className += " bg-gray-100 text-gray-800";
  }
  return <span className={className}>{status}</span>;
};

const formatCurrency = (amount: number) => {
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

export default function ClientBillingPage() {
  const { user } = useUser();
  const [selectedInvoice, setSelectedInvoice] = React.useState<ClientInvoice | null>(null);
  const [invoiceDetailPanelOpen, setInvoiceDetailPanelOpen] = React.useState(false);
  const [previewModalOpen, setPreviewModalOpen] = React.useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = React.useState(false);
  
  // Get real invoice data from database (read-only - clients cannot create/edit invoices)
  const convexInvoices = useQuery(
    api.invoices.getInvoicesForUser,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Get detailed invoice data when one is selected
  const selectedInvoiceDetails = useQuery(
    api.invoices.getInvoiceById,
    selectedInvoice ? { invoiceId: selectedInvoice.id as any } : "skip"
  );
  
  // Debug logging
  React.useEffect(() => {
    if (user?.id) {
      console.log('Client billing: User ID:', user.id);
      console.log('Client billing: Raw invoices:', convexInvoices);
    }
  }, [user?.id, convexInvoices]);
  
  // Convert database invoices to component format with error handling
  const invoices: ClientInvoice[] = React.useMemo(() => {
    if (!convexInvoices || !Array.isArray(convexInvoices)) {
      console.log('Client billing: No valid invoice data');
      return [];
    }
    
    // Filter out draft invoices - clients should only see finalized invoices
    const finalizedInvoices = convexInvoices.filter(invoice => 
      invoice.status && invoice.status.toLowerCase() !== 'draft'
    );
    
    console.log('Client billing: Filtered out', convexInvoices.length - finalizedInvoices.length, 'draft invoices');
    
    const converted = finalizedInvoices.map(invoice => {
      try {
        console.log('Processing invoice:', invoice); // Debug log
        return {
          id: invoice._id || 'unknown',
          number: invoice.number || `INV-${invoice._id?.slice(-6)}` || 'N/A',
          issueDate: invoice.issueDate ? 
            new Date(invoice.issueDate).toLocaleDateString() : 'N/A',
          dueDate: invoice.dueDate ? 
            new Date(invoice.dueDate).toLocaleDateString() : 'N/A',
          amount: typeof invoice.total === 'number' ? invoice.total : 0,
          status: invoice.status ? 
            (invoice.status === 'sent' ? 'Pending' : 
             invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)) as "Paid" | "Pending" | "Overdue" : 
            'Pending' as const,
          pdfUrl: "#", // Will be handled later
          project: invoice.project || "Service"
        };
      } catch (error) {
        console.error('Client billing: Error processing invoice:', invoice, error);
        return null;
      }
    }).filter(Boolean) as ClientInvoice[];
    
    console.log('Client billing: Converted invoices:', converted.length);
    return converted;
  }, [convexInvoices]);
  
  const isLoading = convexInvoices === undefined;

  const handleOpenInvoiceDetail = (invoice: ClientInvoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDetailPanelOpen(true);
  };

  // Show invoice preview
  const previewInvoice = () => {
    setPreviewModalOpen(true);
  };

  // Download invoice as PDF
  const downloadInvoicePDF = async () => {
    if (!selectedInvoice) return;
    
    try {
      setIsGeneratingPDF(true);
      
      // Create a new PDF document
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      // Set font styles
      pdf.setFont("helvetica", "normal");
      
      // Add PDF content directly
      // Header section
      pdf.setFontSize(22);
      pdf.text("INVOICE", 20, 20);
      pdf.setFontSize(12);
      pdf.text(selectedInvoice.number, 20, 28);
      
      // Company info (from service provider)
      pdf.setFontSize(16);
      pdf.text("Service Provider", 190, 20, { align: 'right' });
      pdf.setFontSize(10);
      pdf.text("Contact your provider", 190, 28, { align: 'right' });
      pdf.text("for company details", 190, 34, { align: 'right' });
      
      // Divider
      pdf.setDrawColor(220, 220, 220);
      pdf.line(20, 45, 190, 45);
      
      // Client and Invoice Details
      pdf.setFontSize(11);
      pdf.setFont("helvetica", "bold");
      pdf.text("Billed To:", 20, 55);
      pdf.setFont("helvetica", "normal");
      pdf.text("You (Client)", 20, 62);
      pdf.text(user?.primaryEmailAddress?.emailAddress || "Client Email", 20, 68);
      
      // Invoice dates and status
      pdf.setFont("helvetica", "bold");
      pdf.text("Issue Date:", 130, 55);
      pdf.setFont("helvetica", "normal");
      pdf.text(selectedInvoice.issueDate, 190, 55, { align: 'right' });
      
      pdf.setFont("helvetica", "bold");
      pdf.text("Due Date:", 130, 62);
      pdf.setFont("helvetica", "normal");
      pdf.text(selectedInvoice.dueDate, 190, 62, { align: 'right' });
      
      pdf.setFont("helvetica", "bold");
      pdf.text("Status:", 130, 69);
      pdf.setFont("helvetica", "normal");
      pdf.text(selectedInvoice.status, 190, 69, { align: 'right' });
      
      // Project info
      if (selectedInvoice.project) {
        pdf.setFont("helvetica", "bold");
        pdf.text("Project:", 20, 80);
        pdf.setFont("helvetica", "normal");
        pdf.text(selectedInvoice.project, 20, 87);
      }
      
      // Create table for line items manually
      const startY = selectedInvoice.project ? 95 : 85;
      const colStart = [20, 120, 135, 165];
      
      // Headers
      pdf.setFont("helvetica", "bold");
      pdf.setFillColor(240, 240, 240);
      pdf.rect(20, startY, 170, 8, 'F');
      pdf.text("Description", colStart[0], startY + 5);
      pdf.text("Qty", colStart[1] + 5, startY + 5);
      pdf.text("Unit Price", colStart[2] + 15, startY + 5, { align: 'right' });
      pdf.text("Total", colStart[3] + 15, startY + 5, { align: 'right' });
      
      // Draw line items - use real data if available
      let currentY = startY + 8;
      const itemsToUse = selectedInvoiceDetails?.items || [];
      
      if (itemsToUse.length > 0) {
        itemsToUse.forEach((item: any, index: number) => {
          // Stripe alternating rows for readability
          if (index % 2 === 0) {
            pdf.setFillColor(250, 250, 250);
            pdf.rect(20, currentY, 170, 8, 'F');
          }
          
          pdf.setFont("helvetica", "normal");
          pdf.text(item.description, colStart[0], currentY + 5);
          pdf.text(item.quantity.toString(), colStart[1] + 5, currentY + 5, { align: 'center' });
          pdf.text(formatCurrency(item.unitPrice), colStart[2] + 15, currentY + 5, { align: 'right' });
          pdf.text(formatCurrency(item.totalAmount), colStart[3] + 15, currentY + 5, { align: 'right' });
          
          currentY += 8;
        });
      } else {
        // If no items, add a single line item with the total
        pdf.setFont("helvetica", "normal");
        pdf.text("Services Rendered", colStart[0], currentY + 5);
        pdf.text("1", colStart[1] + 5, currentY + 5, { align: 'center' });
        pdf.text(formatCurrency(selectedInvoice.amount), colStart[2] + 15, currentY + 5, { align: 'right' });
        pdf.text(formatCurrency(selectedInvoice.amount), colStart[3] + 15, currentY + 5, { align: 'right' });
        currentY += 8;
      }
      
      // Total row
      pdf.setDrawColor(220, 220, 220);
      pdf.line(20, currentY, 190, currentY);
      currentY += 5;
      pdf.setFont("helvetica", "bold");
      pdf.text("Total:", 165, currentY + 5);
      pdf.text(formatCurrency(selectedInvoiceDetails?.total || selectedInvoice.amount), 190, currentY + 5, { align: 'right' });
      
      // Final Y position is after the table
      const finalY = currentY + 15;
      
      // Add notes if they exist
      if (selectedInvoiceDetails?.notes) {
        pdf.setFont("helvetica", "bold");
        pdf.text("Notes:", 20, finalY);
        pdf.setFont("helvetica", "normal");
        pdf.text(selectedInvoiceDetails.notes, 20, finalY + 7);
      }
      
      // Add footer
      pdf.setDrawColor(220, 220, 220);
      pdf.line(20, finalY + 35, 190, finalY + 35);
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text("Thank you for your business!", 105, finalY + 42, { align: 'center' });
      
      // Save the PDF
      pdf.save(`Invoice-${selectedInvoice.number}.pdf`);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Billing & Invoices</h1>
          <p className="text-muted-foreground">View and download invoices received from your service providers</p>
        </div>
      </div>

       {/* Payment functionality removed - clients view invoices only */}

      <h2 className="text-xl font-semibold">Received Invoices</h2>

      <div className="bg-white overflow-hidden border border-gray-200 rounded-lg">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice #</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Received</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount Due</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Status</TableHead>
              <TableHead className="relative px-6 py-3"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  Loading your invoices...
                </TableCell>
              </TableRow>
            ) : invoices.length > 0 ? (
              invoices.map((invoice) => (
                <TableRow 
                  key={invoice.id} 
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleOpenInvoiceDetail(invoice)}
                >
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{invoice.number}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.issueDate}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.dueDate}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatCurrency(invoice.amount)}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={invoice.status} />
                  </TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button variant="outline" size="sm" asChild> 
                       <a href={invoice.pdfUrl} download={`${invoice.number}.pdf`}>
                          <Download className="h-4 w-4 mr-2" />
                          Download
                       </a>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <p>No invoices received yet.</p>
                    <p className="text-xs text-gray-400">
                      Invoices from your service providers will appear here once they send them.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Invoice Details Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[550px] h-full bg-gray-50 transform transition-transform duration-300 ease-in-out z-50 ${
          invoiceDetailPanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedInvoice && (
          <div className="h-full flex flex-col">
            {/* Fixed Header with Client-friendly Gradient */}
            <div className="px-6 py-6 border-b border-gray-200 bg-gradient-to-r from-green-50 via-emerald-50 to-green-100">
              {/* Close button */}
              <button 
                onClick={() => setInvoiceDetailPanelOpen(false)} 
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
              
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-gray-900">Invoice {selectedInvoice.number}</h3>
                  <StatusBadge status={selectedInvoice.status} />
                </div>
                
                <div className="flex items-center mt-1">
                  <div className="flex items-center">
                    <div className="h-9 w-9 mr-3 bg-white rounded-full border-2 border-emerald-200 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">From your service provider</span>
                      {selectedInvoice.project && (
                        <p className="text-xs text-gray-500">Project: {selectedInvoice.project}</p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Amount Due</span>
                  <span className="text-xl font-bold text-gray-900">{formatCurrency(selectedInvoice.amount)}</span>
                </div>
              </div>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto pb-24">
              <div className="p-6 space-y-4">
                {/* Invoice Information */}
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Invoice Information</h4>
                  
                  <div className="divide-y divide-gray-100">
                    <div className="py-2 flex">
                      <div className="w-1/3 text-sm text-gray-500 flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        Received
                      </div>
                      <div className="w-2/3 text-sm font-medium text-gray-700">
                        {selectedInvoice.issueDate}
                      </div>
                    </div>
                    
                    <div className="py-2 flex">
                      <div className="w-1/3 text-sm text-gray-500 flex items-center">
                        <Clock className="h-4 w-4 mr-2" />
                        Due Date
                      </div>
                      <div className="w-2/3 text-sm font-medium text-gray-700">
                        {selectedInvoice.dueDate}
                      </div>
                    </div>
                    
                    <div className="py-2 flex">
                      <div className="w-1/3 text-sm text-gray-500 flex items-center">
                        <Building className="h-4 w-4 mr-2" />
                        Invoice #
                      </div>
                      <div className="w-2/3 text-sm font-medium text-gray-700">
                        {selectedInvoice.number}
                      </div>
                    </div>
                    
                    <div className="py-2 flex">
                      <div className="w-1/3 text-sm text-gray-500 flex items-center">
                        <CreditCard className="h-4 w-4 mr-2" />
                        Status
                      </div>
                      <div className="w-2/3 text-sm font-medium text-gray-700">
                        <StatusBadge status={selectedInvoice.status} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Information - Client Perspective */}
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Payment Details</h4>
                  
                  <div className="divide-y divide-gray-100">
                    <div className="py-2 flex justify-between">
                      <span className="text-sm text-gray-500">Amount Due</span>
                      <span className="text-sm font-bold text-gray-900">{formatCurrency(selectedInvoice.amount)}</span>
                    </div>
                    
                    {selectedInvoice.status === 'Overdue' && (
                      <div className="py-2">
                        <div className="flex items-center text-red-600 bg-red-50 px-3 py-2 rounded-md">
                          <AlertCircle className="h-4 w-4 mr-2" />
                          <span className="text-sm font-medium">Payment overdue - please contact your provider</span>
                        </div>
                      </div>
                    )}
                    
                    {selectedInvoice.status === 'Paid' && (
                      <div className="py-2">
                        <div className="flex items-center text-green-600 bg-green-50 px-3 py-2 rounded-md">
                          <Check className="h-4 w-4 mr-2" />
                          <span className="text-sm font-medium">Payment completed - thank you!</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Notes Section */}
                {selectedInvoiceDetails?.notes && (
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Additional Notes</h4>
                    <p className="text-sm text-gray-600 leading-relaxed">{selectedInvoiceDetails.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Fixed Footer Actions */}
            <div className="bg-white border-t border-gray-200 px-6 py-4">
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={previewInvoice}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
                <Button 
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                  onClick={downloadInvoicePDF}
                  disabled={isGeneratingPDF}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isGeneratingPDF ? 'Generating...' : 'Download'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Overlay for slide panel */}
      {invoiceDetailPanelOpen && !previewModalOpen && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => setInvoiceDetailPanelOpen(false)}
        />
      )}

      {/* Invoice Preview Modal */}
      {previewModalOpen && selectedInvoice && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Invoice Preview</h2>
              <button
                onClick={() => setPreviewModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-8 overflow-y-auto max-h-[calc(90vh-120px)] bg-white">
              {/* Invoice Preview Content - matching PDF format */}
              <div className="max-w-3xl mx-auto">
                {/* Header */}
                <div className="flex justify-between mb-8">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">INVOICE</h1>
                    <p className="text-gray-600 mt-1">{selectedInvoice.number}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold">Service Provider</p>
                    <p className="text-sm text-gray-600">Contact your provider</p>
                    <p className="text-sm text-gray-600">for company details</p>
                  </div>
                </div>

                <hr className="border-gray-300 mb-6" />

                {/* Client and Invoice Details */}
                <div className="grid grid-cols-2 gap-8 mb-8">
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Billed To:</h3>
                    <p className="text-sm text-gray-700">You (Client)</p>
                    <p className="text-sm text-gray-700">{user?.primaryEmailAddress?.emailAddress || "Client Email"}</p>
                    {selectedInvoice.project && (
                      <div className="mt-4">
                        <h3 className="font-semibold text-gray-900">Project:</h3>
                        <p className="text-sm text-gray-700">{selectedInvoice.project}</p>
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="mb-2">
                      <span className="font-semibold text-gray-900">Issue Date: </span>
                      <span className="text-gray-700">{selectedInvoice.issueDate}</span>
                    </div>
                    <div className="mb-2">
                      <span className="font-semibold text-gray-900">Due Date: </span>
                      <span className="text-gray-700">{selectedInvoice.dueDate}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-900">Status: </span>
                      <span className="text-gray-700">{selectedInvoice.status}</span>
                    </div>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="mb-8">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="text-left p-2 font-semibold">Description</th>
                        <th className="text-center p-2 font-semibold w-20">Qty</th>
                        <th className="text-right p-2 font-semibold w-28">Unit Price</th>
                        <th className="text-right p-2 font-semibold w-28">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoiceDetails?.items && selectedInvoiceDetails.items.length > 0 ? (
                        selectedInvoiceDetails.items.map((item: any, index: number) => (
                          <tr key={index} className={index % 2 === 0 ? "bg-gray-50" : ""}>
                            <td className="p-2">{item.description}</td>
                            <td className="text-center p-2">{item.quantity}</td>
                            <td className="text-right p-2">{formatCurrency(item.unitPrice)}</td>
                            <td className="text-right p-2">{formatCurrency(item.totalAmount)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="p-2">Services Rendered</td>
                          <td className="text-center p-2">1</td>
                          <td className="text-right p-2">{formatCurrency(selectedInvoice.amount)}</td>
                          <td className="text-right p-2">{formatCurrency(selectedInvoice.amount)}</td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-300">
                        <td colSpan={3} className="text-right p-2 font-bold">Total:</td>
                        <td className="text-right p-2 font-bold text-lg">
                          {formatCurrency(selectedInvoiceDetails?.total || selectedInvoice.amount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Notes */}
                {selectedInvoiceDetails?.notes && (
                  <div className="mb-8">
                    <h3 className="font-semibold text-gray-900 mb-2">Notes:</h3>
                    <p className="text-sm text-gray-700">{selectedInvoiceDetails.notes}</p>
                  </div>
                )}

                <hr className="border-gray-300 mb-4" />

                <div className="text-center text-sm text-gray-500">
                  <p>Thank you for your business!</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-4 border-t">
              <Button variant="outline" onClick={() => setPreviewModalOpen(false)}>
                Close
              </Button>
              <Button onClick={downloadInvoicePDF} disabled={isGeneratingPDF}>
                <Download className="h-4 w-4 mr-2" />
                {isGeneratingPDF ? 'Generating...' : 'Download PDF'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 