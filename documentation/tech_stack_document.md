# Tech Stack Document for ISP Manager Next.js Project

This document explains the technology choices behind the modern ISP management platform built on the `isp-manager-nextjs` foundation. It is written in everyday language so that non-technical stakeholders can understand how each piece fits together and why it was chosen.

## 1. Frontend Technologies

The frontend is what users see and interact with. We chose technologies that make the interface fast, responsive, and easy to maintain.

- **Next.js (App Router)**
  - Provides server-side rendering and static site generation for quick page loads.
  - Simplifies routing and code splitting, so only the code needed for each page is sent to the browser.
- **React & TypeScript**
  - React enables a component-based architecture, making it easier to build and reuse UI pieces.
  - TypeScript adds type safety, reducing bugs and improving developer confidence when building complex forms and dashboards.
- **Tailwind CSS + shadcn/ui**
  - Utility-first CSS (Tailwind) lets us rapidly style elements without writing custom CSS files.
  - `shadcn/ui` offers a set of pre-built, accessible React components (buttons, modals, form controls) that look great out of the box.
- **Charting and Maps**
  - **Recharts** for interactive graphs (traffic metrics, billing summaries).
  - **Leaflet** (or similar) for rendering network topology maps in the admin and technician portals.

These tools together ensure a polished, responsive user experience that works seamlessly across desktop and mobile.

## 2. Backend Technologies

The backend powers the application’s logic, data storage, and integrations with other systems.

- **Node.js & Next.js API Routes**
  - Runs JavaScript/TypeScript on the server side, handling HTTP requests from the frontend.
- **TypeScript**
  - Extends type safety to backend code, preventing common errors in business logic (billing, suspension rules).
- **NextAuth.js (Auth.js)**
  - Manages user sign-in, sessions, and role-based access control (Admins, Technicians, Customers).
- **PostgreSQL + Drizzle ORM**
  - Relational database (PostgreSQL) stores customers, invoices, plans, devices, tickets.
  - Drizzle ORM provides a type-safe way to define the database schema and run queries from TypeScript.
- **BullMQ + Redis**
  - Queue system for background jobs (invoice generation, payment reminders, device provisioning).
  - Keeps long-running or scheduled tasks out of the main web thread, improving responsiveness.
- **Monorepo Structure (Turborepo or Nx)**
  - Organizes code into three apps and shared packages:
    - `apps/web` – Next.js frontend & API.
    - `apps/worker` – Background job processor.
    - `apps/bot` – WhatsApp notification service.
    - `packages/db` – Shared Drizzle schemas.
    - `packages/ui` – Shared React components and styles.

This setup keeps code modular, avoids duplication, and makes it easy to share logic between the web app, worker, and bot.

## 3. Infrastructure and Deployment

These choices ensure the platform is reliable, scalable, and simple to deploy.

- **Version Control: Git & GitHub**
  - Central repository for all code, with branching, pull requests, and code reviews.
- **CI/CD: GitHub Actions**
  - Automates testing (unit, integration, end-to-end) and building the monorepo on each push.
  - Deploys the `web` app to Vercel and containerized services (`worker`, `bot`) to AWS ECS or similar.
- **Containerization: Docker**
  - Packages the worker and bot into Docker containers for consistent deployment and scaling.
- **Hosting**
  - **Vercel** for the Next.js front end and API routes—offers edge caching, global CDN, and zero-config SSL.
  - **AWS (ECS/EKS or Fargate)** for background services, with **RDS** for PostgreSQL and **ElastiCache** for Redis.
  - **Cloudflare** or similar for DNS and DDoS protection.
- **Monitoring & Logging**
  - **Sentry** for error tracking across all services.
  - **Pino.js** (or a similar structured logger) with a transport to Datadog or Better Stack for real-time logs and performance metrics.

## 4. Third-Party Integrations

These external services enhance functionality without reinventing the wheel.

- **Payments**
  - **Tripay** and **Duitku** via secure webhooks to handle deposits, callbacks, and payment status updates.
- **Messaging**
  - **WhatsApp Business API** for sending templated notifications (invoice reminders, suspension alerts) through the `bot` service.
- **Network Equipment**
  - **FreeRADIUS** for authentication and profile management.
  - **MikroTik RouterOS API** and **SNMP** for commands and status queries.
  - **GenieACS (TR-069)** for remote provisioning of CPE devices.
- **Analytics (Optional)**
  - Tools like **Google Analytics** or **Plausible** can be added to track user behavior on the portals.

These integrations allow seamless billing workflows, automated notifications, and direct control over network devices.

## 5. Security and Performance Considerations

We’ve built in safeguards and optimizations to protect data and keep the app running smoothly.

- **Authentication & Authorization**
  - HTTPS/TLS enforced by Vercel or a load balancer.
  - NextAuth.js with JWT or session cookies, strict role checks on every API route.
- **Secrets Management**
  - Environment variables stored in Vercel, AWS Secrets Manager, or a dedicated vault (Doppler, HashiCorp Vault).
- **Data Protection**
  - Parameterized queries via Drizzle ORM to prevent SQL injection.
  - Input validation (e.g., using Zod or Yup) on all API endpoints.
- **Rate Limiting & Throttling**
  - Redis-backed rate limiter to protect against brute-force attacks and abusive API calls.
- **Performance Optimizations**
  - Edge caching and incremental static regeneration (ISR) in Next.js.
  - Redis caching for frequently read data (pricing tables, device lists).
  - Code-splitting and dynamic imports for heavy chart and map libraries.
  - Minification and tree-shaking via the Next.js build pipeline.

## 6. Conclusion and Overall Tech Stack Summary

This platform combines a modern, type-safe developer experience with a scalable, reliable infrastructure, all geared toward delivering an intuitive ISP management solution:

- Frontend: Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Leaflet.
- Backend: Node.js, NextAuth.js, Drizzle ORM, PostgreSQL, BullMQ, Redis.
- Infrastructure: GitHub, GitHub Actions, Docker, Vercel, AWS RDS/ElastiCache, Sentry, Pino.
- Integrations: Tripay, Duitku, WhatsApp API, FreeRADIUS, MikroTik API, SNMP, GenieACS.

Key strengths:

- **Type safety** end-to-end (TypeScript + Drizzle ORM).
- **Monorepo** structure for shared logic and consistent standards.
- **Decoupled** web, worker, and bot services for performance and scalability.
- **Robust** security and data protection measures.

Together, these choices ensure a maintainable codebase, a smooth user experience for admins, technicians, and customers, and a platform ready to grow with your ISP business needs.