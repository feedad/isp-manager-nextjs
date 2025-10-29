"use client";

import { useState, useEffect } from 'react';
import { useAuthSession } from '@/lib/auth-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wifi, CreditCard, Ticket, Bell, ArrowUpRight, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface ServiceStatus {
  id: string;
  serviceId: string;
  packageName: string;
  status: string;
  speed?: string;
  quota?: string;
  nextBilling: string;
  outstanding: number;
}

interface RecentInvoice {
  id: string;
  invoiceNumber: string;
  amount: number;
  dueDate: string;
  status: string;
  outstanding: number;
}

interface TicketStats {
  open: number;
  inProgress: number;
  resolved: number;
}

export default function CustomerDashboard() {
  const { user, isCustomer } = useAuthSession();
  const [loading, setLoading] = useState(true);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus | null>(null);
  const [recentInvoices, setRecentInvoices] = useState<RecentInvoice[]>([]);
  const [ticketStats, setTicketStats] = useState<TicketStats>({ open: 0, inProgress: 0, resolved: 0 });
  const [notifications, setNotifications] = useState(0);

  useEffect(() => {
    if (isCustomer) {
      fetchDashboardData();
    }
  }, [isCustomer]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch service status
      const serviceResponse = await fetch('/api/customer/services');
      if (serviceResponse.ok) {
        const services = await serviceResponse.json();
        if (services.services && services.services.length > 0) {
          setServiceStatus(services.services[0]);
        }
      }

      // Fetch recent invoices
      const invoiceResponse = await fetch('/api/customer/invoices?limit=3');
      if (invoiceResponse.ok) {
        const invoiceData = await invoiceResponse.json();
        setRecentInvoices(invoiceData.invoices || []);
      }

      // Fetch ticket stats
      const ticketResponse = await fetch('/api/customer/tickets/stats');
      if (ticketResponse.ok) {
        const ticketData = await ticketResponse.json();
        setTicketStats(ticketData);
      }

      // Fetch notifications (placeholder)
      setNotifications(3);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isCustomer) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
          <p className="text-muted-foreground">This area is for customers only.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      case 'terminated': return 'bg-gray-100 text-gray-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getInvoiceStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'issued': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.name}! Here's an overview of your account.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Service Status</CardTitle>
            <Wifi className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {serviceStatus ? (
              <div className="space-y-2">
                <Badge className={getStatusColor(serviceStatus.status)}>
                  {serviceStatus.status.charAt(0).toUpperCase() + serviceStatus.status.slice(1)}
                </Badge>
                <p className="text-2xl font-bold">{serviceStatus.packageName}</p>
                {serviceStatus.speed && (
                  <p className="text-xs text-muted-foreground">{serviceStatus.speed}</p>
                )}
              </div>
            ) : (
              <div className="text-center text-muted-foreground">
                <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                <p className="text-sm">No active services</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Bill</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {serviceStatus && serviceStatus.outstanding > 0 ? (
              <div className="space-y-2">
                <p className="text-2xl font-bold text-red-600">
                  Rp {serviceStatus.outstanding.toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-muted-foreground">
                  Due: {new Date(serviceStatus.nextBilling).toLocaleDateString('id-ID')}
                </p>
                <Button size="sm" asChild>
                  <Link href="/customer/billing">
                    Pay Now <ArrowUpRight className="h-3 w-3 ml-1" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center text-green-600">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  <p className="text-2xl font-bold">Paid</p>
                </div>
                <p className="text-xs text-muted-foreground">All bills paid</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Support Tickets</CardTitle>
            <Ticket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-2xl font-bold">{ticketStats.open + ticketStats.inProgress}</p>
              <p className="text-xs text-muted-foreground">Open tickets</p>
              <div className="flex gap-2 text-xs">
                <span className="text-blue-600">{ticketStats.inProgress} in progress</span>
                <span className="text-green-600">{ticketStats.resolved} resolved</span>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href="/customer/tickets">View Tickets</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Notifications</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-2xl font-bold">{notifications}</p>
              <p className="text-xs text-muted-foreground">Unread notifications</p>
              <Button size="sm" variant="outline" asChild>
                <Link href="/customer/notifications">View All</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Invoices */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>Your latest billing statements</CardDescription>
          </CardHeader>
          <CardContent>
            {recentInvoices.length > 0 ? (
              <div className="space-y-4">
                {recentInvoices.map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="space-y-1">
                      <p className="font-medium text-sm">{invoice.invoiceNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        Due: {new Date(invoice.dueDate).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <Badge className={getInvoiceStatusColor(invoice.status)}>
                        {invoice.status}
                      </Badge>
                      <p className="text-sm font-medium">
                        Rp {invoice.outstanding.toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                ))}
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/customer/billing">View All Invoices</Link>
                </Button>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <CreditCard className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No invoices found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and actions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <Button className="justify-start" variant="outline" asChild>
                <Link href="/customer/billing">
                  <CreditCard className="h-4 w-4 mr-2" />
                  View & Pay Bills
                </Link>
              </Button>
              <Button className="justify-start" variant="outline" asChild>
                <Link href="/customer/tickets/new">
                  <Ticket className="h-4 w-4 mr-2" />
                  Create Support Ticket
                </Link>
              </Button>
              <Button className="justify-start" variant="outline" asChild>
                <Link href="/customer/profile">
                  <Bell className="h-4 w-4 mr-2" />
                  Update Profile
                </Link>
              </Button>
              <Button className="justify-start" variant="outline" asChild>
                <Link href="/customer/services">
                  <Wifi className="h-4 w-4 mr-2" />
                  Service Details
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Service Details */}
      {serviceStatus && (
        <Card>
          <CardHeader>
            <CardTitle>Service Details</CardTitle>
            <CardDescription>Your current internet service information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Service ID</p>
                <p className="font-semibold">{serviceStatus.serviceId}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Package</p>
                <p className="font-semibold">{serviceStatus.packageName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Status</p>
                <Badge className={getStatusColor(serviceStatus.status)}>
                  {serviceStatus.status.charAt(0).toUpperCase() + serviceStatus.status.slice(1)}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Next Billing</p>
                <p className="font-semibold">
                  {new Date(serviceStatus.nextBilling).toLocaleDateString('id-ID')}
                </p>
              </div>
            </div>
            {serviceStatus.speed && serviceStatus.quota && (
              <div className="grid gap-4 md:grid-cols-2 mt-4 pt-4 border-t">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Connection Speed</p>
                  <p className="font-semibold">{serviceStatus.speed}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Data Quota</p>
                  <p className="font-semibold">{serviceStatus.quota}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}