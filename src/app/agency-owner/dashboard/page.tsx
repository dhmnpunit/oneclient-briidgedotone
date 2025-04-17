"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { mockAgencyMembers, mockClients, mockProjects, mockInvoices } from "@/lib/mock-data";
import { calculateProgress, formatCurrency } from "@/lib/utils";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AgencyOwnerDashboard() {
  // Revenue data
  const totalRevenue = 267900;
  const revenueChangePercent = 12.5;
  
  // Active projects
  const activeProjects = 13;
  const projectChangePercent = 8.2;
  
  // Team utilization
  const teamUtilization = 87;
  const utilizationChangePercent = 3.1;
  
  // Client satisfaction
  const clientSatisfaction = 94;
  const satisfactionChangePercent = -1.4;
  
  // Revenue chart data for monthly revenue
  const revenueData = [
    { month: "Feb", value: 185000 },
    { month: "Mar", value: 195000 },
    { month: "Apr", value: 190000 },
    { month: "May", value: 205000 },
    { month: "Jun", value: 220000 },
    { month: "Jul", value: 215000 },
    { month: "Aug", value: 230000 },
    { month: "Sep", value: 245000 },
    { month: "Oct", value: 250000 },
    { month: "Nov", value: 260000 },
    { month: "Dec", value: 267900 }
  ];
  
  // Project status data
  const projectStatusData = [
    { name: "Completed", value: 24, color: "#E67E63" },
    { name: "In Progress", value: 13, color: "#32A893" },
    { name: "On Hold", value: 5, color: "#1E293B" },
    { name: "Planning", value: 8, color: "#F4CE6A" }
  ];
  
  // Recent projects data
  const recentProjects = [
    {
      name: "Website Redesign",
      client: "Acme Corporation",
      deadline: "Dec 15, 2023",
      team: ["/avatars/avatar-1.jpg", "/avatars/avatar-2.jpg", "/avatars/avatar-3.jpg"],
      progress: 65,
      status: "In Progress"
    }
  ];

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your agency.</p>
        </div>
        <Button variant="default">New Project</Button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
          <CardContent>
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-[#565656] uppercase">Total Revenue</p>
              <div>
                <p className="text-3xl font-bold text-[#1b1a1a]">${totalRevenue.toLocaleString()}</p>
                <div className="flex items-center gap-1 text-xs mt-2">
                  <div className="flex items-center text-green-500">
                    <ArrowUp className="h-3 w-3" />
                    <span>{revenueChangePercent}%</span>
                  </div>
                  <span className="text-muted-foreground">from last month</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
          <CardContent>
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-[#565656] uppercase">Active Projects</p>
              <div>
                <p className="text-3xl font-bold text-[#1b1a1a]">{activeProjects}</p>
                <div className="flex items-center gap-1 text-xs mt-2">
                  <div className="flex items-center text-green-500">
                    <ArrowUp className="h-3 w-3" />
                    <span>{projectChangePercent}%</span>
                  </div>
                  <span className="text-muted-foreground">from last month</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
          <CardContent>
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-[#565656] uppercase">Team Utilization</p>
              <div>
                <p className="text-3xl font-bold text-[#1b1a1a]">{teamUtilization}%</p>
                <div className="flex items-center gap-1 text-xs mt-2">
                  <div className="flex items-center text-green-500">
                    <ArrowUp className="h-3 w-3" />
                    <span>{utilizationChangePercent}%</span>
                  </div>
                  <span className="text-muted-foreground">from last month</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
          <CardContent>
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-[#565656] uppercase">Client Satisfaction</p>
              <div>
                <p className="text-3xl font-bold text-[#1b1a1a]">{clientSatisfaction}%</p>
                <div className="flex items-center gap-1 text-xs mt-2">
                  <div className="flex items-center text-red-500">
                    <ArrowDown className="h-3 w-3" />
                    <span>{Math.abs(satisfactionChangePercent)}%</span>
                  </div>
                  <span className="text-muted-foreground">from last month</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Revenue Overview */}
        <Card className="lg:col-span-3 shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
            <CardDescription>Monthly revenue for the current year</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={revenueData}
                  margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
                >
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FCA5A5" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#FCA5A5" stopOpacity={0.2} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    hide={true}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']}
                    contentStyle={{ 
                      backgroundColor: 'white',
                      border: '1px solid #f0f0f0',
                      borderRadius: '4px',
                      fontSize: '12px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    fill="url(#colorRevenue)" 
                    stroke="#FCA5A5" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Project Status */}
        <Card className="lg:col-span-2 shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
          <CardHeader>
            <CardTitle>Project Status</CardTitle>
            <CardDescription>Distribution of projects by status</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <div className="h-[200px] w-[200px] mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {projectStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full mt-4">
              {projectStatusData.map((status, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  <div className="text-sm">
                    <div className="font-medium">{status.name}</div>
                    <div className="text-muted-foreground text-xs">{status.value} projects</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Projects */}
      <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)]">
        <CardHeader>
          <CardTitle>Recent Projects</CardTitle>
          <CardDescription>Overview of your latest projects</CardDescription>
        </CardHeader>
        <CardContent>
          {recentProjects.map((project, index) => (
            <div key={index} className="flex items-center justify-between py-4 border-b last:border-0">
              <div className="flex flex-col">
                <div className="font-medium">{project.name}</div>
                <div className="text-sm text-muted-foreground">{project.client}</div>
                <div className="flex items-center mt-1">
                  <span className="text-xs text-muted-foreground mr-4">
                    Deadline: {project.deadline}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    project.status === "In Progress" 
                      ? "bg-blue-50 text-blue-700" 
                      : "bg-green-50 text-green-700"
                  }`}>
                    {project.status}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {project.team.map((avatar, i) => (
                    <div 
                      key={i} 
                      className="h-8 w-8 rounded-full border-2 border-background bg-muted flex items-center justify-center text-xs overflow-hidden"
                    >
                      {avatar}
                    </div>
                  ))}
                </div>
                <div className="w-32">
                  <div className="flex justify-between text-xs mb-1">
                    <span>Progress</span>
                    <span>{project.progress}%</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-600 rounded-full" 
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
} 