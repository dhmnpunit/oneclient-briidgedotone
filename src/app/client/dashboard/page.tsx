"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Button } from "@/components/ui/button" // Removed unused import
import { Badge } from "@/components/ui/badge"
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar" // Removed unused imports
import { Progress } from "@/components/ui/progress"
import { List, Package, MessageSquare, FileText, DollarSign } from "lucide-react"
import Link from "next/link"

// Mock Data (Replace with actual data fetching)
const activeProjects = [
  { id: "p1", name: "E-commerce Platform", progress: 75, status: "In Progress", dueDate: "2024-09-15" },
  { id: "p2", name: "Mobile App Design", progress: 30, status: "Planning", dueDate: "2024-11-01" },
]
const unreadMessages = 3;
const pendingInvoices = 1;
const recentActivity = [
  { id: "a1", type: "task_completed", description: "Task 'User Authentication' marked complete on E-commerce Platform.", timestamp: "2 hours ago" },
  { id: "a2", type: "file_uploaded", description: "Document 'Initial Wireframes v2' uploaded for Mobile App Design.", timestamp: "1 day ago" },
  { id: "a3", type: "message_received", description: "New message from John Doe regarding E-commerce Platform.", timestamp: "2 days ago" },
];

export default function ClientDashboardPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Overview Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProjects.length}</div>
            <Link href="/client/projects" className="text-xs text-muted-foreground hover:underline">
              View all projects
            </Link>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unread Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unreadMessages}</div>
             <Link href="/client/messages" className="text-xs text-muted-foreground hover:underline">
              Go to inbox
            </Link>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingInvoices}</div>
             <Link href="/client/billing" className="text-xs text-muted-foreground hover:underline">
              View billing details
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Active Projects Quick View */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Ongoing Projects</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeProjects.length > 0 ? (
            activeProjects.map((project) => (
              <div key={project.id} className="flex items-center justify-between gap-4 p-3 bg-muted/50 rounded-md">
                <div className="flex flex-col">
                  <Link href={`/client/projects/${project.id}`} className="font-medium hover:underline">{project.name}</Link>
                  <span className="text-sm text-muted-foreground">Due: {new Date(project.dueDate).toLocaleDateString()}</span>
                </div>
                <div className="w-1/3">
                   <Progress value={project.progress} className="h-2" />
                   <span className="text-xs text-muted-foreground">{project.progress}% Complete</span>
                </div>
                <Badge variant="outline">{project.status}</Badge>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No active projects at the moment.</p>
          )}
        </CardContent>
      </Card>
      
      {/* Recent Activity Feed */}
      <Card className="shadow-sm">
         <CardHeader>
           <CardTitle>Recent Activity</CardTitle>
         </CardHeader>
         <CardContent>
           <div className="space-y-4">
             {recentActivity.map((activity) => (
               <div key={activity.id} className="flex items-start gap-3">
                 <div className="mt-1">
                    {activity.type === 'task_completed' && <List className="h-4 w-4 text-green-500" />}
                    {activity.type === 'file_uploaded' && <FileText className="h-4 w-4 text-blue-500" />}
                    {activity.type === 'message_received' && <MessageSquare className="h-4 w-4 text-purple-500" />}
                 </div>
                 <div className="flex-1">
                   <p className="text-sm">{activity.description}</p>
                   <p className="text-xs text-muted-foreground">{activity.timestamp}</p>
                 </div>
               </div>
             ))}
           </div>
         </CardContent>
       </Card>
    </div>
  )
} 