# Security Guidelines for isp-manager-nextjs: A Modern ISP Management Platform

This document outlines security best practices tailored to the **isp-manager-nextjs** monorepo, ensuring a robust, resilient, and secure ISP management application by design.

---

## 1. Security by Design & Architecture

- **Threat Modeling**: Conduct threat modeling sessions early to identify high-impact risks (e.g., data leaks, unauthorized network commands).
- **Monorepo Isolation**: Use strict folder-level permissions or code owners to isolate `apps/web`, `apps/worker`, `apps/bot`, and shared `packages/db`, `packages/ui`.
- **Least Privilege**:
  - Grant minimal database roles to each service (e.g., web only reads/writes its own tables; worker’s role scoped to job-related tables).
  - Limit cloud IAM permissions for CI/CD pipelines and secrets managers.
- **Defense in Depth**: Layer controls at network (VPC, security groups), application (authentication, authorization), and host levels (firewalls, OS hardening).
- **Fail Securely**: Ensure that in the event of a worker or API error, network devices remain in a known safe state (e.g., do not auto-activate services without explicit confirmation).

---

## 2. Authentication & Access Control

### 2.1 NextAuth.js Configuration
- Use **Secure Cookies** (`HttpOnly`, `Secure`, `SameSite=Strict`) for session tokens.
- Store session identifiers in a server-side store (e.g., Redis) instead of JWT cookies if session revocation is required.
- Enforce **idle** and **absolute** session timeouts.
- Protect against **session fixation** by issuing a new session token upon login.

### 2.2 Role-Based Access Control (RBAC)
- Define explicit roles: `admin`, `technician`, `customer`.
- Implement server-side middleware to verify roles in every protected route (`/app/(admin)`, `/app/(technician)`, `/app/(customer)`).
- Enforce organization scoping: include `organizationId` in JWT/session and filter all queries accordingly.

### 2.3 Multi-Factor Authentication (MFA)
- Offer TOTP (e.g., Google Authenticator) or SMS-based second factors for **admin** and **technician** accounts.
- Require MFA enforcement for privileged actions (e.g., changing billing rules or network profiles).

---

## 3. Input Validation & Output Encoding

- **Server-Side Validation**: Use Zod or Yup schemas for all Next.js API `/api/*` endpoints and background job inputs.
- **ORM Parameterization**: Always use Drizzle ORM’s parameterized queries to prevent SQL injection.
- **Sanitize External Data**:
  - Validate and sanitize webhook payloads from Tripay and Duitku (e.g., using a signature or HMAC).
  - Whitelist permissible event types.
- **Template & XSS Protection**:
  - Escape user-generated content in React components.
  - Apply a strict Content Security Policy (CSP) header in `next.config.js`.
- **Prevent Open Redirects**: Validate all redirect targets against an allow-list (e.g., only internal paths).

---

## 4. Data Protection & Privacy

- **Encryption in Transit**: Enforce HTTPS (TLS 1.2+) across all domains and services. Redirect HTTP → HTTPS.
- **Encryption at Rest**:
  - Enable PostgreSQL data encryption or underlying disk encryption.
  - Secure Redis and other datastores with TLS and require authentication.
- **Secrets Management**:
  - Store API keys, database URLs, RADIUS secrets, and WhatsApp tokens in a vault (e.g., AWS Secrets Manager).
  - Do not commit secrets to Git; use environment variables injected at runtime.
- **Password Storage**: Hash all user passwords with Argon2 or bcrypt (cost factor tuned for your infrastructure).
- **PII Minimization**: Only collect necessary customer data. Mask or redact PII in logs and error messages.
- **GDPR/CCPA Compliance**: Implement data subject request workflows (data export, deletion).

---

## 5. API & Service Security

- **Rate Limiting & Throttling**: Protect `/api/auth/*`, payment webhooks, and public endpoints with IP-based and user-based rate limits.
- **CORS Policy**: Restrict to trusted origins (e.g., your web portal domain). Disallow `*` in production.
- **Webhook Security**:
  - Validate incoming webhook signatures.
  - Respond with strict status codes; avoid leaking internal details on errors.
- **API Versioning**: Version your internal and external APIs (e.g., `/api/v1/billing/*`) to allow secure, controlled upgrades.
- **Least Privilege Service Accounts**: Each micro-service (web, worker, bot) uses its own service credentials with minimal scopes.

---

## 6. Web Application Security Hygiene

- **Anti-CSRF Tokens**: Use NextAuth.js CSRF protection or implement synchronizer tokens for state-changing operations.
- **Security Headers** (configured via `next.config.js` or a middleware):
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer-when-downgrade`
  - `Content-Security-Policy: default-src 'self'; script-src 'self';` plus any necessary hashes for inline scripts.
- **Cookie Attributes**: Set `HttpOnly`, `Secure`, and appropriate `SameSite` for all cookies (including NextAuth.js and refresh tokens).
- **Subresource Integrity (SRI)**: When loading external scripts or styles, include `integrity` and `crossorigin` attributes.
- **Client-Side Storage**: Avoid storing sensitive tokens in `localStorage` or `sessionStorage`. Rely on cookies or in-memory stores.

---

## 7. Infrastructure & Configuration Management

- **OS & Container Hardening**: Disable unused services, apply CIS benchmarks, and remove default accounts.
- **Network Segmentation**: Place web servers, workers, and databases in separate subnets with strict security group rules.
- **TLS Configuration**: Use strong cipher suites. Disable TLS <1.2.
- **Configuration as Code**: Store IaC (Terraform, CloudFormation) in Git with peer reviews.
- **Environment Separation**: Maintain separate, identical configurations for development, staging, and production. Use feature flags instead of environment-specific code.
- **Disable Debug in Prod**: Ensure Next.js `NODE_ENV=production` and no source maps or verbose errors are exposed.

---

## 8. Dependency & Supply-Chain Security

- **Use Lockfiles**: Commit `package-lock.json` or `pnpm-lock.yaml` to ensure deterministic builds.
- **Vulnerability Scanning**: Integrate Snyk, Dependabot, or GitHub CodeQL into your CI pipeline.
- **Minimal Footprint**: Only install required packages. Regularly audit transitive dependencies.
- **Pin Third-Party Integrations**: When interfacing with network device APIs or payment SDKs, pin to known secure versions.

---

## 9. DevOps & CI/CD Security

- **CI Credentials**: Don’t store secrets in pipeline YAML; use encrypted variables or vault integrations.
- **Pipeline Permissions**: Restrict who can trigger production deployments. Enforce approval gates.
- **Automated Tests**: Include security tests (SAST, DAST) in your CI/CD to catch issues before merge.
- **Artifact Signing**: Sign Docker images and Node packages to ensure integrity.
- **Monitoring & Alerting**:
  - Integrate Sentry for application errors.
  - Centralize logs (Pino → Datadog/ELK) and set alerts for anomalous activity.

---

## 10. Operational Best Practices

- **Incident Response Plan**: Define steps for breach detection, containment, notification, and recovery.
- **Backups & DR**: Automate encrypted backups of PostgreSQL and Redis. Test restores regularly.
- **Regular Penetration Testing**: Schedule external assessments and internal red-team exercises.
- **Documentation & Training**: Maintain up-to-date runbooks. Train your team on secure development and incident handling.

---

Adherence to these guidelines will significantly reduce risk and help maintain a secure, stable ISP management platform throughout its lifecycle. Continuous review and improvement of these practices are key as the application and threat landscape evolve.