# ISP Management System

A comprehensive ISP management system built with Next.js 15, featuring billing automation, customer management, network monitoring, and multi-role access control.

## 🚀 Key Features

- **📱 Multi-Role Portal System**: Admin, Technician, and Customer portals
- **💰 Advanced Billing Engine**: 3 billing cycles (Profile, Fixed, Monthly) with automated invoicing
- **💳 Payment Gateway Integration**: Tripay and Duitku payment gateway support
- **🔧 Service Management**: Automated service isolation and reconnection
- **🎫 Hotspot System**: QR code voucher generation and management
- **📊 Network Monitoring**: Device monitoring via SNMP
- **🎫 Support System**: Ticket management with priority handling
- **⚡ Background Jobs**: BullMQ + Redis for automated tasks
- **🔒 Multi-Tenancy Ready**: Multi-ISP support with data isolation
- **📱 Modern UI**: Responsive design with dark mode support

## 🛠 Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router with Turbopack)
- **Language:** TypeScript
- **Database:** [PostgreSQL](https://www.postgresql.org/) with [Drizzle ORM](https://orm.drizzle.team/)
- **Authentication:** [Better Auth](https://better-auth.com/) with RBAC
- **Background Jobs:** [BullMQ](https://bullmq.io/) + [Redis](https://redis.io/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/)
- **Payment Gateways:** [Tripay](https://tripay.co.id/), [Duitku](https://duitku.net/)
- **Charts:** [Recharts](https://recharts.org/)
- **Icons:** [Lucide React](https://lucide.dev/)

## 📋 Prerequisites

- **Node.js 18+** (recommended 20+)
- **PostgreSQL 14+**
- **Redis 6+**
- **npm or yarn** package manager
- **Git** version control

## 🚀 Quick Start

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

### 5. Login with Default Credentials

After seeding, you can use these credentials:

- **Admin**: `admin@demo-isp.com` / `admin123`
- **Technician**: `tech@demo-isp.com` / `tech123`
- **Customer**: `ahmad.wijaya@email.com` / `customer123`

## 💡 Core Features

### 📊 Billing System
- **3 Billing Cycles**:
  - **Profile Cycle**: Based on service activation date + period
  - **Fixed Cycle**: Same day each month
  - **Monthly Cycle**: 20th of each following month
- **Automated Invoice Generation**: Daily background job processing
- **Payment Gateway Integration**: Tripay and Duitku with webhooks
- **Service Isolation**: Automatic suspension for overdue payments
- **Tax Configuration**: Flexible tax settings per billing profile
- **Prorated Billing**: For service changes and mid-cycle adjustments

### 👥 Multi-Role Portal System
- **Admin Portal**:
  - Customer and service management
  - Billing configuration and reporting
  - System monitoring and settings
  - Package management
- **Technician Portal**:
  - Ticket assignment and management
  - Network device monitoring
  - Hotspot voucher generation
  - Customer support tools
- **Customer Portal**:
  - Self-service billing and payments
  - Service status monitoring
  - Support ticket creation
  - Account management

### 🔧 Service Management
- **Automated Provisioning**: Service activation and deactivation
- **Service Isolation**: Move customers to isolation package when overdue
- **Reconnection Logic**: Flexible reconnection from isolation date or payment date
- **Mikrotik Integration**: PPPoE user management via API
- **Multi-NAS Support**: Support for multiple network devices

### 📱 Hotspot System
- **QR Code Vouchers**: Generate scannable vouchers
- **Multiple Packages**: Different hotspot packages and pricing
- **Automatic Expiration**: Time-based voucher expiration
- **Usage Tracking**: Monitor voucher usage and availability

### 🎫 Support System
- **Ticket Management**: Create, assign, and track support tickets
- **Priority Levels**: Urgent, High, Medium, Low priority handling
- **Status Tracking**: Open, In Progress, Resolved, Closed
- **Customer Communication**: Built-in messaging system
- **Performance Metrics**: Resolution time tracking

### ⚡ Background Jobs
- **BullMQ + Redis**: Reliable job processing system
- **Automated Tasks**: Invoice generation, overdue detection, reminders
- **Webhook Processing**: Real-time payment status updates
- **Health Monitoring**: System and device health checks
- **Job Scheduling**: Cron-based recurring jobs

### 🔒 Security & Multi-Tenancy
- **Role-Based Access Control (RBAC)**: Granular permission system
- **Audit Logging**: Track all system changes and user actions
- **Multi-ISP Support**: Data isolation for multiple ISP instances
- **Secure Authentication**: Better Auth with session management
- **Input Validation**: Zod schema validation for all inputs

### 📈 Network Monitoring
- **SNMP Monitoring**: Device health and performance tracking
- **Device Management**: OLT, routers, switches, access points
- **Status Alerts**: Real-time notifications for device issues
- **Network Topology**: Visual representation of network infrastructure

## Project Structure

```
codeguide-starter-fullstack/
├── app/                        # Next.js app router pages
│   ├── globals.css            # Global styles with dark mode
│   ├── layout.tsx             # Root layout with providers
│   └── page.tsx               # Main page
├── components/                # React components
│   └── ui/                    # shadcn/ui components (40+)
├── db/                        # Database configuration
│   ├── index.ts              # Database connection
│   └── schema/               # Database schemas
├── docker/                    # Docker configuration
│   └── postgres/             # PostgreSQL initialization
├── hooks/                     # Custom React hooks
├── lib/                       # Utility functions
│   ├── auth.ts               # Better Auth configuration
│   └── utils.ts              # General utilities
├── auth-schema.ts            # Authentication schema
├── docker-compose.yml        # Docker services configuration
├── Dockerfile                # Application container definition
├── drizzle.config.ts         # Drizzle configuration
└── components.json           # shadcn/ui configuration
```

## Database Integration

This starter includes modern database integration:

- **Drizzle ORM** for type-safe database operations
- **PostgreSQL** as the database provider
- **Better Auth** integration with Drizzle adapter
- **Database migrations** with Drizzle Kit

## Development Commands

### Application
- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production with Turbopack
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Database
- `npm run db:up` - Start PostgreSQL in Docker
- `npm run db:down` - Stop PostgreSQL container
- `npm run db:dev` - Start development PostgreSQL (port 5433)
- `npm run db:dev-down` - Stop development PostgreSQL
- `npm run db:push` - Push schema changes to database
- `npm run db:generate` - Generate Drizzle migration files
- `npm run db:studio` - Open Drizzle Studio (database GUI)
- `npm run db:reset` - Reset database (drop all tables and recreate)

### Styling with shadcn/ui
- Pre-configured with 40+ shadcn/ui components in New York style
- Components are fully customizable and use CSS variables for theming
- Automatic dark mode support with next-themes integration
- Add new components: `npx shadcn@latest add [component-name]`

### Docker
- `npm run docker:build` - Build application Docker image
- `npm run docker:up` - Start full application stack (app + database)
- `npm run docker:down` - Stop all containers
- `npm run docker:logs` - View container logs
- `npm run docker:clean` - Stop containers and clean up volumes

## Docker Development

### Quick Start with Docker
```bash
# Start the entire stack (recommended for new users)
npm run docker:up

# View logs
npm run docker:logs

# Stop everything
npm run docker:down
```

### Development Workflow
```bash
# Option 1: Database only (develop app locally)
npm run db:up          # Start PostgreSQL
npm run dev            # Start Next.js development server

# Option 2: Full Docker stack
npm run docker:up      # Start both app and database
```

### Docker Services

The `docker-compose.yml` includes:

- **postgres**: Main PostgreSQL database (port 5432)
- **postgres-dev**: Development database (port 5433) - use `--profile dev`
- **app**: Next.js application container (port 3000)

### Docker Profiles

```bash
# Start development database on port 5433
docker-compose --profile dev up postgres-dev -d

# Or use the npm script
npm run db:dev
```

## Deployment

### Production Deployment

#### Option 1: Docker Compose (VPS/Server)

1. **Clone and setup on your server:**
   ```bash
   git clone <your-repo>
   cd codeguide-starter-fullstack
   cp .env.example .env
   ```

2. **Configure environment variables:**
   ```bash
   # Edit .env with production values
   DATABASE_URL=postgresql://postgres:your_secure_password@postgres:5432/postgres
   POSTGRES_DB=postgres
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=your_secure_password
   BETTER_AUTH_SECRET=your-very-secure-secret-key
   BETTER_AUTH_URL=https://yourdomain.com
   NEXT_PUBLIC_BETTER_AUTH_URL=https://yourdomain.com
   ```

3. **Deploy:**
   ```bash
   npm run docker:up
   ```

#### Option 2: Container Registry (AWS/GCP/Azure)

1. **Build and push image:**
   ```bash
   # Build the image
   docker build -t your-registry/codeguide-starter-fullstack:latest .
   
   # Push to registry
   docker push your-registry/codeguide-starter-fullstack:latest
   ```

2. **Deploy using your cloud provider's container service**

#### Option 3: Vercel + External Database

1. **Deploy to Vercel:**
   ```bash
   npm i -g vercel
   vercel
   ```

2. **Add environment variables in Vercel dashboard:**
   - `DATABASE_URL`: Your managed PostgreSQL connection string
   - `BETTER_AUTH_SECRET`: Generate a secure secret
   - `BETTER_AUTH_URL`: Your Vercel deployment URL

3. **Setup database:**
   ```bash
   # Push schema to your managed database
   npm run db:push
   ```

### Environment Variables for Production

```env
# Required for production
DATABASE_URL=postgresql://user:password@host:port/database
BETTER_AUTH_SECRET=generate-a-very-secure-32-character-key
BETTER_AUTH_URL=https://yourdomain.com

# Optional optimizations
NODE_ENV=production
```

### Production Considerations

- **Database**: Use managed PostgreSQL (AWS RDS, Google Cloud SQL, etc.)
- **Security**: Generate strong secrets, use HTTPS
- **Performance**: Enable Next.js output: 'standalone' for smaller containers
- **Monitoring**: Add logging and health checks
- **Backup**: Regular database backups
- **SSL**: Terminate SSL at load balancer or reverse proxy

### Health Checks

The application includes basic health checks. You can extend them:

```dockerfile
# In Dockerfile, add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1
```

## AI Coding Agent Integration

This starter is optimized for AI coding agents:

- **Clear file structure** and naming conventions
- **TypeScript integration** with proper type definitions
- **Modern authentication** patterns
- **Database schema** examples

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
# codeguide-starter-fullstack
