"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  CreditCard, 
  Calendar, 
  Download, 
  Plus, 
  FileText, 
  MoreHorizontal, 
  Settings, 
  ChevronRight,
  Check,
  AlertCircle,
  Clock
} from "lucide-react";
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

// Define the payment method interface
interface PaymentMethod {
  id: string;
  type: 'visa' | 'mastercard' | 'amex';
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

// Define the transaction interface
interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: 'success' | 'pending' | 'failed';
}

// Sample payment methods
const paymentMethodsData: PaymentMethod[] = [
  {
    id: "1",
    type: 'visa',
    last4: '4242',
    expMonth: 12,
    expYear: 2025,
    isDefault: true,
  },
  {
    id: "2",
    type: 'mastercard',
    last4: '5555',
    expMonth: 3,
    expYear: 2024,
    isDefault: false,
  }
];

// Sample transaction history
const transactionHistoryData: Transaction[] = [
  {
    id: "1",
    date: "2023-10-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  },
  {
    id: "2",
    date: "2023-09-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  },
  {
    id: "3",
    date: "2023-08-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  },
  {
    id: "4",
    date: "2023-07-01",
    description: "Payment failed - Business Plan",
    amount: 49.99,
    status: "failed"
  },
  {
    id: "5",
    date: "2023-06-01",
    description: "Monthly subscription - Business Plan",
    amount: 49.99,
    status: "success"
  }
];

export default function BillingPage() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(paymentMethodsData);
  const [transactions, setTransactions] = useState<Transaction[]>(transactionHistoryData);
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  const [newCard, setNewCard] = useState({
    cardNumber: '',
    cardholderName: '',
    expiryDate: '',
    cvc: ''
  });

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

  // Get card brand icon
  const getCardBrandIcon = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'visa':
        return '💳';
      case 'mastercard':
        return '💳';
      case 'amex':
        return '💳';
      default:
        return '💳';
    }
  };

  // Format card expiry
  const formatCardExpiry = (month: number, year: number) => {
    return `${month.toString().padStart(2, '0')}/${year.toString().substring(2)}`;
  };

  // Get status badge
  const getStatusBadge = (status: Transaction['status']) => {
    switch (status) {
      case 'success':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
            <Check className="mr-1 h-3 w-3" /> Success
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
            <Clock className="mr-1 h-3 w-3" /> Pending
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-200">
            <AlertCircle className="mr-1 h-3 w-3" /> Failed
          </Badge>
        );
      default:
        return null;
    }
  };

  // Set default payment method
  const setDefaultPaymentMethod = (id: string) => {
    setPaymentMethods(paymentMethods.map(method => ({
      ...method,
      isDefault: method.id === id
    })));
  };

  // Handle remove payment method
  const removePaymentMethod = (id: string) => {
    setPaymentMethods(paymentMethods.filter(method => method.id !== id));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Billing & Subscriptions</h1>
        <Button 
          onClick={() => setShowAddPaymentMethod(!showAddPaymentMethod)}
          variant="outline" 
          className="flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Add Payment Method
        </Button>
      </div>

      {/* Current Subscription */}
      <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
        <CardHeader>
          <CardTitle>Business Plan</CardTitle>
          <CardDescription className="text-blue-100">
            Your subscription will renew on Nov 1, 2023
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="text-3xl font-bold">$49.99<span className="text-base font-normal">/month</span></div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" className="text-blue-600">
                Change Plan
              </Button>
              <Button variant="outline" size="sm" className="bg-transparent border-white text-white hover:bg-white hover:text-blue-600">
                Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h2 className="text-xl font-semibold mb-4">Payment Methods</h2>
          {paymentMethods.map((method) => (
            <Card key={method.id} className="mb-4">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">{getCardBrandIcon(method.type)}</div>
                    <div>
                      <div className="font-medium">
                        {method.type.charAt(0).toUpperCase() + method.type.slice(1)} ending in {method.last4}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Expires {formatCardExpiry(method.expMonth, method.expYear)}
                      </div>
                    </div>
                    {method.isDefault && (
                      <Badge className="ml-2">Default</Badge>
                    )}
                  </div>
                  <div className="relative">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    <div className="absolute right-0 mt-1 w-48 z-10 bg-white rounded-md shadow-lg overflow-hidden hidden">
                      <div className="py-1">
                        {!method.isDefault && (
                          <button 
                            className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                            onClick={() => setDefaultPaymentMethod(method.id)}
                          >
                            <Check className="h-4 w-4" /> Set as Default
                          </button>
                        )}
                        <button 
                          className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                          onClick={() => removePaymentMethod(method.id)}
                        >
                          <AlertCircle className="h-4 w-4" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {showAddPaymentMethod && (
            <Card>
              <CardHeader>
                <CardTitle>Add New Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <form className="space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="cardNumber">Card Number</Label>
                    <Input 
                      id="cardNumber" 
                      placeholder="1234 5678 9012 3456" 
                      value={newCard.cardNumber}
                      onChange={(e) => setNewCard({...newCard, cardNumber: e.target.value})}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cardholderName">Cardholder Name</Label>
                    <Input 
                      id="cardholderName" 
                      placeholder="John Doe" 
                      value={newCard.cardholderName}
                      onChange={(e) => setNewCard({...newCard, cardholderName: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="expiryDate">Expiry Date</Label>
                      <Input 
                        id="expiryDate" 
                        placeholder="MM/YY" 
                        value={newCard.expiryDate}
                        onChange={(e) => setNewCard({...newCard, expiryDate: e.target.value})}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="cvc">CVC</Label>
                      <Input 
                        id="cvc" 
                        placeholder="123" 
                        type="password" 
                        maxLength={4}
                        value={newCard.cvc}
                        onChange={(e) => setNewCard({...newCard, cvc: e.target.value})}
                      />
                    </div>
                  </div>
                </form>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => setShowAddPaymentMethod(false)}>Cancel</Button>
                <Button>Add Card</Button>
              </CardFooter>
            </Card>
          )}
        </div>

        {/* Billing History */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Billing History</h2>
            <Button variant="outline" size="sm" className="flex items-center gap-1.5">
              <Download className="h-4 w-4" /> Download All
            </Button>
          </div>
          
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>{formatDate(transaction.date)}</TableCell>
                      <TableCell>{transaction.description}</TableCell>
                      <TableCell>{formatCurrency(transaction.amount)}</TableCell>
                      <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                      <TableCell>
                        {transaction.status === 'success' && (
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 