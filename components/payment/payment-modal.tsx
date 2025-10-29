"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CreditCard, Smartphone, QrCode, Building, AlertCircle, CheckCircle, ExternalLink } from 'lucide-react';

interface Invoice {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  outstanding: number;
  dueDate: string;
}

interface PaymentChannel {
  code: string;
  name: string;
  icon?: string;
  fee: number;
  fee_percent: number;
  total_fee: number;
}

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: Invoice | null;
  paymentChannels: PaymentChannel[];
  onSuccess: () => void;
}

export function PaymentModal({ open, onOpenChange, invoice, paymentChannels, onSuccess }: PaymentModalProps) {
  const [selectedChannel, setSelectedChannel] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSelectedChannel('');
      setPaymentResult(null);
      setError('');
    }
  }, [open]);

  const handlePayment = async () => {
    if (!invoice || !selectedChannel) return;

    setIsProcessing(true);
    setError('');

    try {
      const channel = paymentChannels.find(c => c.code === selectedChannel);
      const response = await fetch('/api/payments/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          invoiceId: invoice.id,
          amount: invoice.outstanding,
          method: 'tripay',
          paymentChannel: selectedChannel,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setPaymentResult(result.payment);
      } else {
        setError(result.error || 'Payment creation failed');
      }
    } catch (error) {
      setError('Failed to create payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const getChannelIcon = (code: string) => {
    if (code.includes('QRIS') || code.includes('QR')) return QrCode;
    if (code.includes('OVO') || code.includes('DANA') || code.includes('LINKAJA') || code.includes('SHOPEEPAY')) return Smartphone;
    if (code.includes('VA') || code.includes('VIRTUAL')) return Building;
    return CreditCard;
  };

  const getChannelCategory = (code: string) => {
    if (code.includes('QRIS') || code.includes('QR')) return 'QRIS';
    if (code.includes('OVO') || code.includes('DANA') || code.includes('LINKAJA') || code.includes('SHOPEEPAY')) return 'E-Wallet';
    if (code.includes('VA') || code.includes('VIRTUAL')) return 'Virtual Account';
    return 'Other';
  };

  const calculateTotalAmount = () => {
    if (!invoice || !selectedChannel) return 0;
    const channel = paymentChannels.find(c => c.code === selectedChannel);
    if (!channel) return invoice.outstanding;
    return invoice.outstanding + channel.total_fee;
  };

  const redirectToPayment = () => {
    if (paymentResult?.checkoutUrl || paymentResult?.paymentUrl) {
      window.open(paymentResult.checkoutUrl || paymentResult.paymentUrl, '_blank');
    }
  };

  const completePayment = () => {
    onSuccess();
    onOpenChange(false);
  };

  if (!invoice) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pay Invoice</DialogTitle>
          <DialogDescription>
            Complete payment for invoice {invoice.invoiceNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Invoice Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Invoice Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span>Invoice Number:</span>
                <span className="font-medium">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Due Date:</span>
                <span className="font-medium">
                  {new Date(invoice.dueDate).toLocaleDateString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Amount Due:</span>
                <span className="text-primary">
                  Rp {invoice.outstanding.toLocaleString('id-ID')}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Selection */}
          {!paymentResult && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Select Payment Method</CardTitle>
                <CardDescription>
                  Choose your preferred payment method
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <RadioGroup value={selectedChannel} onValueChange={setSelectedChannel}>
                  {paymentChannels.length > 0 ? (
                    <div className="grid gap-3">
                      {paymentChannels.map((channel) => {
                        const Icon = getChannelIcon(channel.code);
                        const category = getChannelCategory(channel.code);

                        return (
                          <div key={channel.code} className="flex items-center space-x-3">
                            <RadioGroupItem value={channel.code} id={channel.code} />
                            <Label
                              htmlFor={channel.code}
                              className="flex items-center justify-between flex-1 cursor-pointer p-3 border rounded-lg hover:bg-gray-50"
                            >
                              <div className="flex items-center space-x-3">
                                <Icon className="h-5 w-5" />
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <span className="font-medium">{channel.name}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {category}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                {channel.total_fee > 0 && (
                                  <p className="text-sm text-muted-foreground">
                                    +Rp {channel.total_fee.toLocaleString('id-ID')}
                                  </p>
                                )}
                              </div>
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No payment channels available</p>
                    </div>
                  )}
                </RadioGroup>

                {selectedChannel && (
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total Payment:</span>
                      <span className="text-primary">
                        Rp {calculateTotalAmount().toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                )}

                <Button
                  onClick={handlePayment}
                  disabled={!selectedChannel || isProcessing}
                  className="w-full"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Payment...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Continue to Payment
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Payment Result */}
          {paymentResult && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  Payment Created Successfully
                </CardTitle>
                <CardDescription>
                  Your payment has been created. Please complete the payment using the link below.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Reference</p>
                      <p className="font-medium">{paymentResult.reference}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Amount</p>
                      <p className="font-medium">
                        Rp {invoice.outstanding.toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={redirectToPayment}
                    className="w-full"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Payment Page
                  </Button>

                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-2">
                      After completing payment, click the button below to update your invoice status.
                    </p>
                    <Button
                      onClick={completePayment}
                      variant="outline"
                    >
                      I Have Completed Payment
                    </Button>
                  </div>

                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Your payment status will be automatically updated once the payment is confirmed.
                      This usually takes a few moments for e-wallets and up to 24 hours for bank transfers.
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}