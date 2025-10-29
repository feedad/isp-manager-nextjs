# ISP Manager Next.js – Project Requirements Document (PRD)

## 1. Project Overview

ISP Manager Next.js is a modern, full-stack web platform designed to help internet service providers (ISPs) run their operations end to end. It combines billing, invoicing, network provisioning, user management, and support ticketing into one unified system. Administrators, technicians, and customers each get a dedicated portal with role-based access, ensuring everyone sees exactly what they need—nothing more, nothing less.

Built on a Next.js boilerplate with TypeScript and Drizzle ORM, this project aims to jump-start development by providing a solid foundation. Key success criteria include a fully functional billing engine (with flexible cycle types), seamless authentication and RBAC, reliable background job processing (for invoices, reminders, suspensions), and integrations with network equipment (e.g., Mikrotik, RADIUS) and payment gateways (Tripay, Duitku). A user-friendly, responsive UI powered by Tailwind CSS and shadcn/ui completes the picture.

## 2. In-Scope vs. Out-of-Scope

### In-Scope (Version 1)
- Core billing engine with three cycle types (fixed date, recurring monthly, custom profiles) and monthly invoice generation
- Multi-role authentication and authorization using NextAuth.js (Admins, Technicians, Customers)
- Three portals:
  - **Admin Portal**: Customer management, billing settings, network device monitoring
  - **Technician Portal**: Task queue, device status dashboard, simple network tools
  - **Customer Portal**: Invoice viewing, payment processing, support ticket submission
- Background job processing with BullMQ/Redis for:
  - Invoice creation
  - WhatsApp payment reminders
  - Automated suspension jobs
- Basic network provisioning abstraction for Mikrotik RouterOS and FreeRADIUS
- Payment webhook endpoints for Tripay and Duitku
- Monorepo architecture using Turborepo (apps: web, worker, bot; packages: db schema, shared UI)
- Responsive UI components and theming (dark mode) via Tailwind CSS + shadcn/ui

### Out-of-Scope (Planned for Future Phases)
- Native mobile apps (iOS/Android)
- Full multi-tenancy support across multiple ISPs
- Advanced SNMP-based network monitoring and alerts
- Third-party accounting software integrations
- Postpaid billing, usage-based billing (beyond flat/recurring cycles)
- Full SLA management and advanced reporting dashboards
- AI-driven analytics or chat support features

## 3. User Flow

When a new user lands on the platform, they choose to sign up or log in via email. After authentication, they are redirected to a role-specific dashboard. The left sidebar offers quick access to modules—Admins see customer lists, billing rules, and device monitors; Technicians see assigned tasks and network tools; Customers see invoices, payment status, and support tickets.

Once on their dashboard, users can navigate main content areas. An Admin clicks “Create Billing Plan,” configures cycle and pricing, then navigates to “Customers” to assign plans. A Technician checks the “Tasks” page to view pending network jobs, clicks into a device to see status and run simple tests. A Customer views their latest invoice, clicks “Pay Now,” completes payment through the integrated gateway, and opens a ticket if they run into issues.

## 4. Core Features

- **Authentication & RBAC**: Secure sign-up, sign-in, password resets; roles: Admin, Technician, Customer
- **Billing Engine**: Flexible billing cycles (fixed, monthly, custom), invoice generation, PDF export
- **Admin Portal**: Customer onboarding, plan configuration, manual invoice triggers, network device overview
- **Technician Portal**: Task assignment queue, device connectivity status, basic troubleshooting tools (ping, speed test)
- **Customer Portal**: Invoice list, payment gateway integration, support ticket creation
- **Background Jobs (BullMQ + Redis)**:
  - generateInvoices (daily)
  - sendPaymentReminders via WhatsApp
  - processSuspensions and resumeJobs
- **Network Provisioning Abstraction**: Generic interface with Mikrotik and FreeRADIUS implementations
- **Payment Webhooks**: Tripay, Duitku endpoints to handle success/failure callbacks
- **WhatsApp Bot Service**: Sends reminders, accepts user commands, enqueues follow-up jobs
- **Monorepo Structure**: Apps (web, worker, bot), Packages (db schema, shared UI components)
- **UI & Theming**: Responsive layouts, charts (Recharts), network maps (Leaflet), dark mode support

## 5. Tech Stack & Tools

- **Frontend & Backend Framework**: Next.js (App Router) with TypeScript
- **Authentication**: NextAuth.js (Auth.js) for sessions and Multi-Role Access Control
- **Database**: PostgreSQL via Drizzle ORM (type-safe schema)
- **Background Jobs**: BullMQ with Redis
- **Styling & UI Library**: Tailwind CSS and shadcn/ui
- **Charts & Maps**: Recharts for graphs, Leaflet for network topology
- **Monorepo Management**: Turborepo (or Nx)
- **External Integrations**:
  - Network: FreeRADIUS, Mikrotik RouterOS API, SNMP, GenieACS
  - Payments: Tripay, Duitku
  - Messaging: WhatsApp Business API
- **Shared Packages**: `packages/db` (schemas & migrations), `packages/ui` (shared React components)
- **IDE & Plugins** (optional): VSCode with ESLint, Prettier, Tailwind CSS IntelliSense, Drizzle VSCode extension

## 6. Non-Functional Requirements

- **Performance**: Page load under 2s, API responses under 200ms for simple queries
- **Scalability**: Horizontally scalable web servers and workers; Redis-backed job queue
- **Security**:
  - OWASP Top 10 compliance
  - HTTPS everywhere, secure HTTP-only cookies
  - Role-based access enforcement on both frontend and API
  - Secrets managed via environment variables or a secrets manager
- **Reliability & Availability**: 99.9% uptime SLA for the web portal, retry logic for background jobs
- **Usability**: WCAG 2.1 AA accessibility, responsive design for desktop and tablet
- **Compliance**: GDPR-ready (data export & deletion), secure data encryption at rest

## 7. Constraints & Assumptions

- **Dependencies**:
  - Access to Redis for BullMQ
  - PostgreSQL instance with sufficient storage and connection capacity
  - Valid API credentials for Tripay, Duitku, WhatsApp Business API
  - Network device APIs (Mikrotik, RADIUS) accessible over the corporate network
- **Assumptions**:
  - All users have modern browsers
  - Timezone and locale settings are uniform per ISP installation
  - Payment gateway webhooks deliver reliable callbacks
  - Basic networking standards (SNMP, TR-069) are supported by devices

## 8. Known Issues & Potential Pitfalls

- **API Rate Limits**: Payment gateways or WhatsApp API may throttle requests. Mitigation: implement exponential backoff and local request queues.
- **Idempotency in Jobs**: Duplicate invoice generation or repeated suspension actions if jobs retry. Mitigation: include unique job keys (e.g., `invoice_2024-06_customer_123`) and guard conditions.
- **Vendor API Variations**: Different Mikrotik firmware versions or RADIUS setups may respond inconsistently. Mitigation: build an abstraction layer per vendor and include version checks.
- **Environment Configuration**: A missing or incorrect env var can break core functionality. Mitigation: include startup validation checks and clear error messages.
- **Data Migration Complexity**: Changes to the billing schema must be versioned carefully. Mitigation: use Drizzle’s migration system, keep migrations atomic, and test in staging.

---

This PRD provides a clear blueprint for the AI or development team to build out the first version of ISP Manager Next.js. Each section defines what to build, what to skip, and how components interact, leaving no room for ambiguity when drafting technical specifications, file structures, or coding guidelines.