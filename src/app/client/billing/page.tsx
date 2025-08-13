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
import { Download } from "lucide-react"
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
        return {
          id: invoice._id || 'unknown',
          number: invoice.invoiceNumber || 'N/A',
          issueDate: invoice.issueDate ? new Date(invoice.issueDate).toLocaleDateString() : 'N/A',
          dueDate: invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A',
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
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service/Project</TableHead>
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
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Loading your invoices...
                </TableCell>
              </TableRow>
            ) : invoices.length > 0 ? (
              invoices.map((invoice) => (
                <TableRow key={invoice.id} className="hover:bg-gray-50">
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{invoice.number}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.project || '-'}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(invoice.issueDate).toLocaleDateString()}</TableCell>
                  <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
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
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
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
    </div>
  );
} 