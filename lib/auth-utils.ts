import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { user, customer, customer as customerTable } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { UserRole } from '@/db/schema';

// Types for authorization
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  customerId?: string;
  customerData?: any;
};

export type Permission = {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
};

// Role-based permissions configuration
const rolePermissions: Record<UserRole, Permission[]> = {
  admin: [
    // User management
    { resource: 'users', action: 'read' },
    { resource: 'users', action: 'create' },
    { resource: 'users', action: 'update' },
    { resource: 'users', action: 'delete' },

    // Customer management
    { resource: 'customers', action: 'read' },
    { resource: 'customers', action: 'create' },
    { resource: 'customers', action: 'update' },
    { resource: 'customers', action: 'delete' },

    // Service packages
    { resource: 'service-packages', action: 'read' },
    { resource: 'service-packages', action: 'create' },
    { resource: 'service-packages', action: 'update' },
    { resource: 'service-packages', action: 'delete' },

    // Billing
    { resource: 'billing', action: 'read' },
    { resource: 'billing', action: 'create' },
    { resource: 'billing', action: 'update' },
    { resource: 'billing', action: 'delete' },

    // System configuration
    { resource: 'system', action: 'read' },
    { resource: 'system', action: 'update' },

    // Network devices
    { resource: 'network-devices', action: 'read' },
    { resource: 'network-devices', action: 'create' },
    { resource: 'network-devices', action: 'update' },
    { resource: 'network-devices', action: 'delete' },

    // Support tickets
    { resource: 'support-tickets', action: 'read' },
    { resource: 'support-tickets', action: 'create' },
    { resource: 'support-tickets', action: 'update' },
    { resource: 'support-tickets', action: 'delete' },

    // Audit logs
    { resource: 'audit-logs', action: 'read' },
  ],

  technician: [
    // Limited user management (read only)
    { resource: 'users', action: 'read', conditions: { role: 'customer' } },

    // Customer management (read and limited update)
    { resource: 'customers', action: 'read' },
    { resource: 'customers', action: 'update', conditions: { ownAssigned: true } },

    // Service packages (read only)
    { resource: 'service-packages', action: 'read' },

    // Billing (read only)
    { resource: 'billing', action: 'read' },

    // Network devices (full access)
    { resource: 'network-devices', action: 'read' },
    { resource: 'network-devices', action: 'update' },

    // Support tickets (full access)
    { resource: 'support-tickets', action: 'read' },
    { resource: 'support-tickets', action: 'create' },
    { resource: 'support-tickets', action: 'update' },
    { resource: 'support-tickets', action: 'delete' },

    // Hotspot vouchers
    { resource: 'hotspot-vouchers', action: 'read' },
    { resource: 'hotspot-vouchers', action: 'create' },
    { resource: 'hotspot-vouchers', action: 'update' },
  ],

  customer: [
    // Own profile management
    { resource: 'profile', action: 'read', conditions: { own: true } },
    { resource: 'profile', action: 'update', conditions: { own: true } },

    // Own services
    { resource: 'services', action: 'read', conditions: { own: true } },

    // Own billing
    { resource: 'billing', action: 'read', conditions: { own: true } },
    { resource: 'payments', action: 'create', conditions: { own: true } },

    // Own support tickets
    { resource: 'support-tickets', action: 'read', conditions: { own: true } },
    { resource: 'support-tickets', action: 'create', conditions: { own: true } },
    { resource: 'support-tickets', action: 'update', conditions: { own: true, status: ['open', 'in_progress'] } },

    // Notifications
    { resource: 'notifications', action: 'read', conditions: { own: true } },
    { resource: 'notifications', action: 'update', conditions: { own: true } },
  ],
};

// Server-side session helper
export const getServerSession = cache(async () => {
  const h = await headers();

  try {
    const response = await fetch(`${process.env.BETTER_AUTH_URL}/api/auth/get-session`, {
      headers: {
        cookie: h.get('cookie') || '',
        'content-type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    const session = await response.json();
    return session?.data || null;
  } catch (error) {
    console.error('Failed to get server session:', error);
    return null;
  }
});

// Get current user with customer data
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const session = await getServerSession();

  if (!session?.user) {
    return null;
  }

  const userData = session.user;

  // Get customer data if user is a customer
  let customerData = null;
  let customerId = null;

  if (userData.role === 'customer') {
    const customerRecord = await db
      .select()
      .from(customerTable)
      .where(eq(customerTable.userId, userData.id))
      .limit(1);

    if (customerRecord.length > 0) {
      customerData = customerRecord[0];
      customerId = customerRecord[0].id;
    }
  }

  return {
    id: userData.id,
    email: userData.email,
    name: userData.name,
    role: userData.role,
    isActive: userData.isActive ?? true,
    customerId,
    customerData,
  };
});

// Authorization hooks
export function useAuthorization() {
  return {
    can: (resource: string, action: string, conditions?: Record<string, any>) => {
      // This would be used in client components
      // For server components, use the server-side functions below
      return true; // Placeholder - client-side authorization should be implemented with React Query
    },
  };
}

// Server-side authorization check
export function hasPermission(
  user: AuthUser | null,
  resource: string,
  action: string,
  conditions?: Record<string, any>
): boolean {
  if (!user || !user.isActive) {
    return false;
  }

  const permissions = rolePermissions[user.role] || [];

  const permission = permissions.find(
    (p) => p.resource === resource && p.action === action
  );

  if (!permission) {
    return false;
  }

  // Check conditions if any
  if (permission.conditions) {
    // Add condition logic here based on your requirements
    // For example: check if user owns the resource, is assigned to it, etc.
    if (permission.conditions.own && conditions?.userId && conditions.userId !== user.id) {
      return false;
    }

    if (permission.conditions.own && conditions?.customerId && conditions.customerId !== user.customerId) {
      return false;
    }

    if (permission.conditions.role && conditions?.role && conditions.role !== permission.conditions.role) {
      return false;
    }
  }

  return true;
}

// Protection wrappers for server components
export function requireAuth(redirectTo: string = '/login') {
  return async function<T>(component: () => Promise<T>): Promise<T> {
    const user = await getCurrentUser();

    if (!user) {
      redirect(redirectTo);
    }

    return component();
  };
}

export function requireRole(role: UserRole, redirectTo: string = '/unauthorized') {
  return async function<T>(component: () => Promise<T>): Promise<T> {
    const user = await getCurrentUser();

    if (!user || user.role !== role) {
      redirect(redirectTo);
    }

    return component();
  };
}

export function requirePermission(
  resource: string,
  action: string,
  redirectTo: string = '/unauthorized'
) {
  return async function<T>(
    component: (user: AuthUser) => Promise<T>,
    conditions?: Record<string, any>
  ): Promise<T> {
    const user = await getCurrentUser();

    if (!user || !hasPermission(user, resource, action, conditions)) {
      redirect(redirectTo);
    }

    return component(user);
  };
}

// API helpers for route handlers
export function getRequestUser(request: Request): AuthUser | null {
  const userId = request.headers.get('x-user-id');
  const userRole = request.headers.get('x-user-role') as UserRole;
  const userEmail = request.headers.get('x-user-email');

  if (!userId || !userRole || !userEmail) {
    return null;
  }

  return {
    id: userId,
    email: userEmail,
    name: '', // Would need to fetch from database if needed
    role: userRole,
    isActive: true,
  };
}

export function apiRequireAuth(request: Request) {
  const user = getRequestUser(request);

  if (!user || !user.isActive) {
    throw new Error('Unauthorized');
  }

  return user;
}

export function apiRequireRole(request: Request, role: UserRole) {
  const user = apiRequireAuth(request);

  if (user.role !== role) {
    throw new Error('Insufficient permissions');
  }

  return user;
}

export function apiRequirePermission(
  request: Request,
  resource: string,
  action: string,
  conditions?: Record<string, any>
) {
  const user = apiRequireAuth(request);

  if (!hasPermission(user, resource, action, conditions)) {
    throw new Error('Insufficient permissions');
  }

  return user;
}

// Role-based navigation helpers
export function getRoleBasedNavigation(role: UserRole) {
  const navigation = {
    admin: [
      { name: 'Dashboard', href: '/admin', icon: 'chart-bar' },
      { name: 'Customers', href: '/admin/customers', icon: 'users' },
      { name: 'Service Packages', href: '/admin/packages', icon: 'cube' },
      { name: 'Billing', href: '/admin/billing', icon: 'credit-card' },
      { name: 'Network Devices', href: '/admin/network', icon: 'server' },
      { name: 'Support Tickets', href: '/admin/tickets', icon: 'ticket' },
      { name: 'Reports', href: '/admin/reports', icon: 'document-text' },
      { name: 'Settings', href: '/admin/settings', icon: 'cog' },
    ],

    technician: [
      { name: 'Dashboard', href: '/technician', icon: 'chart-bar' },
      { name: 'Support Tickets', href: '/technician/tickets', icon: 'ticket' },
      { name: 'Network Devices', href: '/technician/network', icon: 'server' },
      { name: 'Customers', href: '/technician/customers', icon: 'users' },
      { name: 'Hotspot Vouchers', href: '/technician/vouchers', icon: 'qr-code' },
    ],

    customer: [
      { name: 'Dashboard', href: '/customer', icon: 'chart-bar' },
      { name: 'My Services', href: '/customer/services', icon: 'wifi' },
      { name: 'Billing', href: '/customer/billing', icon: 'credit-card' },
      { name: 'Support Tickets', href: '/customer/tickets', icon: 'ticket' },
      { name: 'Profile', href: '/customer/profile', icon: 'user' },
    ],
  };

  return navigation[role] || [];
}