"use client"

import { Card, CardContent } from "@/components/ui/card";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MoreHorizontal, RefreshCw } from "lucide-react";
import { UserGroupIcon, BriefcaseIcon, CurrencyDollarIcon, StarIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { StatusBadge } from "@/components/projects/StatusBadge";
import { TeamAvatars } from "@/components/projects/TeamAvatars";
import { ProgressBar } from "@/components/projects/ProgressBar";
import BoringAvatar from "boring-avatars";
// import { useUsageLimits } from '@/hooks/useUsageLimits';

export default function FreelancerDashboard() {
  const { user } = useUser();
  // const { usage } = useUsageLimits();
  
  // Get real data from Convex
  const projects = useQuery(
    api.projects.getProjectsByOwner,
    user?.id ? { ownerId: user.id } : "skip"
  ) || [];
  
  const clients = useQuery(api.messages.getAllUsers) || [];
  
  const tasks = useQuery(
    api.tasks.getTasksForUser,
    user?.id ? { userId: user.id } : "skip"
  ) || [];
  
  // const subscription = useQuery(
  //   api.subscriptions.getCurrentSubscription,
  //   user?.id ? { ownerId: user.id } : "skip"
  // ) || null;
  
  // Calculate stats from real projects and tasks
  const totalClients = new Set(projects.map(p => p.clientId)).size;
  const activeProjects = projects.filter(p => p.status === 'in_progress').length;
  const clientSatisfaction = 4.8; // This would come from actual client feedback/ratings
  
  // Task-based stats for better freelancer insights
  const openTasks = tasks.filter(t => t.status !== 'completed').length;
  const overdueTasks = tasks.filter(t => 
    t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'completed'
  ).length;
  
  // Get real revenue metrics for freelancer
  const revenueMetrics = useQuery(
    api.projects.getRevenueMetrics,
    user?.id ? { ownerId: user.id } : "skip"
  );
  
  // Use real monthly revenue data from API
  const revenueData = revenueMetrics?.monthlyRevenue || [];

  // Project status data - Commented out as it's currently unused
  /*
  const projectStatusData = [
    { name: "Completed", value: 24, color: "#E67E63" },
    { name: "In Progress", value: 13, color: "#32A893" },
    { name: "On Hold", value: 5, color: "#1E293B" },
    { name: "Planning", value: 8, color: "#F4CE6A" }
  ];
  */
  
  // Use real project revenue data from API
  const projectRevenueData = revenueMetrics?.projectRevenue || [];
  
  // Define a more specific type for team members
  interface TeamMember {
    id: string;
    name: string;
    avatar: string;
  }

  // Get recent projects (last 5)
  const recentProjects = projects?.slice(0, 5) || [];
  
  // Handle opening project details - navigate to projects page
  const handleOpenProjectDetail = (project: any) => {
    // Navigate to projects page with the specific project
    window.location.href = '/freelancer/projects';
  };
  
  // Get client name from projects
  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.clerkId === clientId);
    return client?.name || client?.email || 'Unknown Client';
  };
  
  // Get team members for project (just freelancer)
  const getProjectTeamMembers = () => {
    return [{ name: user?.fullName || 'Freelancer' }];
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      {/* Subscription Status - Removed subscription checks */}
      
      <div className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-muted-foreground">Welcome back! Here&apos;s an overview of your work.</p>
        </div>
        <div className="flex gap-2">
          <a href="/subscription">
            <Button variant="outline">
              <CurrencyDollarIcon className="h-4 w-4 mr-2" />
              Billing
            </Button>
          </a>
          <Button variant="outline" size="icon">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stats cards - Replaced with 8 new cards for Freelancer */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Card 1: Client Usage */}
        <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#707070]">Client Usage</p>
              <p className="text-3xl font-medium text-[#333333]">
{totalClients}/10
              </p>
            </div>
            <div className="bg-[#F5F5F5] p-3 rounded-full">
              <UserGroupIcon className="w-6 h-6 text-[#333333]" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-xs">
            <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full border border-green-100">
              {10 - totalClients} slots available
            </span>
          </div>
        </div>
        
        {/* Card 2: Active Projects */}
        <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#707070]">Active Projects</p>
              <p className="text-3xl font-medium text-[#333333]">{activeProjects}</p>
            </div>
            <div className="bg-[#F5F5F5] p-3 rounded-full">
              <BriefcaseIcon className="w-6 h-6 text-[#333333]" />
            </div>
          </div>
           <div className="mt-2 flex items-center text-xs text-[#707070]">
             <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full border border-blue-100">Currently in progress</span>
           </div>
        </div>

        {/* Card 3: Open Tasks */}
        <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]"> 
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#707070]">Open Tasks</p>
              <p className="text-3xl font-medium text-[#333333]">{openTasks}</p>
            </div>
            <div className="bg-[#F5F5F5] p-3 rounded-full">
              <CheckCircleIcon className="w-6 h-6 text-[#333333]" />
            </div>
          </div>
          {overdueTasks > 0 && (
            <div className="mt-2 flex items-center text-xs text-red-600">
              <span className="bg-red-50 text-red-700 px-2 py-1 rounded-full border border-red-100">{overdueTasks} overdue</span>
            </div>
          )}
        </div>
        
        {/* Card 4: Client Satisfaction */}
        <div className="bg-white p-4 rounded-lg border border-[#E0E0E0]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#707070]">Client Satisfaction</p>
              <p className="text-3xl font-medium text-[#333333]">{clientSatisfaction}/5</p> 
            </div>
            <div className="bg-[#F5F5F5] p-3 rounded-full">
              <StarIcon className="w-6 h-6 text-[#333333]" />
            </div>
          </div>
           <div className="mt-2 flex items-center text-xs text-[#707070]">
             <span className="bg-yellow-50 text-yellow-700 px-2 py-1 rounded-full border border-yellow-100">Based on feedback</span>
           </div>
        </div>

      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Revenue Overview */}
        <Card className="lg:col-span-3 shadow-[0px_2px_4px_rgba(0,0,0,0.03)] rounded-md">
          <CardContent>
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-[#565656] uppercase">Revenue Overview</p>
              <div className="text-sm text-muted-foreground">Monthly revenue for the current year</div>
            </div>
            <div className="h-[300px] mt-6">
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
                    axisLine={false}
                    tickLine={false}
                    width={80}
                    tickFormatter={(value) => `$${value.toLocaleString()}`}
                    tick={{ fontSize: 12 }}
                    domain={[0, 'dataMax + 50000']}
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
        <Card className="lg:col-span-2 shadow-[0px_2px_4px_rgba(0,0,0,0.03)] rounded-md">
          <CardContent >
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-[#565656] uppercase">Revenue by Project</p>
              <div className="text-sm text-muted-foreground">Distribution of revenue by top projects</div>
            </div>
            <div className="flex flex-col items-center mt-6">
              <div className="h-[200px] w-[200px] mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    {projectRevenueData.length > 0 ? (
                      <Pie
                        data={projectRevenueData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {projectRevenueData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    ) : (
                      // Empty state pie chart
                      <Pie
                        data={[{ value: 100 }]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        dataKey="value"
                      >
                        <Cell fill="#f3f4f6" />
                      </Pie>
                    )}
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              {projectRevenueData.length > 0 ? (
                <div className="w-full space-y-3 mt-2">
                  {projectRevenueData.map((project, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <div className="text-sm font-medium text-[#1b1a1a]" title={project.name}>
                          {project.name.length > 20 ? `${project.name.substring(0, 20)}...` : project.name}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-xs text-gray-500">${project.revenue?.toLocaleString()}</div>
                        <div className="text-sm font-semibold text-[#1b1a1a]">{project.value}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full text-center">
                  <div className="text-sm text-gray-500 mb-1">No completed projects yet</div>
                  <div className="text-xs text-gray-400">Complete projects to see revenue distribution</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Projects */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Projects</h3>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => window.location.href = '/freelancer/projects'}
        >
          View All
        </Button>
      </div>
      
      {recentProjects.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No projects yet</p>
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-2"
            onClick={() => window.location.href = '/freelancer/projects'}
          >
            Create Your First Project
          </Button>
        </div>
      ) : (
        <div className="bg-white overflow-hidden border border-gray-200 rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project Name
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Deadline
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Team
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
                <th scope="col" className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentProjects.map((project) => (
                <tr 
                  key={project._id} 
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleOpenProjectDetail(project)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{project.title}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-8 w-8 rounded-full overflow-hidden mr-3">
                        <BoringAvatar 
                          name={getClientName(project.clientId)}
                          variant="beam"
                          colors={["#92A1C6", "#146A7C", "#F0AB3D", "#C271B4", "#C20D90"]}
                          size={32}
                        />
                      </div>
                      <div className="text-sm text-gray-900">
                        {getClientName(project.clientId)}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={project.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {project.dueDate ? new Date(project.dueDate).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric', 
                      year: 'numeric' 
                    }) : 'No due date'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <TeamAvatars members={getProjectTeamMembers().map(m => m.name)} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <ProgressBar percentage={project.progress} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenProjectDetail(project);
                      }}
                      className="text-gray-400 hover:text-gray-500"
                    >
                      <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {/* Add more bottom padding for the page */}
      <div className="h-6"></div>
    </div>
  );
} 