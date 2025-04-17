"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Plus,
  Filter,
  Download,
  FileText,
  Calendar,
  CreditCard,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  ChevronRight,
  MoreHorizontal
} from "lucide-react";
import Link from 'next/link';
import { mockFreelancer, mockProjects, mockInvoices, mockClients } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function FreelancerInvoicesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  
  const freelancerData = mockFreelancer;
  
  // Filter invoices for this freelancer
  const freelancerInvoices = mockInvoices.filter(invoice => 
    invoice.createdById === freelancerData.id
  );

  // Format date function
  const formatDate = (date: Date) => {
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
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Calculate days overdue
  const getDaysOverdue = (dueDate: Date) => {
    const today = new Date();
    const diffTime = today.getTime() - dueDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  // Get client name by id
  const getClientName = (clientId: string) => {
    const client = mockClients.find(c => c.id === clientId);
    return client ? client.name : 'Unknown Client';
  };

  // Get client avatar by id
  const getClientAvatar = (clientId: string) => {
    const client = mockClients.find(c => c.id === clientId);
    return client ? client.avatar : '';
  };

  // Filter invoices by search term and status
  let filteredInvoices = freelancerInvoices.filter(invoice => {
    const matchesSearch = 
      invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getClientName(invoice.clientId).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    
    // Date filter logic
    let matchesDate = true;
    const currentDate = new Date();
    
    if (dateFilter === 'last-30-days') {
      const thirtyDaysAgo = new Date(currentDate);
      thirtyDaysAgo.setDate(currentDate.getDate() - 30);
      matchesDate = invoice.createdAt >= thirtyDaysAgo;
    } else if (dateFilter === 'last-90-days') {
      const ninetyDaysAgo = new Date(currentDate);
      ninetyDaysAgo.setDate(currentDate.getDate() - 90);
      matchesDate = invoice.createdAt >= ninetyDaysAgo;
    } else if (dateFilter === 'this-year') {
      matchesDate = invoice.createdAt.getFullYear() === currentDate.getFullYear();
    }
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  // Sort invoices by date (newest first)
  filteredInvoices.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  // Get status badge
  const getStatusBadge = (status: string) => {
    let className = '';
    let icon = null;
    
    switch(status) {
      case 'paid':
        className = 'bg-green-50 text-green-700 border-green-200';
        icon = <CheckCircle className="h-3.5 w-3.5 mr-1" />;
        break;
      case 'pending':
        className = 'bg-yellow-50 text-yellow-700 border-yellow-200';
        icon = <Clock className="h-3.5 w-3.5 mr-1" />;
        break;
      case 'overdue':
        className = 'bg-red-50 text-red-700 border-red-200';
        icon = <AlertCircle className="h-3.5 w-3.5 mr-1" />;
        break;
      case 'cancelled':
        className = 'bg-gray-50 text-gray-700 border-gray-200';
        icon = <XCircle className="h-3.5 w-3.5 mr-1" />;
        break;
      default:
        className = 'bg-gray-50 text-gray-700 border-gray-200';
    }
    
    return (
      <Badge variant="outline" className={cn(className, 'capitalize flex items-center')}>
        {icon}
        {status}
      </Badge>
    );
  };

  // Calculate total amounts
  const totalPaid = freelancerInvoices
    .filter(inv => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.amount, 0);
  
  const totalPending = freelancerInvoices
    .filter(inv => inv.status === 'pending')
    .reduce((sum, inv) => sum + inv.amount, 0);
  
  const totalOverdue = freelancerInvoices
    .filter(inv => inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.amount, 0);
  
  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
        <div className="flex items-center gap-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Create Invoice
          </Button>
        </div>
      </div>

      {/* Invoice summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Paid
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalPaid)}</div>
            <p className="text-xs text-muted-foreground">
              {freelancerInvoices.filter(inv => inv.status === 'paid').length} invoices paid
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Payment
            </CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalPending)}</div>
            <p className="text-xs text-muted-foreground">
              {freelancerInvoices.filter(inv => inv.status === 'pending').length} invoices pending
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Overdue
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalOverdue)}</div>
            <p className="text-xs text-muted-foreground">
              {freelancerInvoices.filter(inv => inv.status === 'overdue').length} invoices overdue
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and search */}
      <div className="flex flex-col sm:flex-row gap-4">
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
        <div className="flex gap-2">
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
          
          <select 
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="last-30-days">Last 30 Days</option>
            <option value="last-90-days">Last 90 Days</option>
            <option value="this-year">This Year</option>
          </select>
          
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Invoices table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Issue Date</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map(invoice => {
                  const daysOverdue = invoice.status === 'overdue' ? getDaysOverdue(invoice.dueDate) : null;
                  
                  return (
                    <TableRow key={invoice.id}>
                      <TableCell>
                        <div className="font-medium">{invoice.invoiceNumber}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <img src={getClientAvatar(invoice.clientId)} alt={getClientName(invoice.clientId)} />
                          </Avatar>
                          <span>{getClientName(invoice.clientId)}</span>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(invoice.createdAt)}</TableCell>
                      <TableCell>
                        <div className={invoice.status === 'overdue' ? "text-red-600" : ""}>
                          {formatDate(invoice.dueDate)}
                          {daysOverdue && (
                            <div className="text-xs text-red-600">
                              {daysOverdue} days overdue
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                      <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem>
                              <Link href={`/freelancer/invoices/${invoice.id}`} className="flex items-center w-full">
                                View Invoice
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="h-4 w-4 mr-2" /> Download PDF
                            </DropdownMenuItem>
                            {invoice.status === 'pending' && (
                              <DropdownMenuItem>
                                <CheckCircle className="h-4 w-4 mr-2" /> Mark as Paid
                              </DropdownMenuItem>
                            )}
                            {(invoice.status === 'pending' || invoice.status === 'overdue') && (
                              <DropdownMenuItem>
                                <CreditCard className="h-4 w-4 mr-2" /> Send Reminder
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600">
                              <XCircle className="h-4 w-4 mr-2" /> 
                              {invoice.status === 'cancelled' ? 'Delete Invoice' : 'Cancel Invoice'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10">
                    <FileText className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                    <h3 className="text-base font-medium">No invoices found</h3>
                    <p className="text-muted-foreground">No invoices matching your search criteria.</p>
                    <Button className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Invoice
                    </Button>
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