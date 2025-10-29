"use client";

import { useAuthSession } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from './admin-layout';
import { TechnicianLayout } from './technician-layout';
import { CustomerLayout } from './customer-layout';
import { PublicLayout } from './public-layout';

interface RoleBasedLayoutProps {
  children: React.ReactNode;
}

export function RoleBasedLayout({ children }: RoleBasedLayoutProps) {
  const { isAuthenticated, isLoading, role, isAdmin, isTechnician, isCustomer } = useAuthSession();
  const router = useRouter();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show public layout for unauthenticated users
  if (!isAuthenticated) {
    return <PublicLayout>{children}</PublicLayout>;
  }

  // Show role-specific layout based on user role
  if (isAdmin) {
    return <AdminLayout>{children}</AdminLayout>;
  }

  if (isTechnician) {
    return <TechnicianLayout>{children}</TechnicianLayout>;
  }

  if (isCustomer) {
    return <CustomerLayout>{children}</CustomerLayout>;
  }

  // Fallback for users without a valid role
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Invalid User Role</h1>
        <p className="text-muted-foreground mb-4">
          Your account does not have a valid role assigned.
        </p>
        <button
          onClick={() => router.push('/login')}
          className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}