"use client";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  // For now, just render children without any protection
  return <>{children}</>;
}