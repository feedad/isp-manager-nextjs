"use client";

import { useState, useEffect } from 'react';
import { useAuthSession } from '@/lib/auth-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Users,
  CreditCard,
  Server,
  Ticket,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  DollarSign,
  UserPlus,
  Wifi,
  Settings,
  BarChart3,
} from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  customers: {
    total: number;
    active: number;
    new: number;
  };
  services: {
    total: number;
    active: number;
    suspended: number;
  };
  billing: {
    totalRevenue: number;
    thisMonth: number;
    outstanding: number;
    overdueInvoices: number;
  };
  support: {
    totalTickets: number;
    openTickets: number;
    resolvedToday: number;
    avgResponseTime: number;
  };
  network: {
    devicesOnline: number;
    devicesTotal: number;
    alerts: number;
  };
  jobs: {
    billing: {
      waiting: number;
      active: number;
      completed: number;
      failed: number;
    };
    notification: {
      waiting: number;
      active: number;
      completed: number;
      failed: number;
    };
    monitoring: {
      waiting: number;
      active: number;
      completed: number;
      failed: number;
    };
  };
}

export default function AdminDashboard() {
  const { user, isAdmin } = useAuthSession();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchDashboardData();
    }
  }, [isAdmin]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch dashboard stats
      const statsResponse = await fetch('/api/admin/dashboard/stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData.stats);
      }

      // Fetch job stats
      const jobsResponse = await fetch('/api/admin/jobs/stats');
      if (jobsResponse.ok) {
        const jobsData = await jobsResponse.json();
        setStats(prev => prev ? { ...prev, jobs: jobsData.stats } : null);
      }

      // Fetch recent activity
      const activityResponse = await fetch('/api/admin/activity?limit=10');
      if (activityResponse.ok) {
        const activityData = await activityResponse.json();
        setRecentActivity(activityData.activities || []);
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
          <p className="text-muted-foreground">This area is for administrators only.</p>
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {user?.name}! Here's what's happening with your ISP.
          </p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={refreshData}
            disabled={refreshing}
          >
            <Activity className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button asChild>
            <Link href="/admin/settings">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Link>
          </Button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.customers.total || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-green-600">
                +{stats?.customers.new || 0} new
              </span>
              <span className="text-blue-600">
                {stats?.customers.active || 0} active
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Services</CardTitle>
            <Wifi className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.services.active || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-red-600">
                {stats?.services.suspended || 0} suspended
              </span>
              <span className="text-gray-600">
                {stats?.services.total || 0} total
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats?.billing.thisMonth || 0)}
            </div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-green-600">
                {formatCurrency(stats?.billing.totalRevenue || 0)} total
              </span>
              <span className="text-red-600">
                {stats?.billing.overdueInvoices || 0} overdue
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Support Tickets</CardTitle>
            <Ticket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.support.openTickets || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-green-600">
                {stats?.support.resolvedToday || 0} resolved today
              </span>
              <span className="text-blue-600">
                {stats?.support.avgResponseTime || 0} min avg
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Network Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Server className="h-5 w-5 mr-2" />
              Network Status
            </CardTitle>
            <CardDescription>
              Device health and monitoring status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Devices Online</span>
                <span className="font-semibold">
                  {stats?.network.devicesOnline || 0} / {stats?.network.devicesTotal || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full"
                  style={{
                    width: `${((stats?.network.devicesOnline || 0) / (stats?.network.devicesTotal || 1)) * 100}%`
                  }}
                ></div>
              </div>
              {stats?.network.alerts && stats.network.alerts > 0 && (
                <div className="flex items-center text-red-600">
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  <span className="text-sm">{stats.network.alerts} active alerts</span>
                </div>
              )}
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/admin/network">View Network</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="h-5 w-5 mr-2" />
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest system events and actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.length > 0 ? (
                recentActivity.slice(0, 5).map((activity, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      {activity.status === 'success' ? (
                        <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                      ) : activity.status === 'warning' ? (
                        <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5" />
                      ) : (
                        <Clock className="h-4 w-4 text-blue-500 mt-0.5" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <p className="text-xs text-muted-foreground">{activity.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No recent activity</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Job Queue Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="h-5 w-5 mr-2" />
            Background Jobs Status
          </CardTitle>
          <CardDescription>
            Queue and worker status for automated tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.jobs ? (
            <div className="grid gap-4 md:grid-cols-3">
              {Object.entries(stats.jobs).map(([queueName, queueStats]) => (
                <div key={queueName} className="border rounded-lg p-4">
                  <h3 className="font-semibold mb-3 capitalize">{queueName} Queue</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between">
                      <span>Waiting:</span>
                      <span className="font-medium">{queueStats.waiting}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Active:</span>
                      <span className="font-medium text-blue-600">{queueStats.active}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Completed:</span>
                      <span className="font-medium text-green-600">{queueStats.completed}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Failed:</span>
                      <span className="font-medium text-red-600">{queueStats.failed}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No job statistics available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks and operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/admin/customers">
                <UserPlus className="h-4 w-4 mr-2" />
                Add Customer
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/admin/billing/generate-invoices">
                <CreditCard className="h-4 w-4 mr-2" />
                Generate Invoices
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/admin/tickets">
                <Ticket className="h-4 w-4 mr-2" />
                View Tickets
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/admin/reports">
                <TrendingUp className="h-4 w-4 mr-2" />
                View Reports
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}