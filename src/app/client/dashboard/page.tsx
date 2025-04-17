import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { mockClients, mockProjects, mockTasks, mockInvoices } from "@/lib/mock-data";
import { calculateProgress, formatCurrency, formatDate } from "@/lib/utils";
import { Briefcase, FileText, CheckSquare, ClipboardCheck, CreditCard } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

export default function ClientDashboard() {
  // Get the first client for demonstration (in a real app, we'd get the logged-in client)
  const client = mockClients[0];
  
  // Get this client's projects, tasks, and invoices
  const clientProjects = mockProjects.filter(project => project.clientId === client.id);
  const clientInvoices = mockInvoices.filter(invoice => invoice.clientId === client.id);
  
  const clientTasks = mockTasks.filter(task => 
    clientProjects.some(p => p.id === task.projectId)
  );
  
  // Dashboard statistics
  const stats = {
    totalProjects: clientProjects.length,
    activeProjects: clientProjects.filter(p => p.status === 'in-progress').length,
    completedProjects: clientProjects.filter(p => p.status === 'completed').length,
    
    totalTasks: clientTasks.length,
    completedTasks: clientTasks.filter(t => t.status === 'completed').length,
    
    totalInvoices: clientInvoices.length,
    paidInvoices: clientInvoices.filter(inv => inv.status === 'paid').length,
    outstandingInvoices: clientInvoices.filter(inv => inv.status === 'sent' || inv.status === 'overdue').length,
    totalPaid: clientInvoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + inv.total, 0),
    totalOutstanding: clientInvoices
      .filter(inv => inv.status === 'sent' || inv.status === 'overdue')
      .reduce((sum, inv) => sum + inv.total, 0),
  };
  
  // Projects with progress
  const projectsWithProgress = clientProjects.map(project => {
    const projectTasks = clientTasks.filter(task => task.projectId === project.id);
    const completedTasks = projectTasks.filter(task => task.status === 'completed').length;
    const progress = calculateProgress(completedTasks, projectTasks.length);
    
    return {
      ...project,
      progress,
      tasksCompleted: completedTasks,
      totalTasks: projectTasks.length,
    };
  }).sort((a, b) => {
    // Sort by status first (in-progress first)
    if (a.status === 'in-progress' && b.status !== 'in-progress') return -1;
    if (a.status !== 'in-progress' && b.status === 'in-progress') return 1;
    // Then by update date
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });
  
  // Get upcoming tasks
  const upcomingTasks = [...clientTasks]
    .filter(task => task.status !== 'completed')
    .sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.getTime() - b.dueDate.getTime();
    })
    .slice(0, 5);

  // Recent invoices
  const recentInvoices = [...clientInvoices]
    .sort((a, b) => b.issueDate.getTime() - a.issueDate.getTime())
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome, {client.name}</h1>
        <p className="text-muted-foreground">Your project dashboard and updates.</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <p className="text-sm text-muted-foreground">Completed Projects</p>
              <p className="text-3xl font-bold">{stats.completedProjects}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckSquare className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Invoices</p>
              <p className="text-3xl font-bold">{stats.totalInvoices}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Outstanding</p>
              <p className="text-3xl font-bold">{formatCurrency(stats.totalOutstanding)}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <CreditCard className="h-6 w-6 text-primary" />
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
              <CardTitle>Project Status</CardTitle>
              <CardDescription>
                Current progress on your active projects
              </CardDescription>
            </div>
            <Button variant="outline" size="sm">View All</Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {projectsWithProgress.length > 0 ? (
                projectsWithProgress.slice(0, 3).map((project) => (
                  <div key={project.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{project.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {project.status === 'completed' 
                            ? `Completed on ${formatDate(project.completedDate || project.updatedAt)}`
                            : `Due ${project.dueDate ? formatDate(project.dueDate) : 'Not set'}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-muted-foreground capitalize">
                          {project.status.replace('-', ' ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={project.progress} className="h-2 flex-1" />
                      <span className="text-xs font-medium">{project.progress}%</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <p>No projects found</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent invoices */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>
              Your latest invoices
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentInvoices.length > 0 ? (
                recentInvoices.map(invoice => {
                  const statusStyles = {
                    paid: "text-green-600",
                    sent: "text-amber-600",
                    overdue: "text-red-600",
                    draft: "text-gray-500",
                  };
                  
                  return (
                    <div key={invoice.id} className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
                      <div>
                        <div className="font-medium">{invoice.number}</div>
                        <div className="text-xs text-muted-foreground">
                          Issued: {formatDate(invoice.issueDate)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(invoice.total)}</div>
                        <div className={`text-xs capitalize ${statusStyles[invoice.status as keyof typeof statusStyles]}`}>
                          {invoice.status}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">
                  No invoices found
                </p>
              )}
              
              {stats.outstandingInvoices > 0 && (
                <div className="pt-4">
                  <Button size="sm" className="w-full">Pay Outstanding Invoices</Button>
                </div>
              )}
            </div>
            
            <div className="mt-6 pt-4 border-t">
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
          </CardContent>
        </Card>
      </div>

      {/* Project summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle>Project Summary</CardTitle>
            <CardDescription>
              Overview of all your projects
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-medium [&_th]:text-muted-foreground">
                  <th>Project</th>
                  <th>Status</th>
                  <th>Tasks</th>
                  <th>Progress</th>
                  <th>Deadline</th>
                </tr>
              </thead>
              <tbody>
                {clientProjects.length > 0 ? (
                  clientProjects.map(project => {
                    const projectTasks = clientTasks.filter(t => t.projectId === project.id);
                    const completedTasks = projectTasks.filter(t => t.status === 'completed').length;
                    const progress = calculateProgress(completedTasks, projectTasks.length);
                    
                    const statusColors = {
                      'completed': 'text-green-600',
                      'in-progress': 'text-blue-600',
                      'on-hold': 'text-amber-600',
                      'not-started': 'text-gray-500',
                    };
                    
                    return (
                      <tr key={project.id} className="border-b [&_td]:px-4 [&_td]:py-3">
                        <td className="font-medium">{project.name}</td>
                        <td>
                          <span className={`inline-flex items-center ${statusColors[project.status as keyof typeof statusColors]}`}>
                            <span className="capitalize">{project.status.replace('-', ' ')}</span>
                          </span>
                        </td>
                        <td>{completedTasks}/{projectTasks.length}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <Progress value={progress} className="h-2 w-20" />
                            <span>{progress}%</span>
                          </div>
                        </td>
                        <td>{project.dueDate ? formatDate(project.dueDate) : 'Not set'}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No projects found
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