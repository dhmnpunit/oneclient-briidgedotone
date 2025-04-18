"use client";

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Download, Plus, Search, ChevronDownIcon } from "lucide-react";
import { Input } from '@/components/ui/input';
import Avatar from "boring-avatars";

// Invoice status types for filtering
type Status = "All" | "Paid" | "Pending" | "Overdue";

// Sample invoice data
const invoicesData = [
  {
    id: "INV-2023-001",
    client: "Acme Corporation",
    clientName: "Ahmet Yilmaz",
    clientEmail: "ahmet@techsolutions.com",
    project: "Website Redesign",
    amount: "$2,500.00",
    issueDate: "Oct 1, 2023",
    dueDate: "Oct 15, 2023",
    status: "paid",
    avatarColors: ["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"]
  },
  {
    id: "INV-2023-002",
    client: "TechStart Inc",
    clientName: "Zeynep Ozturk",
    clientEmail: "zeynep@digitalmarketing.com",
    project: "Mobile App Development",
    amount: "$1,750.50",
    issueDate: "Oct 5, 2023",
    dueDate: "Oct 20, 2023",
    status: "paid",
    avatarColors: ["#A0B9C6", "#7A9CA5", "#6C7E8E", "#4B5A72", "#324267"]
  },
  {
    id: "INV-2023-003",
    client: "Global Solutions",
    clientName: "Mehmet Kaya",
    clientEmail: "mehmet@innovate.com",
    project: "SEO Optimization",
    amount: "$3,200.00",
    issueDate: "Oct 10, 2023",
    dueDate: "Oct 25, 2023",
    status: "pending",
    avatarColors: ["#F5BB9C", "#EE9480", "#EB6877", "#D83F87", "#A91CF0"]
  },
  {
    id: "INV-2023-004",
    client: "InnovateTech",
    clientName: "Ayse Demir",
    clientEmail: "ayse@creativedesigns.com",
    project: "Backend Development",
    amount: "$4,500.00",
    issueDate: "Sep 15, 2023",
    dueDate: "Sep 30, 2023",
    status: "overdue",
    avatarColors: ["#5E7CE2", "#72A1ED", "#7CCAED", "#92F2DA", "#B8F7D4"]
  },
  {
    id: "INV-2023-005",
    client: "Digital Dynamics",
    clientName: "Mustafa Celik",
    clientEmail: "mustafa@global.com",
    project: "Content Marketing",
    amount: "$2,800.75",
    issueDate: "Oct 15, 2023",
    dueDate: "Oct 30, 2023",
    status: "pending",
    avatarColors: ["#6FD08C", "#A2E665", "#CAF7CE", "#E2F6D3", "#F9F7D3"]
  }
];

export default function InvoicesPage() {
  const [filter, setFilter] = useState<Status>("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [localInvoicesData] = useState(invoicesData);

  // Function to render status badge
  const StatusBadge = ({ status }: { status: string }) => {
    if (status === "paid") {
      return <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Paid</span>;
    } else if (status === "pending") {
      return <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">Pending</span>;
    } else if (status === "overdue") {
      return <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">Overdue</span>;
    }
    return null;
  };

  // Download CSV of invoices
  const downloadInvoicesCSV = () => {
    // This function is kept for future functionality, but currently does nothing
    alert("Download functionality not available");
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

      <div className="bg-white border border-[#DDDDDD] rounded-lg overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr className="bg-[#F9F9F9]">
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Invoice ID
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Client
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Project
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Amount
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Issue Date
                <ChevronDownIcon className="h-4 w-4 inline-block ml-1" />
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Due Date
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                Status
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-[#707070] uppercase tracking-wider">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {localInvoicesData.map((invoice) => (
              <tr key={invoice.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#333333]">
                  {invoice.id}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full overflow-hidden mr-3">
                      <Avatar 
                        name={invoice.clientName}
                        variant="beam"
                        colors={invoice.avatarColors}
                        size={40}
                      />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#333333]">{invoice.client}</div>
                      <div className="text-xs text-[#707070]">{invoice.clientEmail}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[#333333]">
                  {invoice.project}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[#333333]">
                  {invoice.amount}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">
                  {invoice.issueDate}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[#707070]">
                  {invoice.dueDate}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <StatusBadge status={invoice.status} />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button className="text-gray-400 hover:text-gray-600">
                    <span className="text-xl leading-none">⋯</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
} 