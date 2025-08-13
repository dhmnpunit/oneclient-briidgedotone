"use client"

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
import { CreditCard, Download } from "lucide-react"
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
  
  // Get real invoice data from database
  const convexInvoices = useQuery(
    api.invoices.getInvoicesForUser,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Convert database invoices to component format
  const invoices: ClientInvoice[] = (convexInvoices || []).map(invoice => ({
    id: invoice._id,
    number: invoice.invoiceNumber,
    issueDate: new Date(invoice.issueDate).toLocaleDateString(),
    dueDate: new Date(invoice.dueDate).toLocaleDateString(),
    amount: invoice.total || 0,
    status: (invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)) as "Paid" | "Pending" | "Overdue",
    pdfUrl: "#", // Will be handled later
    project: invoice.project || "Unknown Project"
  }));
  
  const totalOutstanding = invoices
    .filter(inv => inv.status === 'Pending' || inv.status === 'Overdue')
    .reduce((sum, inv) => sum + inv.amount, 0);
    
  const isLoading = convexInvoices === undefined;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Invoices</h1>
      </div>

       {!isLoading && totalOutstanding > 0 && (
        <Card className="bg-primary/10 border-primary/30 shadow-sm">
          <CardHeader>
            <CardTitle className="text-primary">Outstanding Balance</CardTitle>
             <CardDescription className="text-primary/80">
              You have invoices requiring payment.
             </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <p className="text-2xl font-bold text-primary">{formatCurrency(totalOutstanding)}</p>
            <Button> 
              <CreditCard className="h-4 w-4 mr-2" />
              Pay Now
            </Button>
          </CardContent>
        </Card>
      )}

      <h2 className="text-xl font-semibold">Invoice History</h2>

      <div className="bg-white overflow-hidden border border-gray-200 rounded-lg shadow-sm">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice #</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue Date</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</TableHead>
              <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</TableHead>
              <TableHead className="relative px-6 py-3"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Loading invoices...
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
                  <TableCell className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    {(invoice.status === 'Pending' || invoice.status === 'Overdue') && (
                       <Button size="sm">
                          <CreditCard className="h-4 w-4 mr-2" />
                          Pay
                       </Button>
                    )}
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
                  No invoices found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
} 