"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { CreditCard, Download } from "lucide-react"

// Mock Data (Replace with actual data fetching)
const invoices = [
  { id: "inv1", number: "INV-001", issueDate: "2024-07-01", dueDate: "2024-07-15", amount: 2500.00, status: "Paid", pdfUrl: "#" },
  { id: "inv2", number: "INV-002", issueDate: "2024-07-15", dueDate: "2024-07-30", amount: 1800.50, status: "Pending", pdfUrl: "#" },
  { id: "inv3", number: "INV-000", issueDate: "2024-06-01", dueDate: "2024-06-15", amount: 3200.00, status: "Paid", pdfUrl: "#" },
  { id: "inv4", number: "INV-004", issueDate: "2024-05-15", dueDate: "2024-05-30", amount: 500.75, status: "Overdue", pdfUrl: "#" },
];

const statusVariantMap: { [key: string]: "default" | "secondary" | "destructive" | "outline" } = {
  "Paid": "outline", // Use outline for paid
  "Pending": "default", // Use default (primary) for pending
  "Overdue": "destructive",
};

const formatCurrency = (amount: number) => {
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

export default function ClientBillingPage() {
  const totalOutstanding = invoices
    .filter(inv => inv.status === 'Pending' || inv.status === 'Overdue')
    .reduce((sum, inv) => sum + inv.amount, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Billing</h1>
        {/* Maybe add payment method management button */} 
      </div>

       {totalOutstanding > 0 && (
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

      <Card className="shadow-sm">
         <CardHeader>
           <CardTitle>Invoice History</CardTitle>
         </CardHeader>
         <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length > 0 ? (
                  invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">{invoice.number}</TableCell>
                      <TableCell>{new Date(invoice.issueDate).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariantMap[invoice.status] || 'secondary'}>{invoice.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" asChild> 
                           <a href={invoice.pdfUrl} download={`${invoice.number}.pdf`}> {/* Use actual URL */}
                              <Download className="h-4 w-4 mr-2" />
                              Download PDF
                           </a>
                        </Button>
                        {(invoice.status === 'Pending' || invoice.status === 'Overdue') && (
                           <Button size="sm" className="ml-2">
                              <CreditCard className="h-4 w-4 mr-2" />
                              Pay
                           </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No invoices found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
         </CardContent>
       </Card>
    </div>
  );
} 