"use client";

import { useState, useEffect } from 'react';
import { useAuthSession } from '@/lib/auth-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Ticket,
  Server,
  Wifi,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  QrCode,
  Activity,
  TrendingUp,
  MapPin,
  Tool,
} from 'lucide-react';
import Link from 'next/link';

interface TechnicianStats {
  tickets: {
    assigned: number;
    open: number;
    resolvedToday: number;
    avgResolutionTime: number;
  };
  network: {
    devicesOnline: number;
    devicesTotal: number;
    alerts: number;
    maintenanceScheduled: number;
  };
  customers: {
    totalAssigned: number;
    activeIssues: number;
    newThisWeek: number;
  };
  vouchers: {
    generated: number;
    sold: number;
    used: number;
    available: number;
  };
}

export default function TechnicianDashboard() {
  const { user, isTechnician } = useAuthSession();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<TechnicianStats | null>(null);
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [networkStatus, setNetworkStatus] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isTechnician) {
      fetchDashboardData();
    }
  }, [isTechnician]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch technician stats
      const statsResponse = await fetch('/api/technician/dashboard/stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData.stats);
      }

      // Fetch recent tickets
      const ticketsResponse = await fetch('/api/technician/tickets?limit=5&status=open,in_progress');
      if (ticketsResponse.ok) {
        const ticketsData = await ticketsResponse.json();
        setRecentTickets(ticketsData.tickets || []);
      }

      // Fetch network status
      const networkResponse = await fetch('/api/technician/network/status');
      if (networkResponse.ok) {
        const networkData = await networkResponse.json();
        setNetworkStatus(networkData.devices || []);
      }

    } catch (error) {
      console.error('Error fetching technician dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  if (!isTechnician) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
          <p className="text-muted-foreground">This area is for technicians only.</p>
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Technician Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {user?.name}! Here's your current workload and system status.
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
            <Link href="/technician/tickets/new">
              <Ticket className="h-4 w-4 mr-2" />
              New Ticket
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned Tickets</CardTitle>
            <Ticket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.tickets.assigned || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-blue-600">
                {stats?.tickets.open || 0} open
              </span>
              <span className="text-green-600">
                {stats?.tickets.resolvedToday || 0} today
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Network Devices</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.network.devicesOnline || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-green-600">
                Online
              </span>
              {stats?.network.alerts && stats.network.alerts > 0 && (
                <span className="text-red-600">
                  {stats.network.alerts} alerts
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.customers.totalAssigned || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-red-600">
                {stats?.customers.activeIssues || 0} issues
              </span>
              <span className="text-blue-600">
                {stats?.customers.newThisWeek || 0} new
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hotspot Vouchers</CardTitle>
            <QrCode className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.vouchers.available || 0}</div>
            <div className="flex space-x-4 text-xs text-muted-foreground">
              <span className="text-blue-600">
                {stats?.vouchers.sold || 0} sold
              </span>
              <span className="text-green-600">
                {stats?.vouchers.used || 0} used
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Tickets */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Ticket className="h-5 w-5 mr-2" />
              Recent Tickets
            </CardTitle>
            <CardDescription>
              Your most recent support tickets
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentTickets.length > 0 ? (
              <div className="space-y-4">
                {recentTickets.map((ticket) => (
                  <div key={ticket.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium text-sm">{ticket.ticketNumber}</h3>
                        <Badge className={getPriorityColor(ticket.priority)}>
                          {ticket.priority}
                        </Badge>
                        <Badge className={getStatusColor(ticket.status)}>
                          {ticket.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <p className="text-sm font-medium mb-1">{ticket.subject}</p>
                    <p className="text-xs text-muted-foreground mb-2">
                      Customer: {ticket.customer?.name || 'Unknown'}
                    </p>
                    <div className="flex justify-between items-center">
                      <p className="text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 inline mr-1" />
                        {ticket.customer?.address || 'No location'}
                      </p>
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/technician/tickets/${ticket.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/technician/tickets">View All Tickets</Link>
                </Button>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Ticket className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No tickets assigned</h3>
                <p>You don't have any assigned tickets at the moment.</p>
              </div>
            )}
          </CardContent>
        </Card>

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
            {networkStatus.length > 0 ? (
              <div className="space-y-4">
                {networkStatus.slice(0, 5).map((device) => (
                  <div key={device.id} className="border rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium text-sm">{device.name}</h3>
                        <Badge className={device.status === 'online' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                          {device.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {device.type}
                      </p>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground">IP: {device.ipAddress}</span>
                      {device.lastSeen && (
                        <span>
                          Last seen: {new Date(device.lastSeen).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/technician/network">View All Devices</Link>
                </Button>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Server className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No devices found</h3>
                <p>No network devices are currently monitored.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common technician tasks and tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/technician/tickets/new">
                <Ticket className="h-4 w-4 mr-2" />
                Create Ticket
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/technician/vouchers">
                <QrCode className="h-4 w-4 mr-2" />
                Generate Vouchers
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/technician/customers">
                <Users className="h-4 w-4 mr-2" />
                View Customers
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/technician/network">
                <Tool className="h-4 w-4 mr-2" />
                Network Tools
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Performance Metrics
          </CardTitle>
          <CardDescription>
            Your performance and productivity statistics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {stats?.tickets.avgResolutionTime || 0}
              </div>
              <p className="text-sm text-muted-foreground">Avg Resolution Time (min)</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {stats?.tickets.resolvedToday || 0}
              </div>
              <p className="text-sm text-muted-foreground">Tickets Resolved Today</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {stats?.network.maintenanceScheduled || 0}
              </div>
              <p className="text-sm text-muted-foreground">Scheduled Maintenance</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}