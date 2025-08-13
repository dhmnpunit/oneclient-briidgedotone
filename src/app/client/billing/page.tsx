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
import { Download, X, FileText } from "lucide-react"
import { useQuery } from "convex/react"
import { useUser } from "@clerk/nextjs"
import { api } from "../../../../convex/_generated/api"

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
  
  // Get real invoice data from database (read-only - clients cannot create/edit invoices)
  const convexInvoices = useQuery(
    api.invoices.getInvoicesForUser,
    user?.id ? { userId: user.id } : "skip"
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

      <div className="bg-white overflow-hidden border border-gray-200 rounded-lg shadow-sm">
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
        className={`fixed top-0 right-0 w-full md:w-[550px] h-full bg-gray-50 shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
          invoiceDetailPanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {selectedInvoice && (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-gray-900">Invoice {selectedInvoice.number}</h3>
                <StatusBadge status={selectedInvoice.status} />
              </div>
              <button
                onClick={() => setInvoiceDetailPanelOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Invoice Info */}
                <div className="bg-white rounded-lg p-6 shadow-sm">
                  <h4 className="font-semibold text-gray-900 mb-4">Invoice Details</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Invoice Number</p>
                      <p className="font-medium text-gray-900">{selectedInvoice.number}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Status</p>
                      <StatusBadge status={selectedInvoice.status} />
                    </div>
                    <div>
                      <p className="text-gray-500">Issue Date</p>
                      <p className="font-medium text-gray-900">{selectedInvoice.issueDate}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Due Date</p>
                      <p className="font-medium text-gray-900">{selectedInvoice.dueDate}</p>
                    </div>
                  </div>
                </div>

                {/* Amount Summary */}
                <div className="bg-white rounded-lg p-6 shadow-sm">
                  <h4 className="font-semibold text-gray-900 mb-4">Amount Summary</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center py-2 border-t border-gray-200">
                      <span className="font-semibold text-gray-900">Total Amount</span>
                      <span className="font-bold text-xl text-gray-900">{formatCurrency(selectedInvoice.amount)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="bg-white rounded-lg p-6 shadow-sm">
                  <h4 className="font-semibold text-gray-900 mb-4">Actions</h4>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1">
                      <FileText className="h-4 w-4 mr-2" />
                      View Full Invoice
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Overlay for slide panel */}
      {invoiceDetailPanelOpen && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={() => setInvoiceDetailPanelOpen(false)}
        />
      )}
    </div>
  );
} 