"use client";

import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";

export default function TestInvoicePage() {
  const { user, isLoaded } = useUser();
  
  // Test basic connectivity
  const schemaTest = useQuery(api.invoices.testInvoiceSchema);
  
  // Test invoice creation
  const createInvoice = useMutation(api.invoices.createInvoice);
  
  // Test invoice listing (get all invoices for testing)
  const allInvoices = useQuery(api.invoices.getAllInvoices);
  
  // Show login prompt if not authenticated
  if (!isLoaded) {
    return <div className="p-6">Loading...</div>;
  }
  
  if (!user) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Invoice System Test</h1>
        <p className="mt-4">Please sign in to test the invoice system.</p>
      </div>
    );
  }

  const handleCreateTestInvoice = async () => {
    try {
      const invoiceId = await createInvoice({
        clientId: "test-client",
        items: [
          {
            description: "Test Service",
            quantity: 1,
            unitPrice: 100,
          },
        ],
        dueDate: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days from now
        taxRate: 10,
        notes: "Test invoice created from test page",
      });
      
      console.log("Created invoice:", invoiceId);
      alert("Test invoice created successfully!");
    } catch (error) {
      console.error("Error creating invoice:", error);
      alert("Error creating invoice: " + error.message);
    }
  };

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Invoice System Test</h1>
      
      <div className="space-y-4">
        <div className="border p-4 rounded-lg">
          <h2 className="text-lg font-semibold">Schema Test</h2>
          {schemaTest ? (
            <div className="mt-2">
              <p className="text-green-600">{schemaTest.message}</p>
              <pre className="mt-2 text-sm bg-gray-100 p-2 rounded">
                {JSON.stringify(schemaTest.counts, null, 2)}
              </pre>
            </div>
          ) : (
            <p>Loading...</p>
          )}
        </div>

        <div className="border p-4 rounded-lg">
          <h2 className="text-lg font-semibold">Create Test Invoice</h2>
          <Button onClick={handleCreateTestInvoice} className="mt-2">
            Create Test Invoice
          </Button>
        </div>

        <div className="border p-4 rounded-lg">
          <h2 className="text-lg font-semibold">All Invoices</h2>
          {allInvoices !== undefined ? (
            <div className="mt-2">
              <p>Found {allInvoices.length} invoices</p>
              {allInvoices.length > 0 && (
                <pre className="mt-2 text-sm bg-gray-100 p-2 rounded max-h-40 overflow-auto">
                  {JSON.stringify(allInvoices, null, 2)}
                </pre>
              )}
            </div>
          ) : (
            <p>Loading...</p>
          )}
        </div>
      </div>
    </div>
  );
}