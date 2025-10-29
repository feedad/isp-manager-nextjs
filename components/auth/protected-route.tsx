"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/lib/auth-client';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'technician' | 'customer';
  fallbackPath?: string;
  requireAuth?: boolean;
}

export function ProtectedRoute({
  children,
  requiredRole,
  fallbackPath = '/login',
  requireAuth = true,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, role } = useAuthSession();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // If authentication is required but user is not authenticated
    if (requireAuth && !isAuthenticated) {
      router.push(fallbackPath);
      return;
    }

    // If a specific role is required but user doesn't have it
    if (requiredRole && isAuthenticated && role !== requiredRole) {
      // Redirect to appropriate dashboard or unauthorized page
      const dashboardPath = role === 'admin' ? '/admin' :
                           role === 'technician' ? '/technician' :
                           role === 'customer' ? '/customer' :
                           '/unauthorized';
      router.push(dashboardPath);
      return;
    }
  }, [isAuthenticated, isLoading, role, requiredRole, requireAuth, fallbackPath, router]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Verifying access...</p>
        </div>
      </div>
    );
  }

  // If authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated) {
    return null; // Will redirect in useEffect
  }

  // If a specific role is required but user doesn't have it
  if (requiredRole && isAuthenticated && role !== requiredRole) {
    return null; // Will redirect in useEffect
  }

  // Render children if all checks pass
  return <>{children}</>;
}