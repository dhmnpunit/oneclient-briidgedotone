"use client";

import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import DocumentsTable from "@/components/documents/DocumentsTable";

export default function AgencyMemberDocumentsPage() {
  const { user } = useUser();

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <p className="text-gray-600">Please sign in to view documents.</p>
        </div>
      </div>
    );
  }

  return <DocumentsTable userRole="agency_member" />;
}