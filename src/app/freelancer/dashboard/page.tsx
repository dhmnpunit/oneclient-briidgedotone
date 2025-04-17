"use client"

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowUpIcon, 
  ChevronDownIcon, 
  CurrencyDollarIcon, 
  DocumentTextIcon, 
  ArrowTopRightOnSquareIcon, 
  HashtagIcon, 
  ChartPieIcon, 
  UsersIcon 
} from "@heroicons/react/24/outline";
import { mockFreelancer, mockProjects } from "@/lib/mock-data";
import { AreaChart, BarChart } from "@tremor/react";

export default function FreelancerDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState("month");
  const freelancerData = mockFreelancer;

  // Filter projects for this freelancer
  const freelancerProjects = mockProjects.filter(
    project => project.assignees && project.assignees.some((assignee: any) => assignee.id === freelancerData.id)
  );

  // Calculate statistics
  const totalRevenue = freelancerProjects.reduce(
    (sum, project) => sum + (project.budget || 0),
    0
  );
  
  const activeProjects = freelancerProjects.filter(
    project => project.status === "in-progress"
  ).length;
  
  const completedProjects = freelancerProjects.filter(
    project => project.status === "completed"
  );
  
  const satisfactionRate = 4.8; // Assuming this is calculated from client ratings
  const completionRate = completedProjects.length > 0 
    ? Math.round((completedProjects.length / freelancerProjects.length) * 100) 
    : 0;

  // Mock data for charts
  const revenueData = [
    { month: "Jan", revenue: 2200 },
    { month: "Feb", revenue: 2800 },
    { month: "Mar", revenue: 3200 },
    { month: "Apr", revenue: 2900 },
    { month: "May", revenue: 3800 },
    { month: "Jun", revenue: 4200 },
  ];

  const projectStatusData = [
    { status: "Completed", value: completedProjects.length },
    { status: "In Progress", value: activeProjects },
    { status: "Planning", value: freelancerProjects.filter(p => p.status === "not-started").length },
  ];

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-1">
            <DocumentTextIcon className="h-4 w-4" />
            Reports
            <ChevronDownIcon className="h-3 w-3 opacity-50" />
          </Button>
          <Button>
            <DocumentTextIcon className="mr-2 h-4 w-4" />
            New Project
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <CurrencyDollarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              +10% from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <ChartPieIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProjects}</div>
            <p className="text-xs text-muted-foreground">
              {activeProjects > 0 ? `${activeProjects} projects in progress` : "No active projects"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Client Satisfaction</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{satisfactionRate}/5</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <ArrowUpIcon className="mr-1 h-3 w-3 text-green-500" />
              <span>Based on client ratings</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <HashtagIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completionRate}%</div>
            <Progress value={completionRate} className="h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Charts section */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Revenue Overview</CardTitle>
              <Tabs
                defaultValue="month"
                value={selectedPeriod}
                onValueChange={setSelectedPeriod}
                className="w-auto"
              >
                <TabsList className="grid w-[200px] grid-cols-3">
                  <TabsTrigger value="week">Week</TabsTrigger>
                  <TabsTrigger value="month">Month</TabsTrigger>
                  <TabsTrigger value="year">Year</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <CardDescription>
              Your revenue over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AreaChart
              className="h-72 mt-4"
              data={revenueData}
              index="month"
              categories={["revenue"]}
              colors={["blue"]}
              valueFormatter={(value) => `$${value.toLocaleString()}`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Status</CardTitle>
            <CardDescription>
              Distribution of your projects by status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              className="h-72 mt-4"
              data={projectStatusData}
              index="status"
              categories={["value"]}
              colors={["blue"]}
              valueFormatter={(value) => `${value} projects`}
            />
          </CardContent>
        </Card>
      </div>

      {/* Recent projects section */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Projects</CardTitle>
          <CardDescription>
            Your most recent projects and their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {freelancerProjects.slice(0, 3).map((project) => (
              <div key={project.id} className="flex items-center justify-between border-b pb-4">
                <div className="space-y-1">
                  <p className="font-medium">{project.name}</p>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <span className={`inline-block h-2 w-2 rounded-full mr-2 ${
                      project.status === "in-progress" 
                        ? "bg-blue-500" 
                        : project.status === "completed" 
                          ? "bg-green-500" 
                          : "bg-amber-500"
                    }`}></span>
                    <span>
                      {project.status === "in-progress" 
                        ? "In Progress" 
                        : project.status === "completed" 
                          ? "Completed" 
                          : "Planning"}
                    </span>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="gap-1">
                  <span>View</span>
                  <ArrowTopRightOnSquareIcon className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 