"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Download, ChevronRight, Search, Plus, FileText, Check, Clock, X, AlertCircle } from "lucide-react";
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";

// Define invoice interface
interface Invoice {
  id: string;
  invoiceNumber: string;
  client: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
}

// Sample invoice data
const invoicesData: Invoice[] = [
  {
    id: "1",
    invoiceNumber: "INV-2023-001",
    client: "Acme Corporation",
    amount: 2500.00,
    issueDate: "2023-10-01",
    dueDate: "2023-10-15",
    status: "paid"
  },
  {
    id: "2",
    invoiceNumber: "INV-2023-002",
    client: "TechStart Inc",
    amount: 1750.50,
    issueDate: "2023-10-05",
    dueDate: "2023-10-20",
    status: "paid"
  },
  {
    id: "3",
    invoiceNumber: "INV-2023-003",
    client: "Global Solutions",
    amount: 3200.00,
    issueDate: "2023-10-10",
    dueDate: "2023-10-25",
    status: "pending"
  },
  {
    id: "4",
    invoiceNumber: "INV-2023-004",
    client: "InnovateTech",
    amount: 4500.00,
    issueDate: "2023-09-15",
    dueDate: "2023-09-30",
    status: "overdue"
  },
  {
    id: "5",
    invoiceNumber: "INV-2023-005",
    client: "Digital Dynamics",
    amount: 2800.75,
    issueDate: "2023-10-15",
    dueDate: "2023-10-30",
    status: "pending"
  },
  {
    id: "6",
    invoiceNumber: "INV-2023-006",
    client: "Creative Solutions",
    amount: 1950.25,
    issueDate: "2023-10-20",
    dueDate: "2023-11-05",
    status: "pending"
  }
];

// Invoice status types for filtering
type Status = "All" | "Paid" | "Pending" | "Overdue";

export default function InvoicesPage() {
  const [filter, setFilter] = useState<Status>("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>(invoicesData);

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Filter invoices by status and search term
  const filteredInvoices = invoices.filter(invoice => {
    const matchesStatus = filter === "All" || 
      (filter === "Paid" && invoice.status === "paid") ||
      (filter === "Pending" && invoice.status === "pending") ||
      (filter === "Overdue" && invoice.status === "overdue");
    
    const matchesSearch = invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.client.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesStatus && matchesSearch;
  });

  // Download CSV of invoices
  const downloadInvoicesCSV = () => {
    const header = "ID,Invoice Number,Client,Amount,Issue Date,Due Date,Status\n";
    const csv = filteredInvoices.reduce((acc, invoice) => {
      return acc + `${invoice.id},"${invoice.invoiceNumber}","${invoice.client}",${invoice.amount},"${invoice.issueDate}","${invoice.dueDate}","${invoice.status}"\n`;
    }, header);
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'invoices.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
            <Check className="mr-1 h-3 w-3" /> Paid
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
            <Clock className="mr-1 h-3 w-3" /> Pending
          </Badge>
        );
      case 'overdue':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-200">
            <AlertCircle className="mr-1 h-3 w-3" /> Overdue
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={() => {}} variant="default" className="flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> New Invoice
          </Button>
          <Button onClick={downloadInvoicesCSV} variant="outline" className="flex items-center gap-1.5">
            <Download className="h-4 w-4" /> Download
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search invoices..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-start md:justify-end gap-2">
          <Button
            variant={filter === "All" ? "default" : "outline"}
            onClick={() => setFilter("All")}
            className="h-9"
          >
            All
          </Button>
          <Button
            variant={filter === "Paid" ? "default" : "outline"}
            onClick={() => setFilter("Paid")}
            className="h-9"
          >
            Paid
          </Button>
          <Button
            variant={filter === "Pending" ? "default" : "outline"}
            onClick={() => setFilter("Pending")}
            className="h-9"
          >
            Pending
          </Button>
          <Button
            variant={filter === "Overdue" ? "default" : "outline"}
            onClick={() => setFilter("Overdue")}
            className="h-9"
          >
            Overdue
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice No.</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Issue Date</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        {invoice.invoiceNumber}
                      </div>
                    </TableCell>
                    <TableCell>{invoice.client}</TableCell>
                    <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                    <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                    <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="relative">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setShowActionMenu(showActionMenu === invoice.id ? null : invoice.id)}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                        {showActionMenu === invoice.id && (
                          <div className="absolute right-0 mt-1 w-40 z-10 bg-white rounded-md shadow-lg overflow-hidden">
                            <div className="py-1">
                              <button className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center gap-2">
                                <Download className="h-4 w-4" /> Download PDF
                              </button>
                              <button className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center gap-2">
                                <Check className="h-4 w-4" /> Mark as Paid
                              </button>
                              <button className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center gap-2">
                                <X className="h-4 w-4" /> Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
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