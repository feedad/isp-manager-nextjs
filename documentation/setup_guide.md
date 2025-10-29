# ISP Management System - Setup Guide

## Overview

The ISP Management System is a comprehensive Next.js-based application for managing Internet Service Provider operations including billing, customer management, network monitoring, and automated service provisioning.

## Prerequisites

- Node.js 18+ (recommended 20+)
- PostgreSQL 14+
- Redis 6+
- npm or yarn package manager
- Git

## Quick Start

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd isp-manager-nextjs
npm install
```

### 2. Environment Configuration

Copy the environment example file:

```bash
cp .env.example .env
```

Edit `.env` and configure the following:

```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/isp_management

# Authentication
BETTER_AUTH_SECRET=your_super_secret_key_here_minimum_32_characters
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000

# Payment Gateway Configuration (Optional)
TRIPAY_API_KEY=your_tripay_api_key
TRIPAY_PRIVATE_KEY=your_tripay_private_key
TRIPAY_MERCHANT_CODE=your_merchant_code

DUITKU_API_KEY=your_duitku_api_key
DUITKU_MERCHANT_CODE=your_merchant_code
DUITKU_SIGNATURE_KEY=your_duitku_signature_key

# Redis Configuration (for background jobs)
REDIS_URL=redis://localhost:6379

# Application Configuration
APP_NAME=ISP Management System
APP_URL=http://localhost:3000
DEFAULT_CURRENCY=IDR
DEFAULT_TIMEZONE=Asia/Jakarta
```

### 3. Database Setup

Option A: Using Docker (Recommended for development)

```bash
# Start PostgreSQL database
docker compose up postgres -d

# Run database migrations
npm run db:migrate

# Seed the database with sample data
npm run db:seed
```

Option B: Manual PostgreSQL Setup

1. Create PostgreSQL database:
   ```sql
   CREATE DATABASE isp_management;
   ```

2. Run migrations:
   ```bash
   npm run db:migrate
   ```

3. Seed the database:
   ```bash
   npm run db:seed
   ```

### 4. Start the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

## Default Login Credentials

After seeding, you can use these credentials:

- **Admin**: `admin@demo-isp.com` / `admin123`
- **Technician**: `tech@demo-isp.com` / `tech123`
- **Customer**: `ahmad.wijaya@email.com` / `customer123`

## Database Schema

The system uses the following main entities:

- **Users & Authentication**: Multi-role system (admin, technician, customer)
- **Customers**: Customer profiles and contact information
- **Services**: Active customer service subscriptions
- **Billing**: Invoices, payments, and billing cycles
- **Support**: Ticket management system
- **Network**: Device monitoring and management
- **Background Jobs**: Automated task processing

## Key Features

### Billing System
- **Three Billing Cycles**:
  - Profile Cycle: Based on service activation date + period
  - Fixed Cycle: Same day each month
  - Monthly Cycle: 20th of each following month
- **Automated Invoice Generation**: Daily job processing
- **Payment Gateway Integration**: Tripay and Duitku support
- **Service Isolation**: Automatic suspension for overdue payments
- **Tax Configuration**: Flexible tax settings per billing profile

### Multi-Role Access Control
- **Admin Portal**: Complete system management
- **Technician Portal**: Ticket management and network tools
- **Customer Portal**: Self-service billing and support

### Network Management
- **Device Monitoring**: SNMP-based device status tracking
- **Service Management**: PPPoE integration with Mikrotik
- **Hotspot System**: QR code voucher generation

### Background Jobs
- **BullMQ + Redis**: Reliable job processing
- **Automated Tasks**: Invoice generation, overdue detection, reminders
- **Webhook Processing**: Real-time payment updates
- **Health Monitoring**: System and device health checks

## API Endpoints

### Authentication
- `POST /api/auth/*` - Better Auth endpoints

### Billing
- `GET /api/billing/invoices/[id]` - Get invoice details
- `POST /api/billing/generate-invoices` - Generate due invoices
- `POST /api/billing/overdue` - Process overdue services
- `GET /api/billing/invoices/[id]/pdf` - Download invoice PDF

### Payments
- `POST /api/payments/create` - Create payment
- `GET /api/payments/*` - Payment management
- `POST /api/payments/webhook/tripay` - Tripay webhook
- `POST /api/payments/webhook/duitku` - Duitku webhook

### Customer Portal
- `GET /api/customer/*` - Customer-specific endpoints
- Protected routes require customer role

### Admin Portal
- `GET /api/admin/*` - Admin management endpoints
- Protected routes require admin role

### Technician Portal
- `GET /api/technician/*` - Technician-specific endpoints
- Protected routes require technician role

## Development Workflow

### Database Changes

1. Modify schema in `db/schema/isp.ts`
2. Generate migration: `npm run db:generate`
3. Apply migration: `npm run db:migrate`

### Adding New Background Jobs

1. Define job processor in `lib/queue/worker.ts`
2. Add to appropriate queue (`billingQueue`, `notificationQueue`, `monitoringQueue`)
3. Schedule recurring jobs if needed in `scheduleRecurringJobs()`

### Adding New API Routes

1. Create route file in `app/api/`
2. Implement authentication and authorization checks
3. Use Zod for input validation
4. Add proper error handling

## Production Deployment

### Environment Setup

1. Set production environment variables
2. Configure production database connection
3. Set up Redis for background jobs
4. Configure payment gateway credentials

### Database Migration

```bash
npm run db:push  # Push schema changes to production
```

### Build and Deploy

```bash
npm run build
npm start
```

### Background Jobs

Start background job workers separately:

```bash
node lib/queue/start-workers.js
```

### Docker Deployment

Build and run with Docker Compose:

```bash
docker build -t isp-management .
docker compose up -d
```

## Monitoring and Maintenance

### Background Job Monitoring

Access job statistics via admin dashboard or API:

```bash
curl http://localhost:3000/api/admin/jobs/stats
```

### Database Health

Monitor database performance and connection pooling.

### Redis Health

Monitor Redis memory usage and connection limits.

### Application Logs

Check application logs for errors and performance issues.

## Security Considerations

- **Authentication**: Better Auth with secure session management
- **Authorization**: Role-based access control (RBAC)
- **Input Validation**: Zod schema validation for all inputs
- **SQL Injection**: Protected by Drizzle ORM
- **XSS Protection**: Built-in Next.js protections
- **CSRF Protection**: Built-in Next.js protections
- **Rate Limiting**: Implement API rate limiting for production

## Troubleshooting

### Common Issues

1. **Database Connection**: Ensure PostgreSQL is running and credentials are correct
2. **Redis Connection**: Verify Redis is accessible from application
3. **Payment Gateways**: Check API keys and webhook URLs
4. **Background Jobs**: Ensure worker processes are running
5. **Email Configuration**: Verify SMTP settings for notifications

### Debug Mode

Enable debug logging by setting `NODE_ENV=development`.

### Health Checks

- `GET /api/health` - Basic application health
- `GET /api/health/db` - Database connectivity
- `GET /api/health/redis` - Redis connectivity

## Contributing

1. Follow the existing code style
2. Write tests for new features
3. Update documentation
4. Use semantic versioning for releases
5. Follow Git best practices

## Support

For issues and questions:
1. Check this documentation
2. Review existing GitHub issues
3. Create new issue with detailed description
4. Include error logs and environment details

## License

This project is licensed under the MIT License.