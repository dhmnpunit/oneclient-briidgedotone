import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-24">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">OneClient</h1>
        <p className="text-xl text-muted-foreground max-w-3xl">
          The all-in-one client management solution for agencies and freelancers
        </p>
      </div>

      <div className="w-full max-w-5xl">
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">User Dashboards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardCard
              title="Agency Owner"
              description="Manage your agency, team members, and clients"
              href="/agency-owner/dashboard"
              color="bg-emerald-500"
            />
            <DashboardCard
              title="Agency Member"
              description="Manage your assigned clients and projects"
              href="/agency-member/dashboard"
              color="bg-amber-500"
            />
            <DashboardCard
              title="Freelancer"
              description="Manage your clients and projects as a solo freelancer"
              href="/freelancer/dashboard"
              color="bg-purple-500"
            />
            <DashboardCard
              title="Client"
              description="View project progress, tasks, and invoices"
              href="/client/dashboard"
              color="bg-blue-500"
            />
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Authentication</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AuthCard
              title="Login"
              description="Access your existing account"
              href="/login"
            />
            <AuthCard
              title="Sign Up"
              description="Create a new account"
              href="/signup"
            />
          </div>
        </div>

        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>
            Built with Next.js App Router, TailwindCSS, and ShadCN UI
          </p>
          <p className="mt-2">
            Note: This is a frontend-only demo with mock data. Backend integration coming soon.
          </p>
        </div>
      </div>
    </main>
  );
}

function DashboardCard({ 
  title, 
  description, 
  href, 
  color 
}: { 
  title: string; 
  description: string; 
  href: string; 
  color: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className={`h-2 ${color}`} />
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <div className="p-6 pt-0">
        <Link href={href}>
          <Button className="w-full">View Dashboard</Button>
        </Link>
      </div>
    </Card>
  );
}

function AuthCard({ 
  title, 
  description, 
  href 
}: { 
  title: string; 
  description: string; 
  href: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <div className="p-6 pt-0">
        <Link href={href}>
          <Button variant="outline" className="w-full">{title}</Button>
        </Link>
    </div>
    </Card>
  );
}
