import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { mockAgencyMembers, mockClients, mockProjects, mockTasks, mockInvoices } from "@/lib/mock-data";
import { calculateProgress, formatCurrency, formatDate } from "@/lib/utils";
import { BarChart, Briefcase, CheckSquare, ClipboardCheck, DollarSign, Users } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function AgencyMemberDashboard() {
  // Get the first member for demonstration (in a real app, we'd get the logged-in member)
  const member = mockAgencyMembers[0];
  
  // Get this member's clients, projects, and tasks
  const memberClients = mockClients.filter(client => member.clientIds.includes(client.id));
  const memberProjects = mockProjects.filter(project => project.assignedToId === member.id);
  const memberTasks = mockTasks.filter(task => task.assignedToId === member.id);
  const memberInvoices = mockInvoices.filter(invoice => invoice.createdBy === member.id);
  
  // Dashboard statistics
  const stats = {
    totalClients: memberClients.length,
    totalProjects: memberProjects.length,
    activeProjects: memberProjects.filter(p => p.status === 'in-progress').length,
    completedProjects: memberProjects.filter(p => p.status === 'completed').length,
    
    totalTasks: memberTasks.length,
    completedTasks: memberTasks.filter(t => t.status === 'completed').length,
    inProgressTasks: memberTasks.filter(t => t.status === 'in-progress').length,
    todoTasks: memberTasks.filter(t => t.status === 'todo').length,
    
    totalInvoiced: memberInvoices.reduce((sum, invoice) => sum + invoice.total, 0),
    totalPaid: memberInvoices
      .filter(invoice => invoice.status === 'paid')
      .reduce((sum, invoice) => sum + invoice.total, 0),
  };
  
  // Projects with progress
  const projectsWithProgress = memberProjects.map(project => {
    const projectTasks = mockTasks.filter(task => task.projectId === project.id);
    const completedTasks = projectTasks.filter(task => task.status === 'completed').length;
    const progress = calculateProgress(completedTasks, projectTasks.length);
    
    return {
      ...project,
      progress,
      tasksCompleted: completedTasks,
      totalTasks: projectTasks.length,
    };
  }).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  
  // Get upcoming tasks
  const upcomingTasks = [...memberTasks]
    .filter(task => task.status !== 'completed')
    .sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.getTime() - b.dueDate.getTime();
    })
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">My Dashboard</h1>
        <p className="text-muted-foreground">Your projects, tasks, and performance overview.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">My Clients</p>
              <p className="text-3xl font-bold">{stats.totalClients}</p>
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
              <p className="text-3xl font-bold">{stats.totalTasks - stats.completedTasks}</p>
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
          <CardHeader>
            <CardTitle>Project Progress</CardTitle>
            <CardDescription>
              Current status of your active projects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {projectsWithProgress.length > 0 ? (
                projectsWithProgress.slice(0, 5).map((project) => (
                  <div key={project.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{project.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Due {project.dueDate ? formatDate(project.dueDate) : 'Not set'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">
                          {project.tasksCompleted}/{project.totalTasks}
                        </p>
                        <p className="text-xs text-muted-foreground">Tasks</p>
                      </div>
                    </div>
                    <Progress value={project.progress} className="h-2" />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No active projects found
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Task summary */}
        <Card>
          <CardHeader>
            <CardTitle>Task Summary</CardTitle>
            <CardDescription>
              Overview of your current task status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <p className="text-3xl font-bold text-primary">{stats.completedTasks}</p>
                  <p className="text-sm text-muted-foreground">Completed</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <p className="text-3xl font-bold text-primary">{stats.todoTasks}</p>
                  <p className="text-sm text-muted-foreground">Todo</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <p className="text-3xl font-bold text-primary">{stats.inProgressTasks}</p>
                  <p className="text-sm text-muted-foreground">In Progress</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <p className="text-3xl font-bold text-primary">
                    {Math.round((stats.completedTasks / stats.totalTasks) * 100) || 0}%
                  </p>
                  <p className="text-sm text-muted-foreground">Completion</p>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium">Upcoming Deadlines</h4>
                </div>
                
                <div className="space-y-3">
                  {upcomingTasks.length > 0 ? (
                    upcomingTasks.map(task => (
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
        <CardHeader>
          <CardTitle>My Clients</CardTitle>
          <CardDescription>
            List of clients assigned to you
          </CardDescription>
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
                {memberClients.length > 0 ? (
                  memberClients.map(client => {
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
                      No clients assigned to you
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