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
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Download, Search, Folder } from "lucide-react"
import Link from "next/link"

// Mock Data (Replace with actual data fetching)
const documents = [
  { id: "d1", name: "Initial Brief v1.pdf", type: "PDF", size: "1.2 MB", uploaded: "2024-07-10", project: "E-commerce Platform", projectId: "p1", url: "#" },
  { id: "d2", name: "Wireframes_v2.fig", type: "FIG", size: "5.8 MB", uploaded: "2024-07-25", project: "Mobile App Design", projectId: "p2", url: "#" },
  { id: "d3", name: "Contract_Signed.pdf", type: "PDF", size: "800 KB", uploaded: "2024-05-01", project: "E-commerce Platform", projectId: "p1", url: "#" },
  { id: "d4", name: "Logo_Final_Assets.zip", type: "ZIP", size: "12.3 MB", uploaded: "2024-06-15", project: "Brand Identity Refresh", projectId: "p3", url: "#" },
  { id: "d5", name: "User_Flow_Diagram.png", type: "PNG", size: "350 KB", uploaded: "2024-07-20", project: "Mobile App Design", projectId: "p2", url: "#" },
];

const projects = [
    { id: "p1", name: "E-commerce Platform" },
    { id: "p2", name: "Mobile App Design" },
    { id: "p3", name: "Brand Identity Refresh" },
    { id: "p4", name: "Marketing Website" },
]

// Simple file type icon mapping (extend as needed)
const FileIcon = ({ type }: { type: string }) => {
  const iconClass = "h-5 w-5 text-muted-foreground mr-2";
  switch (type.toUpperCase()) {
    case 'PDF': return <FileText className={iconClass} />;
    case 'FIG': return <FileText className={iconClass} />; // Replace with Figma icon if available
    case 'ZIP': return <Folder className={iconClass} />; // Or a zip icon
    case 'PNG':
    case 'JPG':
    case 'JPEG':
    case 'GIF': return <FileText className={iconClass} />; // Replace with Image icon
    default: return <FileText className={iconClass} />;
  }
}

export default function ClientDocumentsPage() {
  // Add state for filtering/searching later
  // const [searchTerm, setSearchTerm] = useState("");
  // const [projectFilter, setProjectFilter] = useState("all");

  // const filteredDocuments = documents.filter(doc => 
  //   (projectFilter === "all" || doc.projectId === projectFilter) &&
  //   doc.name.toLowerCase().includes(searchTerm.toLowerCase())
  // );

  const filteredDocuments = documents; // Using all docs for now

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Documents</h1>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search documents..."
              className="pl-8 w-full"
              // value={searchTerm}
              // onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select 
            // value={projectFilter}
            // onValueChange={setProjectFilter}
            defaultValue="all"
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="border rounded-lg shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Uploaded</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDocuments.length > 0 ? (
              filteredDocuments.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center">
                      <FileIcon type={doc.type} />
                      {doc.name}
                    </div>
                  </TableCell>
                  <TableCell>
                      <Link href={`/client/projects/${doc.projectId}`} className="text-muted-foreground hover:underline">
                         {doc.project}
                      </Link>
                  </TableCell>
                  <TableCell>{doc.size}</TableCell>
                  <TableCell>{new Date(doc.uploaded).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" asChild>
                      <a href={doc.url} download={doc.name}> {/* Use actual URL */} 
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </a>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  No documents found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
} 