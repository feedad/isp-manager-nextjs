import { z } from 'zod';
import {
  userRoleEnum,
  genderEnum,
  customerStatusEnum,
  serviceStatusEnum,
  billingCycleEnum,
  invoiceStatusEnum,
  paymentStatusEnum,
  paymentMethodEnum,
  ticketStatusEnum,
  ticketPriorityEnum,
  deviceStatusEnum,
  deviceTypeEnum,
  reconnectionMethodEnum
} from '@/db/schema';

// User validation schemas
export const userCreateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  role: userRoleEnum.default('customer'),
  phone: z.string().optional(),
  address: z.string().optional(),
  isActive: z.boolean().default(true),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const userUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100).optional(),
  email: z.string().email('Invalid email address').optional(),
  role: userRoleEnum.optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
});

// Customer validation schemas
export const customerCreateSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  customerId: z.string().min(1, 'Customer ID is required'),
  nik: z.string().optional(),
  gender: genderEnum.optional(),
  birthDate: z.date().optional(),
  company: z.string().optional(),
  taxId: z.string().optional(),
  status: customerStatusEnum.default('active'),
  notes: z.string().optional(),
});

export const customerUpdateSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required').optional(),
  nik: z.string().optional(),
  gender: genderEnum.optional(),
  birthDate: z.date().optional(),
  company: z.string().optional(),
  taxId: z.string().optional(),
  status: customerStatusEnum.optional(),
  notes: z.string().optional(),
});

// Service package validation schemas
export const servicePackageCreateSchema = z.object({
  name: z.string().min(1, 'Package name is required').max(100),
  description: z.string().optional(),
  type: z.string().min(1, 'Package type is required'),
  speed: z.string().optional(),
  quota: z.string().optional(),
  periodDays: z.number().min(1, 'Period must be at least 1 day'),
  price: z.number().min(0, 'Price must be non-negative'),
  taxRate: z.number().min(0, 'Tax rate must be non-negative').max(100, 'Tax rate cannot exceed 100%'),
  isActive: z.boolean().default(true),
  setupFee: z.number().min(0, 'Setup fee must be non-negative'),
  isolationPackageId: z.string().optional(),
});

export const servicePackageUpdateSchema = z.object({
  name: z.string().min(1, 'Package name is required').max(100).optional(),
  description: z.string().optional(),
  type: z.string().min(1, 'Package type is required').optional(),
  speed: z.string().optional(),
  quota: z.string().optional(),
  periodDays: z.number().min(1, 'Period must be at least 1 day').optional(),
  price: z.number().min(0, 'Price must be non-negative').optional(),
  taxRate: z.number().min(0, 'Tax rate must be non-negative').max(100, 'Tax rate cannot exceed 100%').optional(),
  isActive: z.boolean().optional(),
  setupFee: z.number().min(0, 'Setup fee must be non-negative').optional(),
  isolationPackageId: z.string().optional(),
});

// Customer service validation schemas
export const customerServiceCreateSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  packageId: z.string().min(1, 'Package ID is required'),
  serviceId: z.string().min(1, 'Service ID is required'),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  ipAddress: z.string().optional(),
  macAddress: z.string().optional(),
  status: serviceStatusEnum.default('active'),
  billingCycle: billingCycleEnum,
  reconnectionMethod: reconnectionMethodEnum.default('from_isolation_date'),
  isolationUserGroup: z.string().optional(),
  nasId: z.string().optional(),
  mikrotikProfile: z.string().optional(),
});

export const customerServiceUpdateSchema = z.object({
  packageId: z.string().min(1, 'Package ID is required').optional(),
  serviceId: z.string().min(1, 'Service ID is required').optional(),
  username: z.string().min(1, 'Username is required').optional(),
  password: z.string().min(1, 'Password is required').optional(),
  ipAddress: z.string().optional(),
  macAddress: z.string().optional(),
  status: serviceStatusEnum.optional(),
  billingCycle: billingCycleEnum.optional(),
  reconnectionMethod: reconnectionMethodEnum.optional(),
  isolationUserGroup: z.string().optional(),
  nasId: z.string().optional(),
  mikrotikProfile: z.string().optional(),
});

// Billing profile validation schemas
export const billingProfileCreateSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  name: z.string().min(1, 'Profile name is required'),
  cycleType: billingCycleEnum,
  dueDays: z.number().min(1, 'Due days must be at least 1').default(5),
  enableTax: z.boolean().default(false),
  taxRate: z.number().min(0, 'Tax rate must be non-negative').max(100, 'Tax rate cannot exceed 100%'),
  autoBilling: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const billingProfileUpdateSchema = z.object({
  name: z.string().min(1, 'Profile name is required').optional(),
  cycleType: billingCycleEnum.optional(),
  dueDays: z.number().min(1, 'Due days must be at least 1').optional(),
  enableTax: z.boolean().optional(),
  taxRate: z.number().min(0, 'Tax rate must be non-negative').max(100, 'Tax rate cannot exceed 100%').optional(),
  autoBilling: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

// Invoice validation schemas
export const invoiceCreateSchema = z.object({
  invoiceNumber: z.string().min(1, 'Invoice number is required'),
  customerId: z.string().min(1, 'Customer ID is required'),
  serviceId: z.string().min(1, 'Service ID is required'),
  billingProfileId: z.string().min(1, 'Billing profile ID is required'),
  periodStart: z.date(),
  periodEnd: z.date(),
  dueDate: z.date(),
  issueDate: z.date().default(new Date()),
  subtotal: z.number().min(0, 'Subtotal must be non-negative'),
  taxAmount: z.number().min(0, 'Tax amount must be non-negative'),
  totalAmount: z.number().min(0, 'Total amount must be non-negative'),
  paidAmount: z.number().min(0, 'Paid amount must be non-negative').default(0),
  status: invoiceStatusEnum.default('draft'),
  items: z.array(z.object({
    description: z.string(),
    quantity: z.number().min(1),
    unitPrice: z.number().min(0),
    total: z.number().min(0),
  })),
  notes: z.string().optional(),
});

export const invoiceUpdateSchema = z.object({
  periodStart: z.date().optional(),
  periodEnd: z.date().optional(),
  dueDate: z.date().optional(),
  subtotal: z.number().min(0, 'Subtotal must be non-negative').optional(),
  taxAmount: z.number().min(0, 'Tax amount must be non-negative').optional(),
  totalAmount: z.number().min(0, 'Total amount must be non-negative').optional(),
  paidAmount: z.number().min(0, 'Paid amount must be non-negative').optional(),
  status: invoiceStatusEnum.optional(),
  items: z.array(z.object({
    description: z.string(),
    quantity: z.number().min(1),
    unitPrice: z.number().min(0),
    total: z.number().min(0),
  })).optional(),
  notes: z.string().optional(),
});

// Payment validation schemas
export const paymentCreateSchema = z.object({
  invoiceId: z.string().min(1, 'Invoice ID is required'),
  paymentNumber: z.string().min(1, 'Payment number is required'),
  amount: z.number().min(1, 'Amount must be greater than 0'),
  method: paymentMethodEnum,
  gateway: z.string().optional(),
  gatewayReference: z.string().optional(),
  gatewayFee: z.number().min(0, 'Gateway fee must be non-negative').default(0),
  status: paymentStatusEnum.default('pending'),
  paymentDate: z.date().optional(),
  expiresAt: z.date().optional(),
  metadata: z.record(z.any()).optional(),
  notes: z.string().optional(),
});

export const paymentUpdateSchema = z.object({
  amount: z.number().min(1, 'Amount must be greater than 0').optional(),
  method: paymentMethodEnum.optional(),
  gateway: z.string().optional(),
  gatewayReference: z.string().optional(),
  gatewayFee: z.number().min(0, 'Gateway fee must be non-negative').optional(),
  status: paymentStatusEnum.optional(),
  paymentDate: z.date().optional(),
  expiresAt: z.date().optional(),
  metadata: z.record(z.any()).optional(),
  notes: z.string().optional(),
});

// Network device validation schemas
export const networkDeviceCreateSchema = z.object({
  name: z.string().min(1, 'Device name is required').max(100),
  type: deviceTypeEnum,
  brand: z.string().optional(),
  model: z.string().optional(),
  ipAddress: z.string().min(1, 'IP address is required'),
  port: z.number().min(1, 'Port must be at least 1').max(65535, 'Port must be less than 65536').default(161),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  snmpCommunity: z.string().optional(),
  location: z.string().optional(),
  coordinates: z.string().optional(),
  status: deviceStatusEnum.default('offline'),
  configuration: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
});

export const networkDeviceUpdateSchema = z.object({
  name: z.string().min(1, 'Device name is required').max(100).optional(),
  type: deviceTypeEnum.optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  ipAddress: z.string().min(1, 'IP address is required').optional(),
  port: z.number().min(1, 'Port must be at least 1').max(65535, 'Port must be less than 65536').optional(),
  username: z.string().min(1, 'Username is required').optional(),
  password: z.string().min(1, 'Password is required').optional(),
  snmpCommunity: z.string().optional(),
  location: z.string().optional(),
  coordinates: z.string().optional(),
  status: deviceStatusEnum.optional(),
  configuration: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
});

// Support ticket validation schemas
export const supportTicketCreateSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  assignedTo: z.string().optional(),
  subject: z.string().min(1, 'Subject is required').max(200),
  description: z.string().min(1, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  priority: ticketPriorityEnum.default('medium'),
  status: ticketStatusEnum.default('open'),
  resolution: z.string().optional(),
});

export const supportTicketUpdateSchema = z.object({
  assignedTo: z.string().optional(),
  subject: z.string().min(1, 'Subject is required').max(200).optional(),
  description: z.string().min(1, 'Description is required').optional(),
  category: z.string().min(1, 'Category is required').optional(),
  priority: ticketPriorityEnum.optional(),
  status: ticketStatusEnum.optional(),
  resolution: z.string().optional(),
});

// Ticket response validation schemas
export const ticketResponseCreateSchema = z.object({
  ticketId: z.string().min(1, 'Ticket ID is required'),
  message: z.string().min(1, 'Message is required'),
  isInternal: z.boolean().default(false),
  attachments: z.array(z.string()).optional(),
});

export const ticketResponseUpdateSchema = z.object({
  message: z.string().min(1, 'Message is required').optional(),
  isInternal: z.boolean().optional(),
  attachments: z.array(z.string()).optional(),
});

// Hotspot voucher validation schemas
export const hotspotVoucherCreateSchema = z.object({
  voucherCode: z.string().min(1, 'Voucher code is required'),
  packageId: z.string().min(1, 'Package ID is required'),
  profile: z.string().min(1, 'Profile is required'),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  price: z.number().min(0, 'Price must be non-negative'),
  timeLimit: z.string().optional(),
  dataLimit: z.string().optional(),
  uptimeLimit: z.string().optional(),
  status: z.string().default('available'),
  expiresAt: z.date().optional(),
  qrCode: z.string().optional(),
});

export const hotspotVoucherUpdateSchema = z.object({
  voucherCode: z.string().min(1, 'Voucher code is required').optional(),
  packageId: z.string().min(1, 'Package ID is required').optional(),
  profile: z.string().min(1, 'Profile is required').optional(),
  username: z.string().min(1, 'Username is required').optional(),
  password: z.string().min(1, 'Password is required').optional(),
  price: z.number().min(0, 'Price must be non-negative').optional(),
  timeLimit: z.string().optional(),
  dataLimit: z.string().optional(),
  uptimeLimit: z.string().optional(),
  status: z.string().optional(),
  expiresAt: z.date().optional(),
  qrCode: z.string().optional(),
});

// ISP configuration validation schemas
export const ispConfigurationCreateSchema = z.object({
  name: z.string().min(1, 'ISP name is required'),
  displayName: z.string().min(1, 'Display name is required'),
  domain: z.string().optional(),
  logo: z.string().optional(),
  contactEmail: z.string().email('Invalid email address').optional(),
  contactPhone: z.string().optional(),
  address: z.string().optional(),
  taxEnabled: z.boolean().default(false),
  taxRate: z.number().min(0, 'Tax rate must be non-negative').max(100, 'Tax rate cannot exceed 100%'),
  currency: z.string().default('IDR'),
  timezone: z.string().default('Asia/Jakarta'),
  dateFormat: z.string().default('DD/MM/YYYY'),
  settings: z.record(z.any()).optional(),
  isActive: z.boolean().default(true),
});

export const ispConfigurationUpdateSchema = z.object({
  name: z.string().min(1, 'ISP name is required').optional(),
  displayName: z.string().min(1, 'Display name is required').optional(),
  domain: z.string().optional(),
  logo: z.string().optional(),
  contactEmail: z.string().email('Invalid email address').optional(),
  contactPhone: z.string().optional(),
  address: z.string().optional(),
  taxEnabled: z.boolean().optional(),
  taxRate: z.number().min(0, 'Tax rate must be non-negative').max(100, 'Tax rate cannot exceed 100%').optional(),
  currency: z.string().optional(),
  timezone: z.string().optional(),
  dateFormat: z.string().optional(),
  settings: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

// Query schemas for filtering and pagination
export const paginationSchema = z.object({
  page: z.number().min(1, 'Page must be at least 1').default(1),
  limit: z.number().min(1, 'Limit must be at least 1').max(100, 'Limit cannot exceed 100').default(10),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const customerFilterSchema = paginationSchema.extend({
  status: customerStatusEnum.optional(),
  gender: genderEnum.optional(),
});

export const invoiceFilterSchema = paginationSchema.extend({
  customerId: z.string().optional(),
  status: invoiceStatusEnum.optional(),
  dateFrom: z.date().optional(),
  dateTo: z.date().optional(),
});

export const paymentFilterSchema = paginationSchema.extend({
  invoiceId: z.string().optional(),
  method: paymentMethodEnum.optional(),
  status: paymentStatusEnum.optional(),
  dateFrom: z.date().optional(),
  dateTo: z.date().optional(),
});

export const ticketFilterSchema = paginationSchema.extend({
  customerId: z.string().optional(),
  assignedTo: z.string().optional(),
  status: ticketStatusEnum.optional(),
  priority: ticketPriorityEnum.optional(),
  dateFrom: z.date().optional(),
  dateTo: z.date().optional(),
});

// Type exports
export type UserCreate = z.infer<typeof userCreateSchema>;
export type UserUpdate = z.infer<typeof userUpdateSchema>;
export type CustomerCreate = z.infer<typeof customerCreateSchema>;
export type CustomerUpdate = z.infer<typeof customerUpdateSchema>;
export type ServicePackageCreate = z.infer<typeof servicePackageCreateSchema>;
export type ServicePackageUpdate = z.infer<typeof servicePackageUpdateSchema>;
export type CustomerServiceCreate = z.infer<typeof customerServiceCreateSchema>;
export type CustomerServiceUpdate = z.infer<typeof customerServiceUpdateSchema>;
export type BillingProfileCreate = z.infer<typeof billingProfileCreateSchema>;
export type BillingProfileUpdate = z.infer<typeof billingProfileUpdateSchema>;
export type InvoiceCreate = z.infer<typeof invoiceCreateSchema>;
export type InvoiceUpdate = z.infer<typeof invoiceUpdateSchema>;
export type PaymentCreate = z.infer<typeof paymentCreateSchema>;
export type PaymentUpdate = z.infer<typeof paymentUpdateSchema>;
export type NetworkDeviceCreate = z.infer<typeof networkDeviceCreateSchema>;
export type NetworkDeviceUpdate = z.infer<typeof networkDeviceUpdateSchema>;
export type SupportTicketCreate = z.infer<typeof supportTicketCreateSchema>;
export type SupportTicketUpdate = z.infer<typeof supportTicketUpdateSchema>;
export type TicketResponseCreate = z.infer<typeof ticketResponseCreateSchema>;
export type TicketResponseUpdate = z.infer<typeof ticketResponseUpdateSchema>;
export type HotspotVoucherCreate = z.infer<typeof hotspotVoucherCreateSchema>;
export type HotspotVoucherUpdate = z.infer<typeof hotspotVoucherUpdateSchema>;
export type ISPConfigurationCreate = z.infer<typeof ispConfigurationCreateSchema>;
export type ISPConfigurationUpdate = z.infer<typeof ispConfigurationUpdateSchema>;

export type PaginationQuery = z.infer<typeof paginationSchema>;
export type CustomerFilter = z.infer<typeof customerFilterSchema>;
export type InvoiceFilter = z.infer<typeof invoiceFilterSchema>;
export type PaymentFilter = z.infer<typeof paymentFilterSchema>;
export type TicketFilter = z.infer<typeof ticketFilterSchema>;