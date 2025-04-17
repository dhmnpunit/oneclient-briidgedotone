import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { mockFreelancer, mockClients, mockProjects, mockTasks, mockInvoices } from "@/lib/mock-data";
import { calculateProgress, formatCurrency, formatDate } from "@/lib/utils";
import { BarChart, Briefcase, CheckSquare, ClipboardCheck, DollarSign, Users, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

export default function FreelancerDashboard() {
  // Get the freelancer data
  const freelancer = mockFreelancer;
  
  // Get this freelancer's clients, projects, and tasks
  const freelancerClients = mockClients.filter(client => 
    freelancer.clientIds.includes(client.id)
  );
  const freelancerProjects = mockProjects.filter(project => 
    project.assignedToId === freelancer.id
  );
  const freelancerTasks = mockTasks.filter(task => 
    task.assignedToId === freelancer.id
  );
  const freelancerInvoices = mockInvoices.filter(invoice => 
    invoice.createdBy === freelancer.id
  );
  
  // Dashboard statistics
  const stats = {
    totalClients: freelancerClients.length,
    totalProjects: freelancerProjects.length,
    activeProjects: freelancerProjects.filter(p => p.status === 'in-progress').length,
    completedProjects: freelancerProjects.filter(p => p.status === 'completed').length,
    
    totalTasks: freelancerTasks.length,
    completedTasks: freelancerTasks.filter(t => t.status === 'completed').length,
    inProgressTasks: freelancerTasks.filter(t => t.status === 'in-progress').length,
    todoTasks: freelancerTasks.filter(t => t.status === 'todo').length,
    
    totalInvoiced: freelancerInvoices.reduce((sum, invoice) => sum + invoice.total, 0),
    totalPaid: freelancerInvoices
      .filter(invoice => invoice.status === 'paid')
      .reduce((sum, invoice) => sum + invoice.total, 0),
    
    pendingInvoicesCount: freelancerInvoices.filter(inv => 
      inv.status === 'sent' || inv.status === 'overdue'
    ).length,
    pendingInvoicesTotal: freelancerInvoices
      .filter(inv => inv.status === 'sent' || inv.status === 'overdue')
      .reduce((sum, inv) => sum + inv.total, 0),
  };
  
  // Projects with progress
  const projectsWithProgress = freelancerProjects.map(project => {
    const projectTasks = mockTasks.filter(task => task.projectId === project.id);
    const completedTasks = projectTasks.filter(task => task.status === 'completed').length;
    const progress = calculateProgress(completedTasks, projectTasks.length);
    
    return {
      ...project,
      progress,
      tasksCompleted: completedTasks,
      totalTasks: projectTasks.length,
      client: freelancerClients.find(c => c.id === project.clientId),
    };
  }).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  
  // Get upcoming tasks
  const upcomingTasks = [...freelancerTasks]
    .filter(task => task.status !== 'completed')
    .sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.getTime() - b.dueDate.getTime();
    })
    .slice(0, 5);

  // Overdue tasks
  const overdueTasksCount = freelancerTasks.filter(task => 
    task.status !== 'completed' && 
    task.dueDate && 
    task.dueDate < new Date()
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">My Dashboard</h1>
        <p className="text-muted-foreground">Your freelance business at a glance.</p>
      </div>

      {/* Alerts section */}
      {overdueTasksCount > 0 || stats.pendingInvoicesCount > 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-4 mb-2">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-amber-800">Attention needed</h3>
              <div className="mt-2 text-sm text-amber-700">
                <ul className="list-disc pl-5 space-y-1">
                  {overdueTasksCount > 0 && (
                    <li>You have {overdueTasksCount} overdue tasks</li>
                  )}
                  {stats.pendingInvoicesCount > 0 && (
                    <li>You have {stats.pendingInvoicesCount} pending invoices ({formatCurrency(stats.pendingInvoicesTotal)})</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Clients</p>
              <p className="text-3xl font-bold">{stats.totalClients}</p>
              <p className="text-xs text-muted-foreground mt-1">Max: 10</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Projects</p>
              <p className="text-3xl font-bold">{stats.activeProjects}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Briefcase className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending Tasks</p>
              <p className="text-3xl font-bold">{stats.todoTasks + stats.inProgressTasks}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckSquare className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Invoiced</p>
              <p className="text-3xl font-bold">{formatCurrency(stats.totalInvoiced)}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project progress */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle>Active Projects</CardTitle>
              <CardDescription>
                Your current active project progress
              </CardDescription>
            </div>
            <Button variant="outline" size="sm">View All</Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {projectsWithProgress
                .filter(p => p.status === 'in-progress')
                .slice(0, 3)
                .map((project) => (
                  <div key={project.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{project.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {project.client?.name} • Due {project.dueDate ? formatDate(project.dueDate) : 'Not set'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">
                          {project.tasksCompleted}/{project.totalTasks}
                        </p>
                        <p className="text-xs text-muted-foreground">Tasks</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={project.progress} className="h-2 flex-1" />
                      <span className="text-xs font-medium">{project.progress}%</span>
                    </div>
                  </div>
                ))}
                
              {projectsWithProgress.filter(p => p.status === 'in-progress').length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <p>No active projects at the moment</p>
                  <Button className="mt-4" size="sm" variant="outline">Create New Project</Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Financial summary */}
        <Card>
          <CardHeader>
            <CardTitle>Financial Summary</CardTitle>
            <CardDescription>
              Revenue and pending payments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">Total Earned (YTD)</p>
                  <p className="text-2xl font-bold">{formatCurrency(stats.totalPaid)}</p>
                </div>
                
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">Pending Payments</p>
                  <p className="text-2xl font-bold text-amber-600">
                    {formatCurrency(stats.pendingInvoicesTotal)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.pendingInvoicesCount} {stats.pendingInvoicesCount === 1 ? 'invoice' : 'invoices'} pending
                  </p>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium">Upcoming Tasks</h4>
                </div>
                
                <div className="space-y-3">
                  {upcomingTasks.length > 0 ? (
                    upcomingTasks.slice(0, 3).map(task => (
                      <div key={task.id} className="flex items-start space-x-3">
                        <div className="pt-1">
                          <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium line-clamp-1">{task.title}</p>
                          <p className="text-xs text-muted-foreground">
                            Due {task.dueDate ? formatDate(task.dueDate) : 'Not set'}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No upcoming tasks
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Client section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle>My Clients</CardTitle>
            <CardDescription>
              List of your current clients
            </CardDescription>
          </div>
          <Button variant="outline" size="sm">Add Client</Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-medium [&_th]:text-muted-foreground">
                  <th>Client</th>
                  <th>Company</th>
                  <th>Projects</th>
                  <th>Status</th>
                  <th>Last Contact</th>
                </tr>
              </thead>
              <tbody>
                {freelancerClients.length > 0 ? (
                  freelancerClients.map(client => {
                    const clientProjects = mockProjects.filter(p => p.clientId === client.id);
                    const activeProjects = clientProjects.filter(p => p.status === 'in-progress').length;
                    
                    return (
                      <tr key={client.id} className="border-b [&_td]:px-4 [&_td]:py-3">
                        <td className="flex items-center gap-3">
                          {client.avatar ? (
                            <img 
                              src={client.avatar} 
                              alt={client.name} 
                              className="h-8 w-8 rounded-full"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                              {client.name.charAt(0)}
                            </div>
                          )}
                          <span className="font-medium">{client.name}</span>
                        </td>
                        <td>{client.companyName || '—'}</td>
                        <td>{clientProjects.length} total, {activeProjects} active</td>
                        <td>
                          <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs ${activeProjects > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {activeProjects > 0 ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>{formatDate(new Date())}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No clients yet. Add your first client to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 