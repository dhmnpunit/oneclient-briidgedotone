"use client";

import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Filter, 
  Plus, 
  Search, 
  Clock, 
  Users, 
  CheckCircle2,
  GitBranch,
  Github,
  MessageSquare,
  Star,
  CalendarDays 
} from "lucide-react";
import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Project interface
interface Project {
  id: string;
  title: string;
  description: string;
  progress: number;
  dueDate: string;
  status: "In Progress" | "Completed" | "On Hold" | "Planned";
  client: {
    name: string;
    avatar: string;
  };
  contributors: Array<{
    name: string;
    image?: string;
  }>;
  tasks: Array<{
    title: string;
    completed: boolean;
  }>;
  totalTasks: number;
  completedTasks: number;
  startDate: string;
  lastUpdated: string;
}

// Mock projects data
const mockProjects: Project[] = [
  {
    id: "1",
    title: "Website Redesign",
    description: "Complete redesign of the corporate website with new branding",
    progress: 75,
    dueDate: "2023-12-15",
    status: "In Progress",
    client: {
      name: "Acme Corp",
      avatar: "/avatars/placeholder.svg",
    },
    contributors: [
      { name: "Ali Demir", image: "/avatars/ali-demir.jpg" },
      { name: "Zeynep Ozturk", image: "/avatars/zeynep-ozturk.jpg" },
      { name: "Ahmet Yilmaz", image: "/avatars/ahmet-yilmaz.jpg" },
    ],
    tasks: [
      { title: "Design Homepage", completed: true },
      { title: "Create Component Library", completed: true },
      { title: "Implement Responsive Layout", completed: true },
      { title: "Content Migration", completed: false },
      { title: "Launch Preparation", completed: false },
    ],
    totalTasks: 5,
    completedTasks: 3,
    startDate: "2023-09-01",
    lastUpdated: "2 days ago",
  },
  {
    id: "2",
    title: "Mobile App Development",
    description: "Cross-platform mobile application for customer engagement",
    progress: 40,
    dueDate: "2024-01-30",
    status: "In Progress",
    client: {
      name: "TechStart",
      avatar: "/avatars/placeholder.svg",
    },
    contributors: [
      { name: "Sercan Yayla", image: "/avatars/sercan-yayla.jpg" },
      { name: "Yusuf Hilmi", image: "/avatars/yusuf-hilmi.jpg" },
      { name: "Emre Kara", image: "/avatars/emre-kara.jpg" },
    ],
    tasks: [
      { title: "UI/UX Design", completed: true },
      { title: "Frontend Development", completed: true },
      { title: "Backend Integration", completed: false },
      { title: "Authentication System", completed: false },
      { title: "Testing & Deployment", completed: false },
    ],
    totalTasks: 5,
    completedTasks: 2,
    startDate: "2023-10-15",
    lastUpdated: "5 days ago",
  },
  {
    id: "3",
    title: "Brand Identity Package",
    description: "Complete branding package including logo, guidelines and assets",
    progress: 100,
    dueDate: "2023-11-10",
    status: "Completed",
    client: {
      name: "GreenLife",
      avatar: "/avatars/placeholder.svg",
    },
    contributors: [
      { name: "Ali Demir", image: "/avatars/ali-demir.jpg" },
      { name: "Zeynep Ozturk", image: "/avatars/zeynep-ozturk.jpg" },
    ],
    tasks: [
      { title: "Logo Design", completed: true },
      { title: "Brand Guidelines", completed: true },
      { title: "Visual Assets", completed: true },
      { title: "Brand Implementation", completed: true },
    ],
    totalTasks: 4,
    completedTasks: 4,
    startDate: "2023-08-15",
    lastUpdated: "2 weeks ago",
  },
  {
    id: "4",
    title: "Marketing Campaign",
    description: "Q4 marketing campaign for product launch across all channels",
    progress: 0,
    dueDate: "2024-02-28",
    status: "Planned",
    client: {
      name: "InnovateTech",
      avatar: "/avatars/placeholder.svg",
    },
    contributors: [
      { name: "Yusuf Hilmi", image: "/avatars/yusuf-hilmi.jpg" },
      { name: "Emre Kara", image: "/avatars/emre-kara.jpg" },
    ],
    tasks: [
      { title: "Campaign Strategy", completed: false },
      { title: "Content Creation", completed: false },
      { title: "Media Planning", completed: false },
      { title: "Performance Analytics", completed: false },
    ],
    totalTasks: 4,
    completedTasks: 0,
    startDate: "2024-01-15",
    lastUpdated: "Not started",
  },
  {
    id: "5",
    title: "E-commerce Platform",
    description: "Custom e-commerce solution with inventory management",
    progress: 60,
    dueDate: "2024-03-15",
    status: "In Progress",
    client: {
      name: "FashionForward",
      avatar: "/avatars/placeholder.svg",
    },
    contributors: [
      { name: "Ahmet Yilmaz", image: "/avatars/ahmet-yilmaz.jpg" },
      { name: "Sercan Yayla", image: "/avatars/sercan-yayla.jpg" },
      { name: "Ali Demir", image: "/avatars/ali-demir.jpg" },
    ],
    tasks: [
      { title: "Platform Architecture", completed: true },
      { title: "Frontend Development", completed: true },
      { title: "Payment Integration", completed: true },
      { title: "Inventory System", completed: false },
      { title: "User Testing", completed: false },
      { title: "Launch Preparation", completed: false },
    ],
    totalTasks: 6,
    completedTasks: 3,
    startDate: "2023-11-01",
    lastUpdated: "1 week ago",
  },
  {
    id: "6",
    title: "Annual Report Design",
    description: "Design and layout of annual report for investors",
    progress: 20,
    dueDate: "2024-01-20",
    status: "On Hold",
    client: {
      name: "Global Finance",
      avatar: "/avatars/placeholder.svg",
    },
    contributors: [
      { name: "Zeynep Ozturk", image: "/avatars/zeynep-ozturk.jpg" },
    ],
    tasks: [
      { title: "Content Analysis", completed: true },
      { title: "Design Concept", completed: false },
      { title: "Layout Development", completed: false },
      { title: "Data Visualization", completed: false },
      { title: "Final Delivery", completed: false },
    ],
    totalTasks: 5,
    completedTasks: 1,
    startDate: "2023-12-01",
    lastUpdated: "3 days ago",
  },
];

export default function ProjectsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  // Filter projects based on search term and status
  const filteredProjects = mockProjects.filter((project) => {
    const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          project.client.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || project.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const toggleExpand = (projectId: string) => {
    if (expandedProject === projectId) {
      setExpandedProject(null);
    } else {
      setExpandedProject(projectId);
    }
  };

  // Status badge colors
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "In Progress":
        return "bg-blue-100 text-blue-600";
      case "Completed":
        return "bg-green-100 text-green-600";
      case "On Hold":
        return "bg-amber-100 text-amber-600";
      case "Planned":
        return "bg-purple-100 text-purple-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground">Manage and track all your agency projects</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button size="sm">
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Select
            value={statusFilter}
            onValueChange={setStatusFilter}
          >
            <SelectTrigger className="w-[180px]">
              <div className="flex items-center">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="On Hold">On Hold</SelectItem>
              <SelectItem value="Planned">Planned</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="bg-background border rounded-lg p-8 text-center">
          <h3 className="text-lg font-medium">No projects found</h3>
          <p className="text-muted-foreground mt-1">Try adjusting your search or filter criteria.</p>
          <Button className="mt-4" variant="outline" onClick={() => {
            setSearchTerm("");
            setStatusFilter("all");
          }}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <Card
              key={project.id}
              className="w-full transition-all duration-300 hover:shadow-lg cursor-pointer"
              onClick={() => toggleExpand(project.id)}
            >
              <CardHeader className="space-y-1">
                <div className="flex justify-between items-start w-full">
                  <div className="space-y-2">
                    <Badge
                      variant="secondary"
                      className={getStatusBadgeClass(project.status)}
                    >
                      {project.status}
                    </Badge>
                    <h3 className="text-xl font-semibold">{project.title}</h3>
                  </div>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={project.client.avatar} alt={project.client.name} />
                    <AvatarFallback>{project.client.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                </div>
                <p className="text-sm text-muted-foreground">{project.description}</p>
              </CardHeader>

              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Progress</span>
                      <span>{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} className="h-2" />
                  </div>

                  {expandedProject === project.id && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between text-sm text-gray-600">
                        <div className="flex items-center">
                          <CalendarDays className="h-4 w-4 mr-2" />
                          <span>Due {new Date(project.dueDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center">
                            <CheckCircle2 className="h-4 w-4 mr-1 text-green-500" />
                            <span>{project.completedTasks}/{project.totalTasks}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <Users className="h-4 w-4 mr-2" />
                          Team Members
                        </h4>
                        <div className="flex -space-x-2">
                          {project.contributors.map((contributor, index) => (
                            <Avatar key={index} className="border-2 border-white">
                              <AvatarImage
                                src={contributor.image || "/avatars/placeholder.svg"}
                                alt={contributor.name}
                              />
                              <AvatarFallback>
                                {contributor.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">Recent Tasks</h4>
                        {project.tasks.slice(0, 3).map((task, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-gray-600">{task.title}</span>
                            {task.completed && (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <Button className="w-full">
                          <MessageSquare className="h-4 w-4 mr-2" />
                          View Project Details
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>

              <CardFooter>
                <div className="flex items-center justify-between w-full text-sm text-gray-600">
                  <span>Started: {new Date(project.startDate).toLocaleDateString()}</span>
                  <span>Updated: {project.lastUpdated}</span>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
} 