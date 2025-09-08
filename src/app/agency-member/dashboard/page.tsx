"use client"

import { Card, CardContent } from "@/components/ui/card";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDown, ArrowUp, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useProjects } from "@/hooks/useProjects";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { TeamAvatars } from "@/components/projects/TeamAvatars";
import { ProgressBar } from "@/components/projects/ProgressBar";
import BoringAvatar from "boring-avatars";

export default function AgencyMemberDashboard() {
  const { user, isLoaded } = useUser();
  
  // Get user's agency membership to get the custom agency
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Get agency members using custom agency system
  const agencyMembers = useQuery(
    api.customAgencies.getCustomAgencyMembers,
    userMembership?.agency?.id ? { agencyId: userMembership.agency.id } : "skip"
  );

  // Use the same project hook as the projects page
  const {
    projects,
    getClientName,
    getProjectTeamMembers,
  } = useProjects();

  // Get recent projects (last 5)
  const recentProjects = projects?.slice(0, 5) || [];
  
  // Get real revenue metrics (agency members should see agency revenue)
  const revenueMetrics = useQuery(
    api.projects.getRevenueMetrics,
    userMembership?.agency?.ownerId ? { ownerId: userMembership.agency.ownerId } : "skip"
  );
  
  // Get user metrics for utilization calculation
  const userMetrics = useQuery(
    api.userMetrics.getUserMetrics,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Revenue data from real metrics
  const totalRevenue = revenueMetrics?.totalRevenue || 0;
  const revenueChangePercent = revenueMetrics?.revenueChangePercent || 0;
  
  // Active projects from real data
  const activeProjects = projects?.filter(p => p.status === 'in_progress').length || 0;
  // Calculate project change based on recent project creation
  const lastWeekProjects = projects?.filter(p => p.createdAt && p.createdAt > Date.now() - 7 * 24 * 60 * 60 * 1000).length || 0;
  const projectChangePercent = Math.round((lastWeekProjects / Math.max(activeProjects, 1)) * 100);
  
  // Team utilization - calculate from real agency data
  const teamCount = agencyMembers?.length ?? 0;
  // Calculate team utilization based on active projects vs team capacity
  const totalActiveProjects = projects?.filter(p => p.status === 'in_progress').length || 0;
  const teamUtilization = teamCount > 0 ? Math.min(Math.round((totalActiveProjects / teamCount) * 100 / 3), 100) : 0; // Assume 3 projects per person is 100%
  const utilizationChangePercent = 3.1; // Keep mock for trend indication
  
  // Client satisfaction - calculate based on project completion rates
  const completedProjects = projects?.filter(p => p.status === 'completed').length || 0;
  const totalProjectsWithStatus = projects?.filter(p => p.status !== 'cancelled').length || 1;
  const clientSatisfaction = Math.round((completedProjects / totalProjectsWithStatus) * 100);
  const satisfactionChangePercent = -1.4; // Keep mock for trend indication
  
  // Use real monthly revenue data from API
  const revenueData = revenueMetrics?.monthlyRevenue || [];
  
  // Project status data
  // const projectStatusData = [
  //   { name: "Completed", value: 24, color: "#E67E63" },
  //   { name: "In Progress", value: 13, color: "#32A893" },
  //   { name: "On Hold", value: 5, color: "#1E293B" },
  //   { name: "Planning", value: 8, color: "#F4CE6A" }
  // ];
  
  // Use real project revenue data from API
  const projectRevenueData = revenueMetrics?.projectRevenue || [];
  
  // Handle opening project details - navigate to projects page
  const handleOpenProjectDetail = (project: any) => {
    // Navigate to projects page with the specific project
    window.location.href = '/agency-member/projects';
  };
  
  // Show loading state
  if (!isLoaded || !user) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-muted-foreground">Welcome back! Here&apos;s an overview of your work.</p>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)] rounded-md">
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

        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)] rounded-md">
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

        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)] rounded-md">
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

        <Card className="shadow-[0px_2px_4px_rgba(0,0,0,0.03)] rounded-md">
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
          onClick={() => window.location.href = '/agency-member/projects'}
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
            onClick={() => window.location.href = '/agency-member/projects'}
          >
            View Projects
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
                    <TeamAvatars members={getProjectTeamMembers(project._id).map(m => m.name)} />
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