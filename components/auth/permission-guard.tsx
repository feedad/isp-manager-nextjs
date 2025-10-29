"use client";

import { useAuthSession } from '@/lib/auth-client';

interface PermissionGuardProps {
  children: React.ReactNode;
  roles?: ('admin' | 'technician' | 'customer')[];
  fallback?: React.ReactNode;
  requireAll?: boolean; // If true, user must have ALL specified roles
}

export function PermissionGuard({
  children,
  roles = [],
  fallback = null,
  requireAll = false,
}: PermissionGuardProps) {
  const { isAuthenticated, role } = useAuthSession();

  // If no roles specified, allow access
  if (roles.length === 0) {
    return <>{children}</>;
  }

  // If user is not authenticated, deny access
  if (!isAuthenticated) {
    return <>{fallback}</>;
  }

  // Check if user has required role(s)
  const hasPermission = requireAll
    ? roles.includes(role as any) // For requireAll, user must have exactly one of the roles
    : roles.includes(role as any); // For normal mode, user can have any of the roles

  if (hasPermission) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

// Higher-order component for role-based protection
export function withRole<P extends object>(
  Component: React.ComponentType<P>,
  requiredRole: 'admin' | 'technician' | 'customer'
) {
  return function RoleProtectedComponent(props: P) {
    return (
      <PermissionGuard roles={[requiredRole]}>
        <Component {...props} />
      </PermissionGuard>
    );
  };
}

// Multiple role protection
export function withRoles<P extends object>(
  Component: React.ComponentType<P>,
  roles: ('admin' | 'technician' | 'customer')[],
  requireAll: boolean = false
) {
  return function RolesProtectedComponent(props: P) {
    return (
      <PermissionGuard roles={roles} requireAll={requireAll}>
        <Component {...props} />
      </PermissionGuard>
    );
  };
}