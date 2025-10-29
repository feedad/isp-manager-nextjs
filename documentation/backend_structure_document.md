# Backend Structure Document

This document explains the backend setup for the `isp-manager-nextjs` platform. It uses clear language and covers architecture, databases, APIs, hosting, infrastructure, security, and more. You don’t need a deep technical background to understand it.

## 1. Backend Architecture

### Overall Design
- Monorepo structure using Turborepo to keep related services and shared code in one place.
- Three main applications:
  - **web**: Next.js (App Router) handles user-facing portals and API routes.
  - **worker**: Node.js service using BullMQ to process background jobs.
  - **bot**: Node.js service connecting to the WhatsApp API for notifications.
- Shared packages:
  - **db**: Drizzle ORM schemas and database client.
  - **ui**: Reusable React components (shadcn/ui + Tailwind CSS).
  - Shared configurations for TypeScript and ESLint.

### Design Patterns and Frameworks
- **Next.js** for server-rendered pages, API routes, and routing by user role.
- **Drizzle ORM** with PostgreSQL for type-safe data access.
- **BullMQ** with Redis for reliable, decoupled background job processing.
- **NextAuth.js** for authentication and role-based access control.
- **Monorepo** pattern to share code, reduce duplication, and enforce consistency.

### Support for Scalability, Maintainability, Performance
- **Scalability**: Separate web, worker, and bot services can each scale independently.
- **Maintainability**: Shared packages ensure logic is written once and reused everywhere.
- **Performance**:
  - API routes stay lightweight; heavy tasks run in background workers.
  - Tailwind CSS and shadcn/ui deliver optimized, minimal CSS.
  - Redis caching for quick lookups and job queuing.

## 2. Database Management

### Technologies Used
- **Type**: SQL
- **System**: PostgreSQL (managed service such as AWS RDS or Supabase)
- **ORM**: Drizzle ORM for type-safe schemas and queries

### Data Structure and Practices
- Logical tables for users, customers, billing plans, invoices, network devices, support tickets, and RADIUS attributes.
- Foreign key relationships enforce referential integrity (e.g., each invoice links to one customer and one plan).
- Use migrations to evolve schema in a controlled way.
- Daily backups and point-in-time recovery to prevent data loss.

## 3. Database Schema

### Human-Readable Overview
- **users**: login credentials, roles (admin, technician, customer).
- **customers**: personal data, contact info, status (active, suspended, terminated).
- **plans**: billing cycles, speeds, pricing.
- **invoices**: amount, due date, status (pending, paid, overdue).
- **devices**: network hardware (NAS, OLT), vendor info.
- **radius_attributes**: extra parameters for FreeRADIUS.
- **tickets**: support requests and their replies.

### SQL Schema (PostgreSQL)
```sql
-- Users
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','technician','customer')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customers
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  full_name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  status TEXT NOT NULL CHECK (status IN ('active','suspended','terminated')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Plans
CREATE TABLE plans (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  billing_type TEXT NOT NULL CHECK (billing_type IN ('SIKLUS_PROFILE','TETAP','BULAN')),
  price NUMERIC(10,2) NOT NULL,
  speed_mbps INTEGER NOT NULL
);

-- Invoices
CREATE TABLE invoices (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id),
  plan_id INTEGER REFERENCES plans(id),
  amount NUMERIC(10,2) NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','paid','overdue')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Devices
CREATE TABLE devices (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id),
  vendor TEXT NOT NULL,
  model TEXT,
  ip_address INET,
  last_seen TIMESTAMPTZ
);

-- RADIUS Attributes
CREATE TABLE radius_attributes (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id),
  attribute TEXT NOT NULL,
  value TEXT NOT NULL
);

-- Support Tickets
CREATE TABLE tickets (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id),
  subject TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open','closed','pending')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ticket_replies (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER REFERENCES tickets(id),
  author_id INTEGER REFERENCES users(id),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 4. API Design and Endpoints

### Approach
- **RESTful** API using Next.js API routes under `/api`. Internal data operations can use tRPC if desired.
- JSON payloads, HTTP status codes, and standard verbs (GET, POST, PUT, DELETE).

### Key Endpoints
- **Authentication** (`/api/auth/[...nextauth]`): login, logout, session.
- **Customers** (`/api/customers`): list, view, update, create.
- **Billing Plans** (`/api/plans`): list, view, create, update.
- **Invoices** (`/api/invoices`): list by customer, generate, pay, mark overdue.
- **Network Devices** (`/api/devices`): list, status check, provision, suspend.
- **Support Tickets** (`/api/tickets`): open ticket, reply, close.
- **Webhooks**:
  - `/api/billing/webhooks/tripay` to receive payment notifications.
  - `/api/billing/webhooks/duitku` similarly.

These endpoints power the web portals, the worker dispatches jobs via Redis, and the bot interacts through dedicated routes or queues.

## 5. Hosting Solutions

### Environment
- **Web (Next.js)**: Hosted on Vercel for automatic deployments, global CDN, and scaling.
- **Worker & Bot**: Containerized services running on AWS Fargate or DigitalOcean App Platform.
- **Database**: Managed PostgreSQL on AWS RDS or Supabase.
- **Redis**: Managed Redis (AWS ElastiCache or DigitalOcean Managed Redis).

### Benefits
- **Reliability**: Managed services with automated backups and failover.
- **Scalability**: Horizontal scaling of containers and CDN edge locations.
- **Cost-effectiveness**: Pay-as-you-go serverless and managed databases minimize overhead.

## 6. Infrastructure Components

- **Load Balancer**: Vercel’s edge network for web; AWS ALB for worker/bot traffic.
- **Caching**: Redis for session storage, job queues, and optional data caching.
- **CDN**: Vercel’s built-in CDN for static assets and images.
- **Queue System**: Redis-backed BullMQ for long-running tasks.
- **Secret Management**: Environment variables managed by Vercel or AWS Secrets Manager.

These components ensure fast response times, smooth user experience, and high availability.

## 7. Security Measures

- **Authentication & Authorization**: NextAuth.js with role-based access control.
- **Transport Security**: HTTPS/TLS for all client-server and server-external-service communication.
- **Data Encryption**:
  - At rest: Managed database encryption.
  - In transit: TLS for database and external APIs.
- **Input Validation & Sanitization**: Prevent SQL injection and XSS.
- **Rate Limiting**: Protect API endpoints from abuse.
- **Secret Handling**: No secrets in code; use secure environment variables.
- **Compliance**: GDPR/PDPA considerations for customer data handling.

## 8. Monitoring and Maintenance

### Monitoring Tools
- **Error Tracking**: Sentry for real-time error reporting.
- **Logging**: Pino or Winston logs shipped to Datadog or Better Stack.
- **Metrics**: Prometheus + Grafana or CloudWatch for CPU, memory, queue lengths.
- **Database Monitoring**: pgMonitor or built-in RDS metrics.

### Maintenance Strategies
- Automated migrations on deploy.
- Regular dependency updates and security patching.
- Health checks and restart policies for each service.
- On-call rotation and runbooks for incident response.

## 9. Conclusion and Overall Backend Summary

This backend is built for reliability, scalability, and maintainability. It separates concerns across web, worker, and bot services, shares logic in a monorepo, and leverages managed cloud services to reduce operational overhead. The type-safe ORM and clear API design ensure data integrity. Robust security, monitoring, and deployment processes support the ISP platform’s complex billing, network management, and multi-role user experiences. Together, these components form a solid foundation to meet current needs and adapt to future growth.