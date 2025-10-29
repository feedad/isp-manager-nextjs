import {
  pgTable,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  jsonb,
  uuid,
  pgEnum,
  primaryKey,
  index
} from "drizzle-orm/pg-core";

// Enums for various entities
export const userRoleEnum = pgEnum("user_role", ["admin", "technician", "customer"]);
export const genderEnum = pgEnum("gender", ["male", "female"]);
export const customerStatusEnum = pgEnum("customer_status", ["active", "suspended", "terminated"]);
export const serviceStatusEnum = pgEnum("service_status", ["active", "suspended", "terminated"]);
export const billingCycleEnum = pgEnum("billing_cycle", ["profile", "fixed", "monthly"]);
export const invoiceStatusEnum = pgEnum("invoice_status", ["draft", "issued", "paid", "overdue", "cancelled"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "success", "failed", "expired"]);
export const paymentMethodEnum = pgEnum("payment_method", ["tripay", "duitku", "manual", "transfer"]);
export const ticketStatusEnum = pgEnum("ticket_status", ["open", "in_progress", "resolved", "closed"]);
export const ticketPriorityEnum = pgEnum("ticket_priority", ["low", "medium", "high", "urgent"]);
export const deviceStatusEnum = pgEnum("device_status", ["online", "offline", "warning", "error"]);
export const deviceTypeEnum = pgEnum("device_type", ["olt", "router", "mikrotik", "switch", "access_point", "onu"]);
export const reconnectionMethodEnum = pgEnum("reconnection_method", ["from_isolation_date", "from_payment_date"]);

// Enhanced User table with role and ISP support
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: userRoleEnum("role").default("customer").notNull(),
  phone: text("phone"),
  address: text("address"),
  isActive: boolean("is_active").default(true).notNull(),
  lastLoginAt: timestamp("last_login_at"),
  ispId: text("isp_id"), // For multi-tenancy
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  emailIdx: index("user_email_idx").on(table.email),
  roleIdx: index("user_role_idx").on(table.role),
}));

// Customer profile table
export const customer = pgTable("customer", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
  customerId: text("customer_id").notNull().unique(), // Customer ID like ISP001
  nik: text("nik").unique(), // National ID
  gender: genderEnum("gender"),
  birthDate: timestamp("birth_date"),
  company: text("company"),
  taxId: text("tax_id"),
  status: customerStatusEnum("status").default("active").notNull(),
  registrationDate: timestamp("registration_date").defaultNow().notNull(),
  notes: text("notes"),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  customerIdIdx: index("customer_customer_id_idx").on(table.customerId),
  userIdIdx: index("customer_user_id_idx").on(table.userId),
}));

// Service packages table
export const servicePackage = pgTable("service_package", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // internet, tv, phone, combo
  speed: text("speed"), // e.g., "10 Mbps"
  quota: text("quota"), // e.g., "Unlimited", "100GB"
  periodDays: integer("period_days").notNull(), // Service period in days
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default(0), // Tax percentage
  isActive: boolean("is_active").default(true).notNull(),
  setupFee: numeric("setup_fee", { precision: 10, scale: 2 }).default(0),
  isolationPackageId: text("isolation_package_id"), // Package to use when isolated
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Customer services table
export const customerService = pgTable("customer_service", {
  id: text("id").primaryKey(),
  customerId: text("customer_id").references(() => customer.id, { onDelete: "cascade" }).notNull(),
  packageId: text("package_id").references(() => servicePackage.id).notNull(),
  serviceId: text("service_id").notNull().unique(), // Service identifier like ISP001-001
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  ipAddress: text("ip_address"),
  macAddress: text("mac_address"),
  activationDate: timestamp("activation_date").defaultNow().notNull(),
  status: serviceStatusEnum("status").default("active").notNull(),
  billingCycle: billingCycleEnum("billing_cycle").notNull(),
  reconnectionMethod: reconnectionMethodEnum("reconnection_method").default("from_isolation_date").notNull(),
  isolationDate: timestamp("isolation_date"),
  lastInvoiceDate: timestamp("last_invoice_date"),
  nextInvoiceDate: timestamp("next_invoice_date"),
  isolationUserGroup: text("isolation_user_group"), // For Mikrotik integration
  nasId: text("nas_id"), // Network Access Server ID
  mikrotikProfile: text("mikrotik_profile"), // Mikrotik profile name
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  serviceIdIdx: index("customer_service_service_id_idx").on(table.serviceId),
  customerIdIdx: index("customer_service_customer_id_idx").on(table.customerId),
  statusIdx: index("customer_service_status_idx").on(table.status),
  nextInvoiceDateIdx: index("customer_service_next_invoice_date_idx").on(table.nextInvoiceDate),
}));

// Billing profile table
export const billingProfile = pgTable("billing_profile", {
  id: text("id").primaryKey(),
  customerId: text("customer_id").references(() => customer.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(),
  cycleType: billingCycleEnum("cycle_type").notNull(),
  dueDays: integer("due_days").default(5).notNull(), // Days before invoice is due
  enableTax: boolean("enable_tax").default(false).notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default(0),
  autoBilling: boolean("auto_billing").default(true).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Invoice table
export const invoice = pgTable("invoice", {
  id: text("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  customerId: text("customer_id").references(() => customer.id, { onDelete: "cascade" }).notNull(),
  serviceId: text("service_id").references(() => customerService.id).notNull(),
  billingProfileId: text("billing_profile_id").references(() => billingProfile.id).notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  dueDate: timestamp("due_date").notNull(),
  issueDate: timestamp("issue_date").defaultNow().notNull(),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxAmount: numeric("tax_amount", { precision: 10, scale: 2 }).default(0),
  totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 10, scale: 2 }).default(0),
  status: invoiceStatusEnum("status").default("draft").notNull(),
  items: jsonb("items").notNull(), // JSON array of invoice items
  notes: text("notes"),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  invoiceNumberIdx: index("invoice_invoice_number_idx").on(table.invoiceNumber),
  customerIdIdx: index("invoice_customer_id_idx").on(table.customerId),
  statusIdx: index("invoice_status_idx").on(table.status),
  dueDateIdx: index("invoice_due_date_idx").on(table.dueDate),
}));

// Payment table
export const payment = pgTable("payment", {
  id: text("id").primaryKey(),
  invoiceId: text("invoice_id").references(() => invoice.id, { onDelete: "cascade" }).notNull(),
  paymentNumber: text("payment_number").notNull().unique(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  method: paymentMethodEnum("method").notNull(),
  gateway: text("gateway"), // tripay, duitku, etc.
  gatewayReference: text("gateway_reference"),
  gatewayFee: numeric("gateway_fee", { precision: 10, scale: 2 }).default(0),
  status: paymentStatusEnum("status").default("pending").notNull(),
  paymentDate: timestamp("payment_date"),
  expiresAt: timestamp("expires_at"),
  metadata: jsonb("metadata"), // Gateway response data
  notes: text("notes"),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  paymentNumberIdx: index("payment_payment_number_idx").on(table.paymentNumber),
  invoiceIdIdx: index("payment_invoice_id_idx").on(table.invoiceId),
  statusIdx: index("payment_status_idx").on(table.status),
  gatewayReferenceIdx: index("payment_gateway_reference_idx").on(table.gatewayReference),
}));

// Network devices table
export const networkDevice = pgTable("network_device", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: deviceTypeEnum("type").notNull(),
  brand: text("brand"),
  model: text("model"),
  ipAddress: text("ip_address").notNull().unique(),
  port: integer("port").default(161),
  username: text("username").notNull(),
  password: text("password").notNull(),
  snmpCommunity: text("snmp_community"),
  location: text("location"),
  coordinates: text("coordinates"), // lat,lng
  status: deviceStatusEnum("status").default("offline").notNull(),
  lastSeen: timestamp("last_seen"),
  configuration: jsonb("configuration"), // Device-specific config
  metadata: jsonb("metadata"), // Additional device data
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  ipAddressIdx: index("network_device_ip_address_idx").on(table.ipAddress),
  typeIdx: index("network_device_type_idx").on(table.type),
  statusIdx: index("network_device_status_idx").on(table.status),
}));

// Support tickets table
export const supportTicket = pgTable("support_ticket", {
  id: text("id").primaryKey(),
  ticketNumber: text("ticket_number").notNull().unique(),
  customerId: text("customer_id").references(() => customer.id, { onDelete: "cascade" }).notNull(),
  assignedTo: text("assigned_to").references(() => user.id),
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  priority: ticketPriorityEnum("priority").default("medium").notNull(),
  status: ticketStatusEnum("status").default("open").notNull(),
  resolution: text("resolution"),
  resolvedAt: timestamp("resolved_at"),
  createdBy: text("created_by").references(() => user.id).notNull(),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  ticketNumberIdx: index("support_ticket_ticket_number_idx").on(table.ticketNumber),
  customerIdIdx: index("support_ticket_customer_id_idx").on(table.customerId),
  statusIdx: index("support_ticket_status_idx").on(table.status),
  priorityIdx: index("support_ticket_priority_idx").on(table.priority),
}));

// Ticket responses table
export const ticketResponse = pgTable("ticket_response", {
  id: text("id").primaryKey(),
  ticketId: text("ticket_id").references(() => supportTicket.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").references(() => user.id).notNull(),
  message: text("message").notNull(),
  isInternal: boolean("is_internal").default(false).notNull(), // Internal note vs customer response
  attachments: jsonb("attachments"), // Array of file paths
  createdBy: text("created_by").references(() => user.id).notNull(),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Hotspot vouchers table
export const hotspotVoucher = pgTable("hotspot_voucher", {
  id: text("id").primaryKey(),
  voucherCode: text("voucher_code").notNull().unique(),
  packageId: text("package_id").references(() => servicePackage.id).notNull(),
  profile: text("profile").notNull(), // Mikrotik hotspot profile
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  timeLimit: text("time_limit"), // e.g., "1h", "1d"
  dataLimit: text("data_limit"), // e.g., "1GB"
  uptimeLimit: text("uptime_limit"), // e.g., "1h"
  status: text("status").notNull().default("available"), // available, used, expired
  usedAt: timestamp("used_at"),
  usedBy: text("used_by"), // Customer info
  expiresAt: timestamp("expires_at"),
  generatedBy: text("generated_by").references(() => user.id).notNull(),
  qrCode: text("qr_code"), // Base64 encoded QR code
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  voucherCodeIdx: index("hotspot_voucher_voucher_code_idx").on(table.voucherCode),
  usernameIdx: index("hotspot_voucher_username_idx").on(table.username),
  statusIdx: index("hotspot_voucher_status_idx").on(table.status),
}));

// ISP configuration table (for multi-tenancy)
export const ispConfiguration = pgTable("isp_configuration", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  displayName: text("display_name").notNull(),
  domain: text("domain"),
  logo: text("logo"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  address: text("address"),
  taxEnabled: boolean("tax_enabled").default(false).notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default(0),
  currency: text("currency").default("IDR").notNull(),
  timezone: text("timezone").default("Asia/Jakarta").notNull(),
  dateFormat: text("date_format").default("DD/MM/YYYY").notNull(),
  settings: jsonb("settings"), // Additional ISP-specific settings
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Audit log table
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  oldValues: jsonb("old_values"),
  newValues: jsonb("new_values"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("audit_log_user_id_idx").on(table.userId),
  actionIdx: index("audit_log_action_idx").on(table.action),
  entityIdx: index("audit_log_entity_idx").on(table.entity),
  createdAtIdx: index("audit_log_created_at_idx").on(table.createdAt),
}));

// System notifications table
export const notification = pgTable("notification", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id).notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull(), // info, warning, error, success
  isRead: boolean("is_read").default(false).notNull(),
  metadata: jsonb("metadata"),
  expiresAt: timestamp("expires_at"),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("notification_user_id_idx").on(table.userId),
  isReadIdx: index("notification_is_read_idx").on(table.isRead),
  createdAtIdx: index("notification_created_at_idx").on(table.createdAt),
}));

// Background jobs table (for BullMQ persistence)
export const backgroundJob = pgTable("background_job", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  data: jsonb("data").notNull(),
  opts: jsonb("opts"),
  status: text("status").notNull().default("waiting"), // waiting, active, completed, failed
  result: jsonb("result"),
  error: text("error"),
  progress: integer("progress").default(0),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  failedAt: timestamp("failed_at"),
  nextRunAt: timestamp("next_run_at"),
  attempts: integer("attempts").default(0),
  maxAttempts: integer("max_attempts").default(3),
  cronExpression: text("cron_expression"),
  ispId: text("isp_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  statusIdx: index("background_job_status_idx").on(table.status),
  nextRunAtIdx: index("background_job_next_run_at_idx").on(table.nextRunAt),
  nameIdx: index("background_job_name_idx").on(table.name),
}));