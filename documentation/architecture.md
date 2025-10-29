# ISP Management System Architecture

## System Overview

The ISP Management System is a modern, scalable web application built with Next.js 15, PostgreSQL, and various integration services. It provides comprehensive ISP management capabilities including billing, customer management, network monitoring, and automated service provisioning.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                Frontend Layer                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐   │
│  │ Admin Portal│  │Tech Portal  │  │Customer     │  │WhatsApp Bot         │   │
│  │             │  │             │  │Portal       │  │                     │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              Application Layer                                   │
│  ┌──────────────────────────────────────────────────────────────────────────┐  │
│  │                       Next.js 15 App Router                             │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────────┐  │  │
│  │  │ API Routes  │  │ Middleware  │  │ Auth (Next  │  │ Server Actions│  │  │
│  │  │             │  │             │  │ Auth/Better)│  │               │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └───────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                               Business Layer                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐   │
│  │ Billing     │  │ Network     │  │ Payment     │  │ Background Jobs     │   │
│  │ Engine      │  │ Management  │  │ Gateway     │  │ (BullMQ + Redis)    │   │
│  │             │  │             │  │ Integration │  │                     │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                Data Layer                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐   │
│  │ PostgreSQL  │  │ Redis       │  │ File Storage│  │ External Services   │   │
│  │ Database    │  │ (Cache/Jobs)│  │ (Invoices,  │  │                     │   │
│  │             │  │             │  │ QR Codes)   │  │ ┌───────────────┐   │   │
│  │             │  │             │  │             │  │ │ FreeRADIUS    │   │   │
│  │             │  │             │  │             │  │ │ GenieACS      │   │   │
│  │             │  │             │  │             │  │ │ Tripay/Duitku │   │   │
│  │             │  │             │  │             │  │ │ SMTP/WhatsApp│   │   │
│  │             │  │             │  │             │  │ └───────────────┘   │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend
- **Next.js 15**: React framework with App Router
- **React 19**: UI library with latest features
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Accessible component library
- **Recharts**: Data visualization
- **React Hook Form**: Form management
- **Zod**: Schema validation

### Backend
- **Next.js API Routes**: Server-side API endpoints
- **Drizzle ORM**: Type-safe database operations
- **PostgreSQL**: Primary database
- **Better Auth / NextAuth.js**: Authentication
- **BullMQ**: Background job processing
- **Redis**: Caching and job queue
- **bcryptjs**: Password hashing

### Infrastructure
- **Docker**: Containerization
- **Vercel**: Cloud deployment (primary)
- **Self-hosted**: Alternative deployment option
- **GitHub Actions**: CI/CD pipeline

## Core Modules

### 1. Authentication & Authorization
```
User Login → NextAuth.js → Role Verification → Route Protection
    ↓
JWT Session → Middleware → Role-based Access → Dashboard
```

**Features:**
- Multi-role authentication (Admin, Technician, Customer)
- Role-based access control (RBAC)
- Session management
- Password reset
- Email verification
- Audit logging

### 2. Billing Engine
```
Billing Cycle → Invoice Generation → Payment Processing → Service Status
     ↓                ↓                      ↓                    ↓
Date Calculation  PDF Generation  Gateway Integration   Auto-isolation
```

**Features:**
- Three billing cycles (Profile, Fixed, Monthly)
- Automated invoice generation
- Tax calculation
- PDF invoice export
- Overdue detection
- Service isolation logic

### 3. Payment Gateway Integration
```
Customer Payment → Gateway API → Webhook Processing → Status Update
        ↓               ↓              ↓                ↓
Payment Method   Transaction ID  Payment Confirmation  Service Reactivation
```

**Supported Gateways:**
- Tripay (Indonesia)
- Duitku (Indonesia)
- Manual bank transfer
- Cash payment

### 4. Network Management
```
Device Discovery → SNMP Monitoring → Status Collection → Alerts
       ↓                ↓                   ↓             ↓
Device Registration  Performance Metrics  Health Status  Notifications
```

**Features:**
- Multi-vendor device support
- SNMP monitoring
- Device status tracking
- Configuration management
- Network topology visualization

### 5. Customer Service Management
```
Ticket Creation → Assignment → Resolution → Customer Communication
      ↓             ↓            ↓              ↓
Issue Categorization  Work Tracking  Knowledge Base  Notifications
```

**Features:**
- Ticket management system
- Priority-based routing
- Technician assignment
- Response tracking
- Customer communication

### 6. Background Job Processing
```
Scheduled Tasks → BullMQ Queue → Worker Processing → Result Storage
       ↓               ↓              ↓               ↓
Invoice Generation  Payment Reminders  Service Isolation  Reports
```

**Job Types:**
- Daily invoice generation
- Overdue detection
- Payment reminders
- Service isolation
- Report generation
- Data synchronization

## Database Schema Architecture

### Multi-Tenancy Design
```
ISP Configuration (Row Level Security)
        ↓
┌─────────────┬─────────────┬─────────────┬─────────────┐
│   Users     │ Customers   │ Services    │ Billing     │
│ (isp_id)    │ (isp_id)    │ (isp_id)    │ (isp_id)    │
└─────────────┴─────────────┴─────────────┴─────────────┘
```

### Key Relationships
```
Users ←→ Customers ←→ Customer Services ←→ Invoices ←→ Payments
   ↓         ↓              ↓                   ↓          ↓
Sessions   Profiles      Packages          Billing    Gateways
```

## Security Architecture

### Authentication Flow
```
1. User Login → Credentials Validation
2. Session Creation → JWT Token Generation
3. Role Assignment → Permission Verification
4. Route Access → Middleware Check
5. API Calls → Authorization Header Validation
```

### Data Security
- **Encryption**: Database encryption at rest
- **Hashing**: bcryptjs for password storage
- **Validation**: Zod schema validation
- **Sanitization**: Input sanitization
- **CORS**: Cross-origin request handling
- **Rate Limiting**: API abuse prevention

### Audit Trail
```
User Action → Business Logic → Data Change → Audit Log Entry
     ↓               ↓              ↓              ↓
  IP Address    Business Rule    Old/New Values   Timestamp
```

## Integration Architecture

### External Services
```
┌─────────────────────────────────────────────────────────────────┐
│                    Integration Layer                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │ Payment     │  │ Network     │  │ Communication│  │Storage  │ │
│  │ Gateways    │  │ Devices     │  │ Services    │  │Services │ │
│  │             │  │             │  │             │  │         │ │
│  │ • Tripay    │  │ • FreeRADIUS│  │ • Email     │  │ • S3    │ │
│  │ • Duitku    │  │ • GenieACS  │  │ • WhatsApp  │  │ • Local │ │
│  │ • Banks     │  │ • SNMP      │  │ • SMS       │  │ • CDN   │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### API Integration Patterns

**Payment Gateway Integration:**
```
1. Payment Request → Gateway API
2. Response Processing → Transaction Record
3. Webhook Handling → Status Update
4. Failure Handling → Retry Logic
```

**Network Device Integration:**
```
1. Device Discovery → SNMP Query
2. Data Collection → Status Update
3. Configuration Changes → API Call
4. Monitoring Continuation → Scheduled Polling
```

## Deployment Architecture

### Production Deployment
```
┌─────────────────────────────────────────────────────────────────┐
│                        Vercel Platform                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │ Frontend    │  │ API Routes  │  │ Edge        │  │Functions│ │
│  │ (Static)    │  │ (Serverless)│  │ Functions   │  │(Background)│ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                      External Services                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │ PostgreSQL  │  │ Redis Cloud │  │ Email       │  │Payment  │ │
│  │ (Neon/Supabase)│             │  │ Service     │  │Gateways │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Self-Hosted Deployment
```
┌─────────────────────────────────────────────────────────────────┐
│                      Docker Compose                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │ Next.js     │  │ PostgreSQL  │  │ Redis       │  │Nginx    │ │
│  │ App         │  │ Database    │  │ Cache/Queue │  │Proxy    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Performance Optimization

### Database Optimization
- **Indexing Strategy**: Strategic indexes for common queries
- **Connection Pooling**: PgBouncer for connection management
- **Query Optimization**: Efficient SQL with Drizzle ORM
- **Caching**: Redis for frequently accessed data

### Application Optimization
- **Code Splitting**: Next.js automatic code splitting
- **Image Optimization**: Next.js Image component
- **Bundle Analysis**: Bundle size monitoring
- **CDN Distribution**: Static asset delivery

### Caching Strategy
```
┌─────────────────────────────────────────────────────────────────┐
│                      Caching Layers                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │ Browser     │  │ CDN         │  │ Application  │  │Database │ │
│  │ Cache       │  │ Cache       │  │ Cache (Redis)│  │Cache    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Monitoring & Observability

### Application Monitoring
```
User Request → API Call → Business Logic → Database Query
      ↓            ↓           ↓              ↓
   Logging    Performance   Error          Query
              Metrics      Tracking      Monitoring
```

### Key Metrics
- Response time
- Error rate
- User engagement
- System health
- Database performance
- Background job status

### Alerting
- System downtime
- Performance degradation
- Security events
- Business anomalies
- Resource exhaustion

## Scalability Considerations

### Horizontal Scaling
- Stateless application design
- Load balancer ready
- Database read replicas
- Microservices preparation

### Vertical Scaling
- Resource optimization
- Memory management
- CPU utilization
- Storage scaling

### Future Enhancements
- Microservices architecture
- GraphQL API
- Real-time updates (WebSockets)
- Mobile applications
- Advanced analytics
- Machine learning integration

## Development Workflow

### Local Development
```
Git Clone → npm install → Database Setup → Environment Config → Dev Server
     ↓           ↓            ↓               ↓              ↓
   Code     Dependencies   Migrations       .env file    localhost:3000
```

### CI/CD Pipeline
```
Git Push → Build Test → Security Scan → Deploy Staging → Integration Tests
     ↓           ↓           ↓              ↓              ↓
  GitHub      Automated   Vulnerability   Staging       End-to-End
  Actions     Tests       Scanning        Deployment   Testing
```

This architecture provides a solid foundation for a scalable, secure, and maintainable ISP management system that can grow with business needs while maintaining high performance and reliability.