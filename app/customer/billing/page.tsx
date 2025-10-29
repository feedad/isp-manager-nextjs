"use client";

import { useState, useEffect } from 'react';
import { useAuthSession } from '@/lib/auth-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreditCard, Download, Calendar, AlertCircle, CheckCircle, Clock, ExternalLink } from 'lucide-react';
import { PaymentModal } from '@/components/payment/payment-modal';
import Link from 'next/link';

interface Invoice {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  outstanding: number;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
}

interface Payment {
  id: string;
  paymentNumber: string;
  amount: number;
  method: string;
  status: string;
  paymentDate?: string;
  gatewayReference?: string;
}

export default function CustomerBilling() {
  const { user, isCustomer } = useAuthSession();
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentChannels, setPaymentChannels] = useState<any[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  useEffect(() => {
    if (isCustomer) {
      fetchBillingData();
    }
  }, [isCustomer]);

  const fetchBillingData = async () => {
    try {
      setLoading(true);

      // Fetch invoices
      const invoiceResponse = await fetch('/api/customer/invoices');
      if (invoiceResponse.ok) {
        const invoiceData = await invoiceResponse.json();
        setInvoices(invoiceData.invoices || []);
      }

      // Fetch payments
      const paymentResponse = await fetch('/api/customer/payments');
      if (paymentResponse.ok) {
        const paymentData = await paymentResponse.json();
        setPayments(paymentData.payments || []);
      }

      // Fetch payment channels
      const channelsResponse = await fetch('/api/payments/create?amount=100000');
      if (channelsResponse.ok) {
        const channelsData = await channelsResponse.json();
        setPaymentChannels(channelsData.channels?.tripay || []);
      }

    } catch (error) {
      console.error('Error fetching billing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowPaymentModal(true);
  };

  const downloadInvoice = async (invoiceId: string) => {
    try {
      setDownloadingInvoice(invoiceId);
      const response = await fetch(`/api/billing/invoices/${invoiceId}/pdf`);

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoiceId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Failed to download invoice');
      }
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Failed to download invoice');
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'issued': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      case 'overdue': return <AlertCircle className="h-4 w-4" />;
      case 'issued': return <Clock className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      default: return 'bg-blue-100 text-blue-800';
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

  const totalOutstanding = invoices.reduce((sum, inv) => sum + inv.outstanding, 0);
  const hasOverdueInvoices = invoices.some(inv => inv.status === 'overdue');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
          <p className="text-muted-foreground">
            Manage your invoices and payments
          </p>
        </div>
        {totalOutstanding > 0 && (
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Total Outstanding</p>
            <p className="text-2xl font-bold text-red-600">
              Rp {totalOutstanding.toLocaleString('id-ID')}
            </p>
          </div>
        )}
      </div>

      {/* Alert for overdue invoices */}
      {hasOverdueInvoices && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-medium text-red-800">You have overdue invoices</p>
                <p className="text-sm text-red-600">
                  Please pay immediately to avoid service interruption.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="invoices" className="space-y-4">
        <TabsList>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
              <CardDescription>Your billing statements and payment history</CardDescription>
            </CardHeader>
            <CardContent>
              {invoices.length > 0 ? (
                <div className="space-y-4">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="border rounded-lg p-4 space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold">{invoice.invoiceNumber}</h3>
                            <Badge className={getStatusColor(invoice.status)}>
                              {getStatusIcon(invoice.status)}
                              <span className="ml-1">
                                {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                              </span>
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Issue: {new Date(invoice.issueDate).toLocaleDateString('id-ID')} |
                            Due: {new Date(invoice.dueDate).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                        <div className="text-right space-y-2">
                          <div>
                            <p className="text-sm text-muted-foreground">Total</p>
                            <p className="text-lg font-bold">
                              Rp {invoice.totalAmount.toLocaleString('id-ID')}
                            </p>
                          </div>
                          {invoice.outstanding > 0 ? (
                            <div>
                              <p className="text-sm text-red-600">Outstanding</p>
                              <p className="font-semibold text-red-600">
                                Rp {invoice.outstanding.toLocaleString('id-ID')}
                              </p>
                            </div>
                          ) : (
                            <div className="flex items-center text-green-600">
                              <CheckCircle className="h-4 w-4 mr-1" />
                              <p className="font-semibold">Paid</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Invoice Items */}
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">Invoice Details</h4>
                        <div className="bg-gray-50 p-3 rounded space-y-2">
                          {invoice.items.map((item, index) => (
                            <div key={index} className="flex justify-between text-sm">
                              <span>{item.description}</span>
                              <span>Rp {item.total.toLocaleString('id-ID')}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex justify-between items-center pt-2 border-t">
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => downloadInvoice(invoice.id)}
                            disabled={downloadingInvoice === invoice.id}
                          >
                            {downloadingInvoice === invoice.id ? (
                              <div className="animate-spin h-4 w-4 border-b-2 border-current rounded-full" />
                            ) : (
                              <Download className="h-4 w-4 mr-1" />
                            )}
                            Download PDF
                          </Button>
                        </div>
                        {invoice.outstanding > 0 && (
                          <Button
                            size="sm"
                            onClick={() => handlePayment(invoice)}
                          >
                            <CreditCard className="h-4 w-4 mr-1" />
                            Pay Now
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-semibold mb-2">No invoices found</h3>
                  <p>You don't have any invoices yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>Your past and recent payments</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length > 0 ? (
                <div className="space-y-4">
                  {payments.map((payment) => (
                    <div key={payment.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold">{payment.paymentNumber}</h3>
                            <Badge className={getPaymentStatusColor(payment.status)}>
                              {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Method: {payment.method.charAt(0).toUpperCase() + payment.method.slice(1)}
                            {payment.paymentDate && (
                              <> | {new Date(payment.paymentDate).toLocaleDateString('id-ID')}</>
                            )}
                          </p>
                          {payment.gatewayReference && (
                            <p className="text-xs text-muted-foreground">
                              Ref: {payment.gatewayReference}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold">
                            Rp {payment.amount.toLocaleString('id-ID')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-semibold mb-2">No payments found</h3>
                  <p>You haven't made any payments yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Payment Modal */}
      <PaymentModal
        open={showPaymentModal}
        onOpenChange={setShowPaymentModal}
        invoice={selectedInvoice}
        paymentChannels={paymentChannels}
        onSuccess={() => {
          setShowPaymentModal(false);
          fetchBillingData(); // Refresh data
        }}
      />
    </div>
  );
}