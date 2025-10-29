# ISP Manager Next.js Frontend Guidelines

This document outlines the frontend architecture, design principles, and technologies for the ISP management platform built on the `isp-manager-nextjs` starter. It is written in everyday language so that anyone can understand the setup, even without a deep technical background.

## 1. Frontend Architecture

**Framework and Language**
- **Next.js (App Router)**: Our core framework for both pages and API routes. It handles server-side rendering (SSR), static generation (SSG), and client-side interactions seamlessly.  
- **TypeScript**: Adds type safety, preventing many bugs before they happen.  

**UI Library and Styling**
- **shadcn/ui**: A lightweight set of accessible, unstyled components powered by Radix UI.  
- **Tailwind CSS**: Utility-first CSS framework for rapid, consistent styling without writing custom CSS files.  

**Monorepo Setup**
- We use a **monorepo** (with Turborepo or Nx) to keep related projects together:
  - `apps/web`: Main Next.js web application (customer, admin, technician portals).  
  - `apps/worker`: BullMQ-powered background job processor.  
  - `apps/bot`: Standalone WhatsApp bot service.  
  - `packages/ui`: Shared React components built on shadcn/ui.  
  - `packages/db`: Drizzle ORM schemas and database client.  
  - `packages/config`: Shared ESLint and TypeScript settings.  

**Scalability, Maintainability, Performance**
- **Code Splitting & Lazy Loading**: Next.js automatically splits code by route; we also use dynamic imports for rarely used components.  
- **Server Components**: Leveraging Next.js App Router’s server components for data-heavy parts, reducing client bundle size.  
- **Shared Packages**: Common code lives in `packages/`, avoiding duplication and making updates in one place.  
- **Background Jobs**: Moving long-running tasks (invoice generation, device provisioning) to `apps/worker` ensures the web UI remains snappy.

---

## 2. Design Principles

1. **Usability**: Interfaces are intuitive, with clear labels, straightforward flows, and guided steps (e.g., invoice payment).  
2. **Accessibility**: Semantic HTML, proper ARIA attributes, keyboard navigation, and color contrast that meets WCAG AA standards.  
3. **Responsiveness**: Mobile-first approach using Tailwind’s responsive utilities; layouts adapt smoothly from phones to large desktop monitors.  
4. **Consistency**: Shared design tokens (colors, spacing, typography) enforced via Tailwind config and `packages/ui` components, creating a unified look across portals.  
5. **Role Clarity**: Each user role (Admin, Technician, Customer) sees only the features they need, reducing cognitive load.

How they apply:
- Navigation menus collapse into a mobile drawer on small screens.  
- Buttons, forms, and tables use consistent spacing and typography.  
- Interactive elements have visible focus rings and hover states.

---

## 3. Styling and Theming

**Styling Approach**
- **Utility-First (Tailwind CSS)**: No global CSS files; we apply design tokens via classes (`px-4`, `text-primary`, `bg-gray-50`).  
- **Component Styles**: For complex components, we create reusable variants in `packages/ui` (e.g., `<Card>`, `<Table>`, `<Modal>`).  

**Theming**
- **Light & Dark Mode**: Configured in `tailwind.config.js` using the `class` strategy. A toggle in the header swaps between themes by adding `class="dark"` at the root.  
- **Custom Colors**: Defined in Tailwind’s theme section.  

**Visual Style**
- **Modern Flat with Subtle Glassmorphism**: Clean surfaces, sharp typography, soft shadows, and translucent panels for key cards or modals.  

**Color Palette**
```
Primary:   #1E3A8A   (deep indigo blue)
Secondary: #10B981   (emerald green)
Accent:    #F59E0B   (warm amber)
Background (light): #F3F4F6
Background (dark):  #111827
Text (light):      #F9FAFB
Text (dark):       #1F2937
```

**Typography**
- **Font Family**: `Inter`, chosen for its readability and modern feel.  
- **Sizes**: Defined in Tailwind (`text-sm`, `text-base`, `text-lg`, `text-xl`), consistent across components.

---

## 4. Component Structure

**Why Component-Based?**
- Breaks UI into small, reusable pieces.  
- Makes testing and maintenance easier.  
- Ensures consistent look and feel.

**Organization**
```
apps/web/
  └── src/
       ├── app/             (route groups and layouts)
       │   ├── (admin)/
       │   ├── (customer)/
       │   └── (technician)/
       └── components/      (page-specific or small helpers)
packages/ui/
  ├── atoms/               (buttons, inputs, icons)
  ├── molecules/           (form groups, nav links)
  └── organisms/           (tables, charts, modals)
```

**Reusability**
- Core UI pieces live in `packages/ui`, used by `apps/web`.  
- Role-based pages import common components (e.g., `<DashboardLayout>`).  
- New components follow this pattern, ensuring they can be shared across portals.

---

## 5. State Management

**Data Fetching & Caching**
- **React Query (TanStack Query)** or **SWR** for server data: handles caching, refetching, and background updates.  
- Queries live alongside the components that use them, keeping code focused.

**Global State**
- **React Context** for theme (light/dark) and auth session (NextAuth.js).  
- Minimal other global state; local UI state (e.g., modals open/closed) stays in component state.

**Authentication State**
- **NextAuth.js** manages login state, JWTs, and role-based session data.  
- `useSession()` hook provides user info (role, name) to components for permission checks.

---

## 6. Routing and Navigation

**Routing**
- **Next.js App Router** handles file-based routing in `apps/web/src/app`.  
- Grouped by role:
  - `/app/(admin)/...`  
  - `/app/(customer)/...`  
  - `/app/(technician)/...`
- Each group has its own layout (sidebar, header) to enforce consistent navigation.

**Navigation Structure**
- **Sidebars**: Role-specific links (e.g., Admin sees “Customers,” “Billing,” “Network”), collapsible on mobile.  
- **Top Bar**: Global elements (theme toggle, user menu).  
- **Breadcrumbs**: Help users know where they are in deeply nested views.

---

## 7. Performance Optimization

1. **Code Splitting & Lazy Loading**
   - Dynamic `import()` for heavy components (charts, maps).  
2. **Next.js Image Optimization**
   - `next/image` for automatic resizing, format selection, and lazy loading.  
3. **Prefetching & Caching**
   - Next.js prefetches links in viewport; React Query caches API calls.  
4. **Minification & Tree Shaking**
   - Built-in by Next.js.  
5. **Asset Compression**
   - Brotli/Gzip enabled on the server or CDN.  
6. **Server Components**
   - Offload data fetching to the server, reducing client JS bundle.

These practices keep load times fast and interactions snappy.

---

## 8. Testing and Quality Assurance

**1. Unit Tests**
- **Jest** + **React Testing Library** for component logic, utility functions, and hooks (e.g., billing date calculations).  

**2. Integration Tests**
- **Jest** with real or in-memory database mocks (Drizzle, PostgreSQL) to test API routes and React Query logic.  

**3. End-to-End (E2E) Tests**
- **Cypress** or **Playwright** to simulate user flows:
  - Customer logs in, views invoice, completes payment.  
  - Admin creates a new billing plan.  

**4. Linting & Formatting**
- **ESLint** with custom rules in `packages/config`.  
- **Prettier** for consistent code style.  

**5. Type Checking**
- **TypeScript strict mode** to catch errors at compile time.  

**6. Accessibility Checks**
- **axe-core** integration in tests to detect contrast or ARIA issues.

**7. Continuous Integration**
- All tests, lint checks, and type checks run on each PR to GitHub.

---

## 9. Conclusion and Overall Frontend Summary

This guideline outlines how our ISP management frontend is structured to be:

- **Scalable**: Monorepo with shared packages, server-side rendering, and background processing.  
- **Maintainable**: Component-based architecture, TypeScript, and centralized design tokens.  
- **Performant**: Code splitting, optimized images, and server components.  
- **User-Friendly**: Clear design principles, role-based portals, and responsive layouts.  
- **Reliable**: Robust testing strategy and strict lint/type checks.  

By following these guidelines—leveraging Next.js, Tailwind CSS, shadcn/ui, and best practices in state management and testing—we ensure a consistent, efficient, and resilient frontend that meets users’ needs and business goals with minimal friction.