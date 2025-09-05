"use client";

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { formatCurrency } from '@/lib/utils';

interface InvoiceCreationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export default function InvoiceCreationPanel({ isOpen, onClose }: InvoiceCreationPanelProps) {
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Get current user info for defaults
  const currentUserInfo = useQuery(api.users.getCurrentUser);
  
  // Company info state (editable)
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyCity, setCompanyCity] = useState('');
  const [companyState, setCompanyState] = useState('');
  const [companyZip, setCompanyZip] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [showCompanyInfo, setShowCompanyInfo] = useState(false);
  
  // Form state
  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [discount, setDiscount] = useState('');
  const [notes, setNotes] = useState('');
  // const [termsAndConditions, setTermsAndConditions] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: '1', description: '', quantity: 1, unitPrice: 0, total: 0 }
  ]);
  
  // Get clients for dropdown
  const clients = useQuery(
    api.projects.getClientsForOwner,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Get projects for dropdown (optional)
  const projects = useQuery(
    api.projects.getProjectsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Create invoice mutation
  const createInvoice = useMutation(api.invoices.createInvoice);
  
  // Calculate totals
  const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);
  const taxAmount = taxRate ? subtotal * (parseFloat(taxRate) / 100) : 0;
  const discountAmount = discount ? parseFloat(discount) : 0;
  const total = subtotal + taxAmount - discountAmount;
  
  // Set default company info when user data loads
  useEffect(() => {
    if (currentUserInfo && !companyName) {
      setCompanyName(currentUserInfo.company || currentUserInfo.name || '');
      setCompanyAddress(currentUserInfo.address || '');
      setCompanyCity(currentUserInfo.city || '');
      setCompanyState(currentUserInfo.state || '');
      setCompanyZip(currentUserInfo.zip || '');
      setCompanyEmail(currentUserInfo.email || '');
    }
  }, [currentUserInfo]);
  
  // Reset form when panel closes
  useEffect(() => {
    if (!isOpen) {
      setClientId('');
      setProjectId('');
      setDueDate('');
      setTaxRate('');
      setDiscount('');
      setNotes('');
      // setTermsAndConditions('');
      setLineItems([{ id: '1', description: '', quantity: 1, unitPrice: 0, total: 0 }]);
      setShowCompanyInfo(false);
    }
  }, [isOpen]);
  
  // Reset project selection when client changes
  useEffect(() => {
    setProjectId('');
  }, [clientId]);
  
  // Update line item
  const updateLineItem = (id: string, field: keyof LineItem, value: string | number) => {
    setLineItems(items => 
      items.map(item => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === 'quantity' || field === 'unitPrice') {
            updated.total = updated.quantity * updated.unitPrice;
          }
          return updated;
        }
        return item;
      })
    );
  };
  
  // Add line item
  const addLineItem = () => {
    const newId = (Math.max(...lineItems.map(item => parseInt(item.id))) + 1).toString();
    setLineItems([...lineItems, { id: newId, description: '', quantity: 1, unitPrice: 0, total: 0 }]);
  };
  
  // Remove line item
  const removeLineItem = (id: string) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter(item => item.id !== id));
    }
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!clientId || !projectId || !dueDate || lineItems.some(item => !item.description || item.unitPrice <= 0)) {
      alert('Please fill in all required fields');
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // Prepare line items for submission
      const items = lineItems.map(item => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      }));
      
      // Create invoice
      await createInvoice({
        clientId,
        projectId,
        dueDate: new Date(dueDate).getTime(),
        taxRate: taxRate ? parseFloat(taxRate) : undefined,
        notes: notes || undefined,
        items,
        // Pass company info (only if different from defaults)
        companyName: companyName,
        companyAddress: companyAddress,
        companyCity: companyCity,
        companyState: companyState,
        companyZip: companyZip,
        companyEmail: companyEmail,
      });
      
      // Close panel on success
      onClose();
    } catch (error) {
      console.error('Error creating invoice:', error);
      alert('Failed to create invoice');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Get minimum date for due date input (tomorrow)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];
  
  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={onClose}
        />
      )}
      
      {/* Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[600px] h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <form onSubmit={handleSubmit} className="h-full flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#DDDDDD]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[#333333]">Create New Invoice</h2>
              <button 
                type="button"
                onClick={onClose} 
                className="text-[#707070] hover:text-[#333333]"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>
          
          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="space-y-6">
              {/* Company Info Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-sm font-medium text-[#333333]">
                    Your Company Info
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCompanyInfo(!showCompanyInfo)}
                    className="text-xs text-blue-600 hover:text-blue-700"
                  >
                    {showCompanyInfo ? 'Hide' : 'Edit'}
                  </Button>
                </div>
                
                {!showCompanyInfo ? (
                  <div className="bg-gray-50 p-3 rounded-md border border-gray-200">
                    <div className="text-sm font-medium text-gray-900">
                      {companyName || 'Your Company Name'}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">
                      {companyAddress || '123 Business Street'}
                    </div>
                    <div className="text-xs text-gray-600">
                      {companyCity && companyState ? `${companyCity}, ${companyState} ${companyZip}` : 'City, State 12345'}
                    </div>
                    <div className="text-xs text-gray-600">
                      {companyEmail || 'contact@yourcompany.com'}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 p-3 bg-gray-50 rounded-md border border-gray-200">
                    <Input
                      placeholder="Company Name"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="text-sm"
                    />
                    <Input
                      placeholder="Address"
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      className="text-sm"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <Input
                        placeholder="City"
                        value={companyCity}
                        onChange={(e) => setCompanyCity(e.target.value)}
                        className="text-sm"
                      />
                      <Input
                        placeholder="State"
                        value={companyState}
                        onChange={(e) => setCompanyState(e.target.value)}
                        className="text-sm"
                      />
                      <Input
                        placeholder="ZIP"
                        value={companyZip}
                        onChange={(e) => setCompanyZip(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                    <Input
                      type="email"
                      placeholder="Email"
                      value={companyEmail}
                      onChange={(e) => setCompanyEmail(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                )}
              </div>
              
              {/* Client Selection */}
              <div>
                <Label htmlFor="client" className="text-sm font-medium text-[#333333]">
                  Client <span className="text-red-500">*</span>
                </Label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger className="mt-1 border-[#DDDDDD]">
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients?.map(client => (
                      <SelectItem key={client.id} value={client.id}>
                        <div>
                          <div className="font-medium">{client.name}</div>
                          <div className="text-xs text-[#707070]">{client.email}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {/* Project Selection */}
              <div>
                <Label htmlFor="project" className="text-sm font-medium text-[#333333]">
                  Project <span className="text-red-500">*</span>
                </Label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger className="mt-1 border-[#DDDDDD]">
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects?.filter(p => p.clientId === clientId).map(project => (
                      <SelectItem key={project._id} value={project._id}>
                        {project.title}
                      </SelectItem>
                    ))}
                    {!projects?.some(p => p.clientId === clientId) && clientId && (
                      <div className="px-3 py-2 text-sm text-[#707070]">
                        No projects found for this client
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>
              
              {/* Due Date */}
              <div>
                <Label htmlFor="dueDate" className="text-sm font-medium text-[#333333]">
                  Due Date <span className="text-red-500">*</span>
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="dueDate"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    min={minDate}
                    className="border-[#DDDDDD] pr-10"
                    required
                  />
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#707070] pointer-events-none" />
                </div>
              </div>
              
              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-sm font-medium text-[#333333]">
                    Line Items <span className="text-red-500">*</span>
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addLineItem}
                    className="h-8"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Item
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {lineItems.map((item) => (
                    <div key={item.id} className="border border-[#DDDDDD] rounded-lg p-4 bg-[#F9F9F9]">
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-12">
                          <Input
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) => updateLineItem(item.id, 'description', e.target.value)}
                            className="bg-white border-[#DDDDDD]"
                            required
                          />
                        </div>
                        <div className="col-span-3">
                          <Input
                            type="number"
                            placeholder="Qty"
                            value={item.quantity}
                            onChange={(e) => updateLineItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                            min="1"
                            className="bg-white border-[#DDDDDD]"
                            required
                          />
                        </div>
                        <div className="col-span-4">
                          <Input
                            type="number"
                            placeholder="Unit Price"
                            value={item.unitPrice || ''}
                            onChange={(e) => updateLineItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                            min="0"
                            step="0.01"
                            className="bg-white border-[#DDDDDD]"
                            required
                          />
                        </div>
                        <div className="col-span-4">
                          <Input
                            type="text"
                            value={formatCurrency(item.total)}
                            readOnly
                            className="bg-gray-100 border-[#DDDDDD]"
                          />
                        </div>
                        <div className="col-span-1 flex items-center justify-center">
                          {lineItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLineItem(item.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Tax Rate */}
              <div>
                <Label htmlFor="taxRate" className="text-sm font-medium text-[#333333]">
                  Tax Rate (%) <span className="text-[#707070]">(Optional)</span>
                </Label>
                <Input
                  id="taxRate"
                  type="number"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="10"
                  className="mt-1 border-[#DDDDDD]"
                />
              </div>
              
              {/* Discount */}
              <div>
                <Label htmlFor="discount" className="text-sm font-medium text-[#333333]">
                  Discount <span className="text-[#707070]">(Optional)</span>
                </Label>
                <Input
                  id="discount"
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="mt-1 border-[#DDDDDD]"
                />
              </div>
              
              {/* Notes */}
              <div>
                <Label htmlFor="notes" className="text-sm font-medium text-[#333333]">
                  Notes <span className="text-[#707070]">(Optional)</span>
                </Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any additional notes..."
                  rows={3}
                  className="mt-1 border-[#DDDDDD]"
                />
              </div>
              
              {/* Total Summary */}
              <div className="border border-[#DDDDDD] rounded-lg p-4 bg-[#F9F9F9]">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#707070]">Subtotal</span>
                    <span className="text-[#333333]">{formatCurrency(subtotal)}</span>
                  </div>
                  {taxRate && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#707070]">Tax ({taxRate}%)</span>
                      <span className="text-[#333333]">{formatCurrency(taxAmount)}</span>
                    </div>
                  )}
                  {discount && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#707070]">Discount</span>
                      <span className="text-[#333333]">-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  <div className="border-t border-[#DDDDDD] pt-2 flex justify-between">
                    <span className="font-semibold text-[#333333]">Total</span>
                    <span className="font-semibold text-[#333333]">{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Footer */}
          <div className="border-t border-[#DDDDDD] px-6 py-4 bg-white">
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : 'Create Invoice'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}