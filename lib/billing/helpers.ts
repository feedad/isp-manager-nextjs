import { addDays, addMonths, startOfDay, endOfDay, isBefore, isAfter } from 'date-fns';
import { BillingCycle } from '@/db/schema';

export interface BillingCycleResult {
  invoiceIssueDate: Date;
  dueDate: Date;
  isolationDate: Date;
  nextInvoiceDate: Date;
}

/**
 * Calculate billing cycle dates based on cycle type
 */
export function calculateBillingCycle(
  cycleType: BillingCycle,
  activationDate: Date,
  periodDays: number,
  dueDays: number = 5,
  currentNextInvoiceDate?: Date
): BillingCycleResult {
  const activation = startOfDay(activationDate);

  switch (cycleType) {
    case 'profile':
      return calculateProfileCycle(activation, periodDays, dueDays, currentNextInvoiceDate);
    case 'fixed':
      return calculateFixedCycle(activation, dueDays, currentNextInvoiceDate);
    case 'monthly':
      return calculateMonthlyCycle(activation, dueDays, currentNextInvoiceDate);
    default:
      throw new Error(`Invalid billing cycle type: ${cycleType}`);
  }
}

/**
 * Profile cycle: Isolation date = activation date + period days
 * Invoice issued 5 days before isolation
 */
function calculateProfileCycle(
  activationDate: Date,
  periodDays: number,
  dueDays: number,
  currentNextInvoiceDate?: Date
): BillingCycleResult {
  // If we have a current next invoice date and it's in the future, use it as reference
  const referenceDate = currentNextInvoiceDate && isAfter(currentNextInvoiceDate, new Date())
    ? currentNextInvoiceDate
    : activationDate;

  const isolationDate = addDays(referenceDate, periodDays);
  const invoiceIssueDate = addDays(isolationDate, -dueDays);
  const dueDate = isolationDate; // Due on isolation date
  const nextInvoiceDate = addDays(isolationDate, periodDays); // Next period starts after isolation

  return {
    invoiceIssueDate: startOfDay(invoiceIssueDate),
    dueDate: endOfDay(dueDate),
    isolationDate: startOfDay(isolationDate),
    nextInvoiceDate: startOfDay(nextInvoiceDate)
  };
}

/**
 * Fixed cycle: Isolation date = same day each month (activation day)
 * Invoice issued 5 days before isolation
 */
function calculateFixedCycle(
  activationDate: Date,
  dueDays: number,
  currentNextInvoiceDate?: Date
): BillingCycleResult {
  const activationDay = activationDate.getDate();
  const today = new Date();

  // Find the next isolation date
  let isolationDate = new Date(today.getFullYear(), today.getMonth(), activationDay);

  // If today is past the isolation date this month, move to next month
  if (isAfter(today, isolationDate)) {
    isolationDate = addMonths(isolationDate, 1);
  }

  // If we have a current next invoice date and it's in the future, use it as reference
  if (currentNextInvoiceDate && isAfter(currentNextInvoiceDate, isolationDate)) {
    isolationDate = currentNextInvoiceDate;
  }

  const invoiceIssueDate = addDays(isolationDate, -dueDays);
  const dueDate = isolationDate;
  const nextInvoiceDate = addMonths(isolationDate, 1);

  return {
    invoiceIssueDate: startOfDay(invoiceIssueDate),
    dueDate: endOfDay(dueDate),
    isolationDate: startOfDay(isolationDate),
    nextInvoiceDate: startOfDay(nextInvoiceDate)
  };
}

/**
 * Monthly cycle: Isolation date = 20th of next month
 * Invoice issued on 1st of month, isolation on 20th
 */
function calculateMonthlyCycle(
  activationDate: Date,
  dueDays: number,
  currentNextInvoiceDate?: Date
): BillingCycleResult {
  const today = new Date();

  // Calculate next isolation date (20th of next month)
  let nextMonth = today.getMonth() + 1;
  let nextYear = today.getFullYear();

  if (nextMonth > 11) {
    nextMonth = 0;
    nextYear += 1;
  }

  const isolationDate = new Date(nextYear, nextMonth, 20);

  // If we have a current next invoice date and it's in the future, use it as reference
  const referenceIsolationDate = currentNextInvoiceDate && isAfter(currentNextInvoiceDate, new Date())
    ? currentNextInvoiceDate
    : isolationDate;

  // Invoice issued on 1st of the month
  const invoiceIssueDate = new Date(referenceIsolationDate.getFullYear(), referenceIsolationDate.getMonth(), 1);
  const dueDate = referenceIsolationDate;

  // Next invoice will be on 1st of following month
  const nextInvoiceMonth = referenceIsolationDate.getMonth() + 1;
  const nextInvoiceYear = referenceIsolationDate.getMonth() === 11
    ? referenceIsolationDate.getFullYear() + 1
    : referenceIsolationDate.getFullYear();

  const nextInvoiceDate = new Date(nextInvoiceYear, nextInvoiceMonth, 1);

  return {
    invoiceIssueDate: startOfDay(invoiceIssueDate),
    dueDate: endOfDay(dueDate),
    isolationDate: startOfDay(referenceIsolationDate),
    nextInvoiceDate: startOfDay(nextInvoiceDate)
  };
}

/**
 * Check if a service should be isolated
 */
export function shouldIsolateService(
  status: string,
  isolationDate: Date | null,
  nextInvoiceDate: Date | null
): boolean {
  if (status !== 'active') return false;

  const now = new Date();

  // If there's no isolation date, don't isolate
  if (!isolationDate) return false;

  // If current date is past isolation date, should be isolated
  return isAfter(now, endOfDay(isolationDate));
}

/**
 * Check if an invoice should be generated
 */
export function shouldGenerateInvoice(
  lastInvoiceDate: Date | null,
  nextInvoiceDate: Date | null,
  status: string
): boolean {
  if (status !== 'active') return false;

  const now = new Date();

  // If no next invoice date, don't generate
  if (!nextInvoiceDate) return false;

  // If last invoice date is after or same as next invoice date, don't generate
  if (lastInvoiceDate && !isAfter(nextInvoiceDate, lastInvoiceDate)) return false;

  // If current date is after or equal to next invoice date, generate
  return !isBefore(now, startOfDay(nextInvoiceDate));
}

/**
 * Calculate prorated amount for partial billing periods
 */
export function calculateProratedAmount(
  fullAmount: number,
  totalDays: number,
  actualDays: number
): number {
  if (totalDays <= 0 || actualDays <= 0) return 0;

  return Math.round((fullAmount / totalDays) * actualDays * 100) / 100;
}

/**
 * Calculate invoice items with tax
 */
export function calculateInvoiceItems(
  baseAmount: number,
  taxRate: number,
  setupFee: number = 0
) {
  const subtotal = baseAmount + setupFee;
  const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
  const totalAmount = subtotal + taxAmount;

  return {
    baseAmount,
    setupFee,
    subtotal,
    taxAmount,
    totalAmount
  };
}

/**
 * Generate invoice number
 */
export function generateInvoiceNumber(
  customerId: string,
  date: Date = new Date()
): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const timestamp = date.getTime().toString().slice(-6);

  return `INV-${customerId}-${year}${month}${day}-${timestamp}`;
}

/**
 * Generate payment number
 */
export function generatePaymentNumber(
  invoiceNumber: string,
  date: Date = new Date()
): string {
  const timestamp = date.getTime().toString().slice(-6);
  return `PAY-${invoiceNumber}-${timestamp}`;
}

/**
 * Generate customer ID
 */
export function generateCustomerId(ispCode: string = 'ISP', sequence: number): string {
  return `${ispCode}${String(sequence).padStart(6, '0')}`;
}

/**
 * Generate service ID
 */
export function generateServiceId(customerId: string, sequence: number): string {
  return `${customerId}-${String(sequence).padStart(3, '0')}`;
}

/**
 * Generate voucher code
 */
export function generateVoucherCode(length: number = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';

  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return result;
}

/**
 * Calculate reconnection date based on method
 */
export function calculateReconnectionDate(
  isolationDate: Date | null,
  paymentDate: Date,
  method: 'from_isolation_date' | 'from_payment_date'
): Date {
  if (method === 'from_payment_date') {
    return paymentDate;
  }

  // If from isolation date and there's an isolation date, use it
  if (isolationDate && isAfter(paymentDate, isolationDate)) {
    return isolationDate;
  }

  // Otherwise use payment date
  return paymentDate;
}