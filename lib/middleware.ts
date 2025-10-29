import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

// Route protection configuration
const routePermissions = {
  // Admin only routes
  admin: [
    '/admin',
    '/api/admin',
    '/api/users',
    '/api/service-packages',
    '/api/isp-configuration',
    '/api/audit-logs',
    '/api/system',
  ],

  // Technician routes
  technician: [
    '/technician',
    '/api/technician',
    '/api/support-tickets',
    '/api/network-devices',
    '/api/hotspot-vouchers',
  ],

  // Customer routes
  customer: [
    '/customer',
    '/api/customer',
    '/api/invoices',
    '/api/payments',
    '/api/support-tickets/my',
  ],

  // Public routes (no authentication required)
  public: [
    '/',
    '/login',
    '/register',
    '/forgot-password',
    '/api/auth',
    '/api/public',
  ],

  // Common authenticated routes
  authenticated: [
    '/dashboard',
    '/profile',
    '/settings',
    '/api/user',
    '/api/notifications',
  ],
};

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files, images, etc.
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/health') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.') // static files
  ) {
    return NextResponse.next();
  }

  try {
    // Get session using better-auth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const isAuthenticated = !!session?.user;
    const userRole = session?.user?.role as 'admin' | 'technician' | 'customer' | null;

    // Define helper function to check if path matches pattern
    const matchesRoute = (patterns: string[], path: string): boolean => {
      return patterns.some(pattern => {
        if (pattern === path) return true;
        if (pattern.endsWith('/')) {
          return path.startsWith(pattern);
        }
        return path.startsWith(pattern + '/');
      });
    };

    // Redirect authenticated users away from auth pages
    if (isAuthenticated && matchesRoute(['/login', '/register'], pathname)) {
      const dashboardPath = userRole === 'admin' ? '/admin' :
                           userRole === 'technician' ? '/technician' :
                           '/customer';
      return NextResponse.redirect(new URL(dashboardPath, request.url));
    }

    // Public routes - always accessible
    if (matchesRoute(routePermissions.public, pathname)) {
      return NextResponse.next();
    }

    // Check if user is authenticated for protected routes
    if (!isAuthenticated) {
      // Redirect to login with return URL
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('returnTo', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check role-based permissions
    const hasPermission = (role: string | null): boolean => {
      if (!role) return false;

      // Admin can access everything
      if (role === 'admin') return true;

      // Check technician permissions
      if (role === 'technician') {
        return (
          matchesRoute(routePermissions.technician, pathname) ||
          matchesRoute(routePermissions.authenticated, pathname) ||
          matchesRoute(routePermissions.customer, pathname) // Technicians can view customer data
        );
      }

      // Check customer permissions
      if (role === 'customer') {
        return (
          matchesRoute(routePermissions.customer, pathname) ||
          matchesRoute(routePermissions.authenticated, pathname)
        );
      }

      return false;
    };

    // Redirect if user doesn't have permission
    if (!hasPermission(userRole)) {
      // Redirect to appropriate dashboard based on role
      const dashboardPath = userRole === 'admin' ? '/admin' :
                           userRole === 'technician' ? '/technician' :
                           userRole === 'customer' ? '/customer' :
                           '/login';

      return NextResponse.redirect(new URL(dashboardPath, request.url));
    }

    // Add user information to request headers for API routes
    if (pathname.startsWith('/api/')) {
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-user-id', session.user.id);
      requestHeaders.set('x-user-role', userRole || '');
      requestHeaders.set('x-user-email', session.user.email || '');

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    return NextResponse.next();

  } catch (error) {
    console.error('Middleware error:', error);

    // If there's an error with session validation, redirect to login
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('returnTo', pathname);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};