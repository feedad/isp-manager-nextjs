"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuthSession } from '@/lib/auth-client';

interface AuthContextType {
  user: any;
  isAuthenticated: boolean;
  isLoading: boolean;
  role: 'admin' | 'technician' | 'customer' | null;
  isAdmin: boolean;
  isTechnician: boolean;
  isCustomer: boolean;
  hasPermission: (resource: string, action: string) => boolean;
  can: (resource: string, action: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { user, isAuthenticated, isLoading, role, isAdmin, isTechnician, isCustomer } = useAuthSession();

  // Permission checking function
  const hasPermission = (resource: string, action: string): boolean => {
    if (!isAuthenticated || !role) {
      return false;
    }

    // Define role-based permissions
    const permissions = {
      admin: {
        // Admin can do everything
        'users': ['read', 'create', 'update', 'delete'],
        'customers': ['read', 'create', 'update', 'delete'],
        'service-packages': ['read', 'create', 'update', 'delete'],
        'billing': ['read', 'create', 'update', 'delete'],
        'network-devices': ['read', 'create', 'update', 'delete'],
        'support-tickets': ['read', 'create', 'update', 'delete'],
        'reports': ['read'],
        'settings': ['read', 'update'],
      },
      technician: {
        // Technician permissions
        'customers': ['read'],
        'service-packages': ['read'],
        'billing': ['read'],
        'network-devices': ['read', 'update'],
        'support-tickets': ['read', 'create', 'update', 'delete'],
        'hotspot-vouchers': ['read', 'create', 'update'],
      },
      customer: {
        // Customer permissions (own resources only)
        'profile': ['read', 'update'],
        'services': ['read'],
        'billing': ['read'],
        'payments': ['create'],
        'support-tickets': ['read', 'create', 'update'],
        'notifications': ['read', 'update'],
      },
    };

    const rolePermissions = permissions[role];
    if (!rolePermissions) {
      return false;
    }

    const resourcePermissions = rolePermissions[resource];
    if (!resourcePermissions) {
      return false;
    }

    return resourcePermissions.includes(action);
  };

  // Alias for hasPermission (more intuitive name)
  const can = hasPermission;

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    role,
    isAdmin,
    isTechnician,
    isCustomer,
    hasPermission,
    can,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Hook for checking specific permissions
export function usePermission(resource: string, action: string) {
  const { can, isAuthenticated, isLoading } = useAuth();

  return {
    can: can(resource, action),
    isLoading,
    isAuthenticated,
  };
}

// Hook for role checking
export function useRole(requiredRole: 'admin' | 'technician' | 'customer') {
  const { role, isAuthenticated, isLoading } = useAuth();

  return {
    hasRole: role === requiredRole,
    isLoading,
    isAuthenticated,
  };
}