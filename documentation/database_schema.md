# Database Schema Documentation

## Overview

The ISP Management System uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema is designed to support multi-tenancy and comprehensive ISP management functionality.

## Core Entities

### Users & Authentication

#### `user`
Core user accounts table with role-based access control.

- **id**: Primary key (UUID/Text)
- **name**: User full name
- **email**: Email address (unique)
- **role**: User role (`admin`, `technician`, `customer`)
- **phone**: Phone number
- **address**: Physical address
- **isActive**: Account status
- **lastLoginAt**: Last login timestamp
- **ispId**: Multi-tenancy support

#### `session`, `account`, `verification`
Authentication-related tables from better-auth integration.

### Customer Management

#### `customer`
Customer profile information linked to user accounts.

- **id**: Primary key
- **userId**: Reference to user table
- **customerId**: Human-readable customer ID (e.g., ISP000001)
- **nik**: National ID number
- **gender**: Gender (`male`, `female`)
- **birthDate**: Date of birth
- **company**: Company name (for business customers)
- **taxId**: Tax identification number
- **status**: Customer status (`active`, `suspended`, `terminated`)
- **registrationDate**: Registration date

### Service & Billing

#### `servicePackage`
Available service packages with pricing and configuration.

- **id**: Primary key
- **name**: Package display name
- **type**: Service type (internet, tv, phone, combo)
- **speed**: Connection speed (e.g., "10 Mbps")
- **quota**: Data quota (e.g., "Unlimited", "100GB")
- **periodDays**: Billing period in days
- **price**: Monthly price
- **taxRate**: Tax rate percentage
- **setupFee**: One-time setup fee
- **isolationPackageId**: Package to use when isolated

#### `customerService`
Active customer service subscriptions.

- **id**: Primary key
- **customerId**: Reference to customer
- **packageId**: Reference to service package
- **serviceId**: Unique service identifier
- **username**: Service username (for PPPoE)
- **password**: Service password
- **ipAddress**: Assigned IP address
- **macAddress**: MAC address
- **status**: Service status
- **billingCycle**: Billing cycle type
- **reconnectionMethod**: Reconnection calculation method
- **isolationDate**: Date when service gets isolated
- **nextInvoiceDate**: Next invoice generation date

#### `billingProfile`
Customer billing preferences and cycle configuration.

- **id**: Primary key
- **customerId**: Reference to customer
- **cycleType**: Billing cycle (`profile`, `fixed`, `monthly`)
- **dueDays**: Days before invoice is due
- **enableTax**: Enable tax calculation
- **taxRate**: Custom tax rate
- **autoBilling**: Enable automatic billing

#### `invoice`
Generated invoices for customer services.

- **id**: Primary key
- **invoiceNumber**: Human-readable invoice number
- **customerId**: Reference to customer
- **serviceId**: Reference to customer service
- **billingProfileId**: Reference to billing profile
- **periodStart**: Billing period start
- **periodEnd**: Billing period end
- **dueDate**: Payment due date
- **subtotal**: Subtotal before tax
- **taxAmount**: Tax amount
- **totalAmount**: Total amount payable
- **paidAmount**: Amount already paid
- **status**: Invoice status
- **items**: JSON array of invoice items

#### `payment`
Payment records for invoices.

- **id**: Primary key
- **invoiceId**: Reference to invoice
- **paymentNumber**: Payment reference number
- **amount**: Payment amount
- **method**: Payment method (`tripay`, `duitku`, `manual`, `transfer`)
- **gateway**: Payment gateway used
- **gatewayReference**: Gateway transaction reference
- **gatewayFee**: Processing fee
- **status**: Payment status
- **paymentDate**: Payment completion date

## Billing Cycles

### Profile Cycle
- **Isolation Date**: Activation date + period days
- **Invoice Issue**: 5 days before isolation
- **Example**: 60-day package activated Jan 1 → Isolation Mar 2 → Invoice Feb 25

### Fixed Cycle
- **Isolation Date**: Same day each month as activation date
- **Invoice Issue**: 5 days before isolation
- **Example**: Activated Jan 10 → Isolation Feb 10 → Invoice Feb 5

### Monthly Cycle
- **Isolation Date**: 20th of next month
- **Invoice Issue**: 1st of month
- **Example**: All services invoice on 1st, due on 20th

## Network Management

#### `networkDevice`
Network infrastructure devices for monitoring and management.

- **id**: Primary key
- **name**: Device display name
- **type**: Device type (`olt`, `router`, `mikrotik`, `switch`, `access_point`, `onu`)
- **brand**: Device manufacturer
- **model**: Device model
- **ipAddress**: Management IP address
- **username**: Management username
- **password**: Management password
- **snmpCommunity**: SNMP community string
- **location**: Physical location
- **coordinates**: GPS coordinates
- **status**: Device status
- **configuration**: Device-specific configuration (JSON)

## Customer Support

#### `supportTicket`
Customer support tickets and issue tracking.

- **id**: Primary key
- **ticketNumber**: Human-readable ticket number
- **customerId**: Reference to customer
- **assignedTo**: Assigned technician
- **subject**: Ticket subject
- **description**: Detailed description
- **category**: Issue category
- **priority**: Priority level (`low`, `medium`, `high`, `urgent`)
- **status**: Ticket status (`open`, `in_progress`, `resolved`, `closed`)
- **resolution**: Resolution details

#### `ticketResponse`
Ticket communication and updates.

- **id**: Primary key
- **ticketId**: Reference to support ticket
- **userId**: Response author
- **message**: Response content
- **isInternal**: Internal note vs customer response
- **attachments**: Array of file attachments

## Hotspot System

#### `hotspotVoucher`
Prepaid hotspot vouchers with QR codes.

- **id**: Primary key
- **voucherCode**: Unique voucher code
- **packageId**: Reference to service package
- **profile**: Mikrotik hotspot profile
- **username**: Voucher username
- **password**: Voucher password
- **price**: Voucher price
- **timeLimit**: Time limit (e.g., "2h")
- **dataLimit**: Data limit (e.g., "1GB")
- **status**: Voucher status
- **qrCode**: Base64 encoded QR code

## System Configuration

#### `ispConfiguration`
Multi-tenant ISP configuration and settings.

- **id**: Primary key
- **name**: Internal ISP identifier
- **displayName**: Public display name
- **domain**: Custom domain
- **logo**: Logo URL
- **contactEmail**: Contact email
- **contactPhone**: Contact phone
- **taxEnabled**: Enable tax calculation globally
- **taxRate**: Default tax rate
- **currency**: Default currency
- **timezone**: Default timezone
- **settings**: Additional configuration (JSON)

## Audit & Monitoring

#### `auditLog`
System audit trail for security and compliance.

- **id**: Primary key
- **userId**: User who performed action
- **action**: Action type
- **entity**: Entity type
- **entityId**: Entity ID
- **oldValues**: Previous state (JSON)
- **newValues**: New state (JSON)
- **ipAddress**: Source IP address
- **userAgent**: User agent string

#### `notification`
System notifications for users.

- **id**: Primary key
- **userId**: Recipient user
- **title**: Notification title
- **message**: Notification message
- **type**: Notification type (`info`, `warning`, `error`, `success`)
- **isRead**: Read status
- **metadata**: Additional data (JSON)

#### `backgroundJob`
Background job processing and tracking.

- **id**: Primary key
- **name**: Job name
- **data**: Job data (JSON)
- **status**: Job status
- **result**: Job result (JSON)
- **progress**: Progress percentage
- **nextRunAt**: Next scheduled run
- **cronExpression**: Cron schedule

## Indexes and Performance

The schema includes strategic indexes for optimal query performance:

- **User indexes**: Email, role
- **Customer indexes**: Customer ID, user ID
- **Service indexes**: Service ID, customer ID, status, next invoice date
- **Invoice indexes**: Invoice number, customer ID, status, due date
- **Payment indexes**: Payment number, invoice ID, status, gateway reference
- **Ticket indexes**: Ticket number, customer ID, status, priority
- **Device indexes**: IP address, type, status
- **Audit indexes**: User ID, action, entity, created date

## Multi-Tenancy Support

Most tables include `ispId` field for multi-tenancy:

- Allows multiple ISP instances in single database
- Row-level security by ISP
- Isolated data per ISP
- Shared infrastructure with logical separation

## Foreign Key Relationships

Key relationships maintain data integrity:

- Customer → User (1:1)
- CustomerService → Customer (1:N)
- CustomerService → ServicePackage (N:1)
- Invoice → Customer (1:N)
- Invoice → CustomerService (1:1)
- Payment → Invoice (1:N)
- SupportTicket → Customer (1:N)
- TicketResponse → SupportTicket (1:N)
- HotspotVoucher → ServicePackage (N:1)

## Data Types and Constraints

- **Enums**: Used for consistent status values
- **JSONB**: Flexible storage for configuration and metadata
- **Timestamps**: UTC timestamps for all date/time fields
- **Text UUIDs**: Human-readable primary keys
- **Numeric**: Precise financial calculations
- **Boolean**: Clear true/false states

## Security Considerations

- Passwords stored with bcrypt hashing
- Sensitive data encrypted at rest (database level)
- Audit logging for all data changes
- Row-level security by ISP
- Input validation through Zod schemas
- SQL injection prevention through Drizzle ORM