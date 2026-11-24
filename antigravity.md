# KeepSpace Engineering Rules & Architecture Master Specification

> **File:** `antigravity.md`  
> **Target Audience:** All AI Coding Agents, Human Engineers, Technical Architects, and Reviewers  
> **Status:** Active & Mandatory  
> **Version:** 1.0.0  
> **Enforcement Level:** Strict (Zero Tolerance for Unauthorized Deviations)

---

## 1. Project Identity & Mission

### 1.1 Overview
**KeepSpace** is an India-first peer-to-peer (P2P) and commercial storage rental marketplace. It connects individuals and businesses who require secure, flexible, and affordable physical storage space with verified hosts (residential property owners, warehouse operators, and commercial facilities) who possess underutilized physical capacity.

### 1.2 Target Platforms
1. **Customer & Host Web Application:** High-performance, responsive web application supporting desktop, tablet, and mobile browsers.
2. **Android Application:** Native-feel cross-platform mobile application targeting modern Android devices across India's diverse mobile ecosystem.
3. **Internal Administration & Operations Portal:** Dedicated, role-gated administrative suite for dispute resolution, trust & safety, host KYC verification, audit logging, and manual payment reconciliations.
4. **Backend Services:** Serverless API and asynchronous processing layer hosted on Supabase and Cloudflare Edge infrastructure.
5. **Database:** Geographically enabled relational data store on PostgreSQL with PostGIS and Row Level Security.

### 1.3 Engineering Philosophy
KeepSpace is **not** an experimental prototype, throwaway proof-of-concept, or hackathon project. It is a mission-critical, revenue-generating commercial platform dealing with real physical assets, real identity documents, and real monetary transactions in Indian Rupees (INR). 

Every line of code committed to this repository must be designed for longevity, resilience, security, and scalability. Speed must never come at the expense of database integrity, security guarantees, or financial correctness.

---

## 2. Confirmed Technology Architecture

Agents **MUST NOT** substitute, remove, or swap any tier of this technology stack without explicit, recorded approval from the Principal Architect.

| Tier | Approved Technology | Restrictions / Guidelines |
| :--- | :--- | :--- |
| **Monorepo Engine** | `pnpm` Workspaces | Lockfile is strictly `pnpm-lock.yaml`. Never use `npm` or `yarn`. |
| **Web Application** | React 18+, Vite, TypeScript, React Router 6+ | SPA architecture compiled for edge delivery. Strict TypeScript. |
| **Web UI & Styling** | Tailwind CSS, `shadcn/ui`, Lucide Icons | Follow design tokens. Do not introduce competing UI component libraries. |
| **Mobile Application** | React Native, Expo (Bare / Managed workflow with Prebuild), Expo Router, TypeScript | Mobile-first architecture, optimized for Android devices across varied network bandwidths. |
| **Backend & Auth** | Supabase Platform (Supabase Auth, Supabase Edge Functions) | Edge Functions run on Deno/TypeScript runtime. Never expose `service_role` keys. |
| **Database** | PostgreSQL 15+, PostGIS extension | Spatial indexing, Row Level Security (RLS) on all tables, strict relational constraints. |
| **Object Storage** | Supabase Storage (S3-compatible) | Private and public buckets with strict RLS and virus/MIME validation. |
| **Payment Gateway** | Razorpay (Standard Checkout, Subscriptions, Route / Marketplace transfers) | Server-side signature verification (HMAC-SHA256). Currency handled in integer paise (INR). |
| **Push Notifications** | Firebase Cloud Messaging (FCM) via Supabase Edge Functions | Transactional and lifecycle push notifications for Android and Web Push. |
| **Maps & Geo** | MapLibre GL, OpenStreetMap (OSM) tiles | Client-side map rendering; PostGIS spatial search backend (`ST_DWithin`, `ST_MakePoint`). |
| **Hosting & CDN** | Cloudflare Pages (Web & Admin), Supabase Cloud (Backend & Edge Functions) | Edge caching, security headers, global routing. |
| **Source Control** | Git, GitHub | Semantic branching, conventional commits, GitHub Actions CI/CD. |

### 2.1 Workspace Directory Structure
The repository is organized as a unified `pnpm` monorepo:

```text
keepspace/
├── .github/                     # CI/CD workflows, issue templates, PR checks
├── apps/
│   ├── web/                     # KeepSpace Responsive Web App (Vite + React)
│   ├── mobile/                  # KeepSpace Android App (Expo + React Native)
│   └── admin/                   # Internal Ops & Backoffice Portal (React + Vite)
├── packages/
│   ├── ui/                      # Shared design tokens and primitive components
│   ├── types/                   # Canonical TypeScript interfaces, DTOs, domain models
│   ├── validation/              # Shared Zod schemas (validations used across web, mobile, api)
│   ├── supabase/                # Supabase client configurations, type generation scripts
│   └── utils/                   # Pure, platform-agnostic business and formatting utilities
├── supabase/
│   ├── config.toml              # Supabase CLI configuration
│   ├── migrations/              # Chronological SQL migrations
│   ├── seed.sql                 # Development database seeds (non-production data only)
│   └── functions/               # Supabase Edge Functions (Deno runtime)
│       ├── razorpay-create-order/
│       ├── razorpay-webhook/
│       ├── send-fcm-notification/
│       └── kyc-verification/
├── docs/                        # Architecture documentation and DECISIONS.md
├── antigravity.md               # Master AI Agent & Engineering Instructions
├── package.json                 # Monorepo root package.json
├── pnpm-workspace.yaml          # pnpm workspace definition
├── tsconfig.base.json           # Base TypeScript configuration
└── .gitignore                   # Global gitignore
```

---

## 3. Core Engineering Principles

Every pull request, task implementation, and code generation cycle must satisfy these twelve principles:

1. **Production-Quality Engineering:** Treat every task as if writing code for a high-concurrency commercial bank or logistics marketplace. No sloppy shortcuts, temporary hacks, or incomplete implementations.
2. **Clean Architecture & Separation of Concerns:** Decouple Presentation (UI), Business Logic (Hooks/UseCases), Data Access (Repositories/Supabase Clients), and Validation (Schemas).
3. **Reusable & Maintainable Code:** Avoid duplicate logic. Adhere strictly to DRY (Don't Repeat Yourself), but prioritize readability over premature, convoluted abstractions.
4. **Strict TypeScript:** No `any`. No `@ts-ignore` or `@ts-nocheck` without an explicit architectural justification comment. Enable `strict: true` across all packages.
5. **Secure-by-Default Development:** Trust no client. All security, authorization, business rules, and payment verifications must be enforced on the backend.
6. **Explicit Validation:** Validate every external boundary. Input from query parameters, forms, REST endpoints, webhooks, and device hardware must pass schema validation before processing.
7. **Error Handling at Every Boundary:** Never swallow errors. Propagate, log, and format errors into predictable, user-safe, and diagnostic-rich representations.
8. **Consistent Naming Conventions:** PascalCase for React components and TypeScript types; camelCase for variables, methods, and functions; SCREAMING_SNAKE_CASE for constants; snake_case for database tables and columns.
9. **Database Integrity Over App Convenience:** Enforce foreign keys, unique constraints, check constraints, and exclusion locks directly in PostgreSQL. Do not rely exclusively on client-side checks to prevent invalid data states.
10. **Automated Testing:** Every business workflow (booking, payment, cancellation, listing creation, space searching) must have corresponding unit and integration tests.
11. **Documentation for Important Decisions:** Document architectural decisions, schema alterations, and third-party integrations in `docs/DECISIONS.md`.
12. **Minimal Dependencies:** Evaluate every new third-party dependency for maintenance health, bundle size, security surface, and licensing. Zero tolerance for redundant libraries.

---

## 4. What Agents MUST DO

Before typing a line of code, during the edit cycle, and before completing any task, AI agents must strictly follow these directives:

### 4.1 Pre-Implementation Phase
- **Inspect the Workspace:** Traverse existing modules, directory trees, and configuration files before introducing new files or functions.
- **Read `antigravity.md` & `docs/DECISIONS.md`:** Ground your reasoning in the established system patterns, conventions, and domain vocabulary.
- **Identify Affected Dependents:** Use static analysis and grep/search tools to understand all upstream and downstream dependencies that could break when touching a file.
- **Verify Existing Patterns:** If a pattern already exists for data fetching, error toast display, form validation, or edge function invocation, follow it. Do not invent an alternative pattern.
- **Check Backward Compatibility:** Verify that schema or API modifications do not break existing mobile or web clients in production.

### 4.2 Implementation Phase
- **Apply Shared Types & Schemas:** Define models in `packages/types` and validation rules in `packages/validation` before implementing consumer components.
- **Keep UI Components Dumb:** Presentation components should only receive props, render markup, and emit events. Move async operations, state transformations, and calculations into custom hooks or services.
- **Enforce Backend Authority for Critical Logic:** Calculation of pricing, discounts, platform commissions, security deposits, GST/tax calculations, and booking dates must occur in PostgreSQL or Supabase Edge Functions. The client only proposes intentions; the server calculates final values.
- **Handle All Four UI States:** Every UI component bound to asynchronous state must handle **Loading**, **Empty**, **Success**, and **Error** states gracefully with accessible UI patterns.
- **Atomic Transactions:** Wrap any operation that modifies multiple database tables (e.g., booking creation + payment hold + capacity deduction) in a PostgreSQL transaction (`BEGIN ... COMMIT`) or database RPC function.
- **Keep Changes Minimal and Focused:** Make only the edits required to accomplish the stated goal. Refrain from formatting, reordering, or refactoring untouched code blocks.

### 4.3 Post-Implementation Phase
- **Run Type Checks:** Execute `pnpm run typecheck` across the affected package(s) and resolve all TypeScript diagnostics.
- **Run Linters & Formatters:** Execute `pnpm run lint` and verify clean code formatting.
- **Execute Test Suites:** Run the relevant unit and integration tests using `pnpm test`. Verify that existing tests pass and newly written tests execute cleanly.
- **Audit for Exposed Secrets:** Inspect the diff for stray API keys, local credentials, hardcoded passwords, or private environment variables.
- **Provide an Accurate Completion Report:** Produce a transparent, structured summary following Section 18 of this document.

---

## 5. What Agents MUST NOT DO

The following behaviors are strictly forbidden. Any agent violation is considered a critical engineering failure:

### 5.1 Architecture & Stack Violations
- **DO NOT** replace the approved tech stack (e.g., swapping Supabase for Firebase, React Router for Next.js, Vite for Webpack, Tailwind for Styled Components, Razorpay for Stripe) without explicit written user authorization.
- **DO NOT** introduce microservices, sidecars, or additional backend servers. KeepSpace backend architecture is Supabase + Edge Functions.
- **DO NOT** duplicate shared utilities or types across apps. Shared code belongs in `packages/*`.
- **DO NOT** create circular dependencies between packages or modules.

### 5.2 Code Quality & Discipline Violations
- **DO NOT** use `any`, `unknown as any`, or non-null assertions (`!`) to suppress TypeScript errors. Write proper type guards, generics, or schemas.
- **DO NOT** silence linter rules with `eslint-disable` or suppress compilation errors with `@ts-ignore` to get builds to pass.
- **DO NOT** leave placeholder TODOs, `throw new Error("Not implemented")`, mock stubs, or fake delay simulations (`setTimeout(..., 1000)`) in code intended for production.
- **DO NOT** return fake success responses or mock payloads in production code paths.
- **DO NOT** delete, comment out, or disable existing tests just to make a test suite pass.
- **DO NOT** execute sweeping code refactoring or reformat files unrelated to the task assigned.

### 5.3 Security & Financial Integrity Violations
- **DO NOT** expose the Supabase `service_role` key in any client-accessible application (`apps/web`, `apps/mobile`, `apps/admin`). The service role key is reserved exclusively for trusted backend environments (Supabase Edge Functions).
- **DO NOT** commit `.env`, `.env.local`, `.env.production`, credentials, service accounts, or private PEM keys into version control.
- **DO NOT** trust frontend calculations for financial or space booking values (e.g., letting the client send `amount: 500` to Razorpay). All monetary orders must be initiated and calculated by trusted backend code.
- **DO NOT** bypass or disable Row Level Security (RLS) on any database table.
- **DO NOT** rely on client-side routing guards as the sole security boundary for protected features or administrative operations.
- **DO NOT** store plain-text payment credentials, passwords, or government identification numbers (Aadhaar, PAN, GSTIN) without adherence to the security and compliance requirements in Section 8.

---

## 6. Architecture & Code Organization

### 6.1 Clean Architecture Layers
Every application in the monorepo must separate concerns into distinct, unidirectional layers:

```mermaid
flowchart TD
    UI[Presentation Layer: UI Components & Screens] --> Hooks[Application Layer: Custom Hooks & State Management]
    Hooks --> Domain[Domain Layer: Pure Business Logic & Domain Models]
    Hooks --> API[Data Access Layer: Supabase RPC, Queries & REST Clients]
    API --> Schemas[Validation Layer: Zod Schemas & DTO Types]
    Domain --> Schemas
```

1. **Presentation Layer (`components/`, `screens/`, `views/`):**
   - Pure UI rendering using Tailwind and shadcn/ui.
   - Accepts props and hooks.
   - Contains zero direct database queries, zero payment calculations, and zero raw fetch calls.
2. **Application Layer (`hooks/`, `controllers/`, `state/`):**
   - Orchestrates UI interactions with domain models and backend clients.
   - Manages local UI state, query caches (TanStack Query), and optimistic updates.
3. **Domain Layer (`domain/`, `packages/utils/`):**
   - Pure TypeScript functions implementing core marketplace business logic:
     - Space volume and area calculation ($m^3$, $sq. ft.$).
     - Prorated rental duration calculations.
     - Cancellation refund percentage brackets.
   - Free from any UI framework dependencies (no React, no DOM, no React Native).
4. **Data Access Layer (`services/`, `packages/supabase/`):**
   - Strongly typed wrappers around Supabase client SDK and edge function invocations.
   - Handles network retries, standard headers, and schema mapping.
5. **Validation Layer (`packages/validation/`):**
   - Reusable Zod schemas validating user input, query params, and webhook payloads.

### 6.2 Feature-Based Directory Structure
Within `apps/web`, `apps/mobile`, and `apps/admin`, organize code by business domain features rather than arbitrary technical folders:

```text
apps/web/src/features/
├── spaces/                      # Space search, browse, listing detail
│   ├── components/              # SpaceCard, SpaceGallery, SpaceFilterBar
│   ├── hooks/                   # useSpaceSearch, useSpaceDetail
│   ├── services/                # spaceService.ts (Supabase queries)
│   └── types/                   # Feature-specific DTOs and view models
├── bookings/                    # Booking reservation, calendar, checkout
│   ├── components/              # BookingSummary, DatePickerRange, CapacitySlider
│   ├── hooks/                   # useCreateBooking, useBookingDetail
│   └── services/                # bookingService.ts
├── host/                        # Host space management, KYC submission, payouts
└── payments/                    # Checkout modal, Razorpay script loader, receipt view
```

### 6.3 Shared Package Hygiene
- **`packages/types`:** Contains purely TypeScript types, enums, and interfaces. Must have zero runtime dependencies and produce zero runtime overhead.
- **`packages/validation`:** Contains Zod schemas. Exports both the schema (for runtime validation) and inferred TypeScript types (`z.infer<typeof schema>`).
- **`packages/utils`:** Pure algorithmic utilities (date-fns helpers, currency formatters for INR, math calculations).
- **Platform Agnosticism:** Never import `react-dom`, `window`, `document`, or `react-native` inside `packages/utils`, `packages/types`, or `packages/validation`. Shared packages must run seamlessly in browsers, Node.js, Deno, and React Native runtimes.

---

## 7. Database Engineering & PostGIS Standards

KeepSpace relies on PostgreSQL hosted via Supabase. The database is the ultimate source of truth and the supreme arbiter of data integrity.

### 7.1 Schema Design Conventions
- **Naming Conventions:**
  - Table names: Plural, `snake_case` (e.g., `spaces`, `bookings`, `users_profiles`, `space_reviews`).
  - Column names: Singular, `snake_case` (e.g., `created_at`, `space_id`, `price_per_day_paise`).
  - Primary keys: UUID `id` generated by `gen_random_uuid()` or `uuid_generate_v4()`.
  - Foreign keys: Explicitly named referencing target table in singular form with `_id` suffix (e.g., `host_id REFERENCES auth.users(id) ON DELETE RESTRICT`).
  - Timestamp fields: Always use `TIMESTAMPTZ` (Timestamp with Time Zone), defaulting to `NOW()`. Store and manipulate all timestamps in UTC.
- **Constraints Are Mandatory:**
  - `NOT NULL` on every column unless the field is genuinely optional.
  - `CHECK` constraints on status enums, positive numbers, and date ranges (e.g., `CHECK (end_date >= start_date)`, `CHECK (price_per_day_paise > 0)`).
  - `UNIQUE` constraints where duplicate records would compromise business logic (e.g., `UNIQUE(space_id, slot_date)`).

### 7.2 Financial Representation (Zero Floating-Point Inaccuracies)
- **Monetary Values in Minor Units (Paise):**
  - **NEVER** use `FLOAT`, `DOUBLE PRECISION`, or `REAL` for financial columns.
  - Store monetary amounts as `BIGINT` representing **paise** ($1\text{ INR} = 100\text{ paise}$).
  - Example: ₹1,499.50 is stored as `149950`.
  - Accompany every monetary column with an explicit currency code column or check constraint defaulting to `'INR'`.
  ```sql
  total_amount_paise BIGINT NOT NULL CHECK (total_amount_paise >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')
  ```

### 7.3 Geospatial Data with PostGIS
KeepSpace connects users to nearby storage spaces using PostGIS spatial indexing:
- Store physical space coordinates using the `GEOGRAPHY(Point, 4326)` type.
- Maintain a spatial index (`GIST`) on all spatial columns.
- Query spaces using distance operators (`ST_DWithin`) or bounding boxes:
  ```sql
  -- Example: Find spaces within 10 km (10,000 meters) of user location
  CREATE INDEX idx_spaces_location ON public.spaces USING GIST (location);

  SELECT id, title, ST_Distance(location, ST_MakePoint(user_lng, user_lat)::geography) AS distance_meters
  FROM public.spaces
  WHERE is_active = true
    AND ST_DWithin(location, ST_MakePoint(user_lng, user_lat)::geography, 10000)
  ORDER BY distance_meters ASC;
  ```

### 7.4 Migration Discipline
- **No Manual Database Edits:** Never modify the database schema via the Supabase Web Dashboard in production or staging.
- **Chronological Migrations:** Every schema alteration, index creation, trigger, or RLS policy must be codified in a versioned SQL migration under `supabase/migrations/<timestamp>_<descriptive_name>.sql`.
- **Reversible Migrations:** Where feasible, design migrations to be backward-compatible with the currently running application code (expand-and-contract pattern).
- **Destructive Changes Require Approval:** Dropping tables, dropping columns, or modifying data types requires explicit user consent and an accompanying data migration strategy.

### 7.5 Concurrency & Capacity Protection
Physical storage capacity is finite. KeepSpace must never double-book storage volume or overcommit space:
- Use PostgreSQL pessimistic locking (`FOR UPDATE`) or serializable transactions in booking functions:
  ```sql
  -- Atomic booking RPC function executed on Supabase
  CREATE OR REPLACE FUNCTION public.create_booking(
    p_space_id UUID,
    p_renter_id UUID,
    p_start_date DATE,
    p_end_date DATE,
    p_allocated_volume_cubic_ft NUMERIC
  ) RETURNS UUID AS $$
  DECLARE
    v_total_capacity NUMERIC;
    v_booked_capacity NUMERIC;
    v_booking_id UUID;
  BEGIN
    -- Lock the target space row for the duration of this transaction
    SELECT total_volume_cubic_ft INTO v_total_capacity
    FROM public.spaces
    WHERE id = p_space_id
    FOR UPDATE;

    -- Calculate already allocated capacity across overlapping date windows
    SELECT COALESCE(SUM(allocated_volume_cubic_ft), 0) INTO v_booked_capacity
    FROM public.bookings
    WHERE space_id = p_space_id
      AND status IN ('confirmed', 'active')
      AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]');

    IF (v_booked_capacity + p_allocated_volume_cubic_ft) > v_total_capacity THEN
      RAISE EXCEPTION 'INSUFFICIENT_STORAGE_CAPACITY' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.bookings (space_id, renter_id, start_date, end_date, allocated_volume_cubic_ft, status)
    VALUES (p_space_id, p_renter_id, p_start_date, p_end_date, p_allocated_volume_cubic_ft, 'pending_payment')
    RETURNING id INTO v_booking_id;

    RETURN v_booking_id;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER;
  ```

---

## 8. Security, Authentication & Authorization

Security is an uncompromisable foundation of KeepSpace. A breach compromises user trust, customer goods, and legal compliance.

### 8.1 Authentication
- Exclusively use **Supabase Auth** for identity management (Email OTP, SMS OTP, and Google OAuth).
- The client-side session stored in the browser (local storage / cookies) or mobile device (Expo SecureStore) is merely a bearer token (`access_token`).
- **Never trust client assertions of identity.** Authenticated endpoints and Edge Functions must extract and verify the user via `supabase.auth.getUser(token)`.

### 8.2 Row Level Security (RLS) is Non-Negotiable
- **Rule:** Every single table created in the `public` schema must have RLS explicitly enabled:
  ```sql
  ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
  ```
- **Default Deny:** Write RLS policies under the principle of least privilege. If no explicit `POLICY` grants access, access is denied.
- **Ownership Verification:**
  ```sql
  -- Renters can only read their own bookings
  CREATE POLICY "Renters can view own bookings"
  ON public.bookings FOR SELECT
  USING (auth.uid() = renter_id);

  -- Hosts can view bookings for spaces they own
  CREATE POLICY "Hosts can view bookings for their spaces"
  ON public.bookings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.spaces
      WHERE spaces.id = bookings.space_id
        AND spaces.host_id = auth.uid()
    )
  );
  ```

### 8.3 Secrets Management & Environment Hygiene
- **Zero Secrets in Code:** Never hardcode API keys, database connection strings, JWT secrets, or encryption keys in source files.
- **Client Bundles (`.env.client`):** Frontend code may only access public environment variables prefixed with `VITE_` or `EXPO_PUBLIC_` (e.g., `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_RAZORPAY_KEY_ID`).
- **Backend Secrets:** Edge functions and server scripts access sensitive secrets via Supabase Secrets Management / Cloudflare Environment Variables (e.g., `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `FCM_SERVICE_ACCOUNT_KEY`).
- **Secret Leaks are Incidents:** If any secret is accidentally staged or committed, the secret must be immediately rotated, invalidated, and purged from Git history.

### 8.4 File & Document Storage Security
KeepSpace handles identity verification documents (Aadhaar, PAN cards, utility bills for address proof) and listing photographs:
- **Bucket Isolation:**
  - `listing-photos`: Public read access, authenticated write access (only verified hosts).
  - `kyc-documents`: **Strictly Private Bucket**. Zero public read access. Only accessible by the document owner and authorized admin staff via short-lived signed URLs.
- **Upload Validation:**
  - Client and Edge functions must validate file size (e.g., max 5MB for KYC images, max 10MB for photos).
  - Validate MIME types by checking magic bytes on the backend, not relying on client-reported file extensions.
  - Restrict allowed extensions: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.

### 8.5 Admin Security & Access Control
- Do not store an editable `is_admin: boolean` column directly on a table that users can update.
- Implement Role-Based Access Control (RBAC) via custom claims or a dedicated `public.user_roles` table secured with strict RLS:
  ```sql
  CREATE TABLE public.user_roles (
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL CHECK (role IN ('customer', 'host', 'moderator', 'admin', 'super_admin')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, role)
  );
  ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
  ```
- All administrative operations must be verified server-side with an immutable audit log recording: `admin_id`, `action`, `target_resource_id`, `ip_address`, `timestamp`, and `metadata`.

---

## 9. Payment Engineering & Financial Correctness (Razorpay)

Financial errors destroy user trust and bring regulatory penalties under Indian tax and banking frameworks.

### 9.1 Razorpay Payment Flow Architecture
Every payment interaction must strictly adhere to the following secure lifecycle:

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer / Renter
    participant Client as Web / Mobile App
    participant Edge as Supabase Edge Function
    participant DB as PostgreSQL Database
    participant RZP as Razorpay API / Webhook

    User->>Client: Initiate Booking Checkout
    Client->>Edge: POST /razorpay-create-order (booking_id)
    Note over Edge: Authenticate User via Auth Token
    Edge->>DB: Verify booking eligibility, lock capacity, compute price in paise
    Edge->>RZP: Create Order (amount_paise, currency='INR', receipt=booking_id)
    RZP-->>Edge: Return razorpay_order_id
    Edge->>DB: Save razorpay_order_id in transactions table (status='created')
    Edge-->>Client: Return razorpay_order_id & order details
    Client->>User: Launch Razorpay Standard Checkout UI
    User->>RZP: Complete payment (UPI / NetBanking / Cards)
    RZP-->>Client: Return payment_id, order_id, signature
    Client->>Edge: POST /verify-payment (optimistic client feedback)
    
    par Asynchronous Authoritative Confirmation
        RZP->>Edge: POST /razorpay-webhook (payment.captured / order.paid)
        Note over Edge: Validate HMAC-SHA256 Signature using Webhook Secret
        Edge->>DB: Check idempotency key (event_id)
        alt Event Already Processed
            Edge-->>RZP: Return 200 OK (idempotent skip)
        else Fresh Event
            Edge->>DB: Mark transaction='captured', booking='confirmed'
            Edge->>DB: Record financial ledger entry
            Edge->>Edge: Dispatch FCM notification to Host & Renter
            Edge-->>RZP: Return 200 OK
        end
    end
```

### 9.2 Mandatory Payment Rules
1. **Never Trust Client-Side Success:** A client returning from Razorpay with `razorpay_payment_id` is an indicator of possible payment, **never** final proof. Bookings are only permanently confirmed upon successful cryptographic verification of the Razorpay webhook or direct server-to-server verification.
2. **Cryptographic Webhook Signature Verification:**
   Every incoming webhook payload must be validated against `X-Razorpay-Signature` using the secret key with HMAC-SHA256:
   ```typescript
   // In Supabase Edge Function (Deno)
   import { createHmac } from "https://deno.land/std@0.177.0/node/crypto.ts";

   export function verifyRazorpaySignature(
     rawBody: string,
     signature: string,
     secret: string
   ): boolean {
     const expectedSignature = createHmac("sha256", secret)
       .update(rawBody)
       .digest("hex");
     return expectedSignature === signature;
   }
   ```
3. **Idempotency is Mandatory:**
   Webhooks can be delivered multiple times. Every webhook handler must record the `event_id` in an `idempotency_keys` or `processed_events` table within a serializable database transaction. Duplicate events must be acknowledged with HTTP `200 OK` without re-executing business logic.
4. **Immutable Financial Ledger:**
   Maintain a double-entry or append-only ledger (`financial_transactions`) recording every credit, debit, refund, security deposit hold, platform fee, and GST amount. Never overwrite historical payment records.

---

## 10. Frontend Engineering Standards

KeepSpace delivers both a responsive Web application (`apps/web`) and an Android application (`apps/mobile`). Both must adhere to unified quality metrics.

### 10.1 UI Component Architecture
- **Use `shadcn/ui` Primitives:** Leverage radix-based accessible primitives for dialogs, popovers, dropdowns, and accordions on web.
- **Design Tokens Over Magic Numbers:** Use Tailwind CSS classes mapped to the project design tokens (colors, typography, spacing, border radii).
- **Zero Inline Hardcoded Colors/Fonts:** Do not use arbitrary colors like `style={{ color: '#23a19b' }}` or `className="text-[#123456]"`. Use the configured theme classes (e.g., `text-primary`, `bg-muted`, `border-border`).

### 10.2 State Management Guidelines
- **Server State vs. Client State:**
  - **Server State:** Use TanStack Query (React Query) for fetching, caching, and synchronizing Supabase queries. Avoid storing server entities in manual `useState` or global stores.
  - **Client UI State:** Use lightweight, local React state (`useState`, `useReducer`) for ephemeral UI state (e.g., modal open/close, active tab).
  - **Global App State:** If truly global state is needed (e.g., active session profile, audio/theme preferences), use Zustand. Keep stores small and single-purpose.
- **No Stale Data Overwrites:** Use optimistic updates judiciously, always providing rollback logic upon mutation failure.

### 10.3 Mobile Engineering Rules (Expo & React Native)
- **Safe Area & Hardware Adaptation:** Always wrap screen layouts with `SafeAreaProvider` and `SafeAreaView` from `react-native-safe-area-context` to handle notches, camera cutouts, and gesture bars across Android devices.
- **Network Resilience:** Mobile users in India frequently experience variable network connectivity (2G/3G/4G transitions). Implement offline-aware mutation queues, retry strategies, and clear "No Internet Connection" banners.
- **Memory & Asset Optimization:**
  - Compress and resize images before upload.
  - Use `expo-image` with caching policies enabled instead of the primitive React Native `Image` component.
  - Prevent memory leaks by cleaning up event listeners, timers, and map instances in `useEffect` unmount routines.

### 10.4 Web Accessibility (a11y)
- All interactive elements must be keyboard-navigable (`Tab`, `Enter`, `Space`, `Escape`).
- Maintain valid ARIA attributes (`aria-label`, `aria-expanded`, `aria-describedby`) on custom controls.
- Color contrast ratios must meet WCAG 2.1 AA standards (minimum 4.5:1 for normal text).

---

## 11. Testing Standards & Quality Assurance

Code without tests is assumed to be broken. Every significant feature, bugfix, or architectural enhancement must be accompanied by relevant tests.

### 11.1 The KeepSpace Testing Matrix

```text
       /\
      /  \       E2E Tests (Playwright / Maestro)
     /----\      Critical journeys: Auth -> Search -> Book -> Pay
    /      \     Integration Tests (Vitest + Supabase Local Emulator)
   /--------\    Edge Functions, RLS Policies, Webhooks, DB RPCs
  /          \   Unit Tests (Vitest / React Testing Library)
 /------------\  Zod Schemas, Domain Math, Utilities, Component Rendering
```

| Layer | Tools | Scope & Minimum Requirements |
| :--- | :--- | :--- |
| **Unit Testing** | Vitest | Validation schemas, financial math (paise conversion, refunds), spatial calculations, date utilities. Target: 100% coverage on pure domain logic. |
| **Component Testing** | React Testing Library | Complex form interactions, modal dialogs, empty/error state renders. |
| **Database & RLS Testing** | pgTAP / Supabase CLI | Validate that unauthorized roles cannot read/write protected rows. |
| **Integration Testing** | Vitest, Supertest | Edge functions: Razorpay webhook verification, payment order creation, FCM dispatch. |
| **End-to-End (E2E)** | Playwright (Web), Maestro (Mobile) | Core customer journey: Browse listings -> Select Dates -> Create Booking -> Mock Payment -> Receipt. |

### 11.2 Mandatory Test Cases for Critical Workflows
When modifying bookings, listings, or payments, agents must verify the following scenarios:
1. **Concurrent Overbooking:** Two simulated users attempting to book the last available space capacity at the exact same millisecond. Exactly one must succeed; the other must receive an `INSUFFICIENT_STORAGE_CAPACITY` error.
2. **Tampered Payment Amounts:** A malicious client attempting to complete an order with an amount lower than the server-calculated value.
3. **Invalid Webhook Signatures:** Sending randomized payloads or invalid HMAC headers to `/razorpay-webhook`. Must return HTTP `400 Bad Request`.
4. **Duplicate Webhook Delivery:** Sending the exact same captured event payload twice. Second call must return `200 OK` without double-crediting balances or creating duplicate bookings.
5. **Unauthorized File Access:** Requesting KYC documents uploaded by User A using the authentication token of User B. Must return HTTP `403 Forbidden`.

---

## 12. Error Handling, Observability & Logging

### 12.1 Canonical Error Structure
All API endpoints, Supabase Edge Functions, and client-side service layers must return errors conforming to a standardized, structured format (modeled after RFC 7807):

```typescript
export interface AppError {
  code: string;           // Machine-readable error code (e.g., 'SPACE_ALREADY_BOOKED')
  message: string;        // Human-readable, user-safe description
  status: number;         // HTTP status code (e.g., 400, 403, 404, 409, 500)
  details?: Record<string, unknown>; // Safe diagnostic context
  timestamp: string;      // ISO-8601 UTC timestamp
}
```

### 12.2 User-Facing vs. Diagnostic Messages
- **Never Leak Internals:** Never display raw database errors (e.g., `duplicate key value violates unique constraint "spaces_pkey"`), PostgreSQL stack traces, or internal server paths to end users.
- **Friendly Client Errors:** Translate technical errors into actionable guidance (e.g., *"This storage unit was just booked by another user. Please choose alternative dates or explore nearby spaces."*).

### 12.3 Logging Rules & PII Sanitization
- **Structured JSON Logging:** Emit logs as structured JSON objects containing `level`, `timestamp`, `context`, `trace_id`, and `message`.
- **Absolute PII Sanitization:**
  - **NEVER LOG:** Passwords, OTP codes, authentication tokens, session cookies, full credit/debit card numbers, Aadhaar numbers, PAN numbers, or base64-encoded file payloads.
  - Mask sensitive identifiers in logs (e.g., `phone: "+91******1234"`).

---

## 13. Performance, Scalability & Caching Standards

### 13.1 Database & Query Optimization
- **No Unindexed Foreign Keys:** Ensure every foreign key column has a corresponding B-Tree index to prevent full-table sequential scans during joins.
- **Pagination is Mandatory:** Every query returning lists (spaces, reviews, user bookings, audit logs) must implement cursor-based or limit-offset pagination (default page size $\le 20$, maximum limit $100$). Never execute an unbounded `SELECT * FROM table`.
- **Select Only Needed Columns:** Avoid `SELECT *`. Explicitly enumerate required columns to reduce bandwidth and database memory consumption.

### 13.2 Frontend & Asset Optimization
- **Dynamic Imports & Code Splitting:** Lazy-load non-critical routes (e.g., Admin dashboard, Host analytics, Legal terms) using `React.lazy()` and suspense boundaries.
- **Image Pipeline:** Serve listing photographs in modern formats (`image/webp`, `image/avif`) using Supabase Storage image transformation parameters (`?width=600&quality=80`).
- **Eliminate Re-render Waste:** Memoize expensive calculations with `useMemo`, debounce high-frequency events (search input, map bounding-box changes), and pass stable callback references with `useCallback`.

### 13.3 Caching Principles
- Do not introduce caching layers (Redis, in-memory caches) without a documented, verified invalidation strategy.
- Leverage HTTP cache-control headers (`stale-while-revalidate`, `public, max-age=...`) on static assets and immutable storage objects.

---

## 14. Git, Version Control & Change Management

### 14.1 Branching Strategy
- `main`: Production-ready, stable code. Deployed automatically to production.
- `staging`: Integration branch for preview environments and QA validation.
- Feature/Fix branches: Branch from `main` or `staging` using semantic prefixes:
  - `feat/space-search-filters`
  - `fix/razorpay-webhook-idempotency`
  - `refactor/mobile-navigation-stack`
  - `chore/update-pnpm-dependencies`

### 14.2 Commit Message Standards (Conventional Commits)
All commit messages must strictly adhere to the Conventional Commits specification:
```text
<type>(<scope>): <short summary in present tense>

[optional body explaining motivation and architectural impact]

[optional footer referencing issue / ticket number]
```
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`.
- Examples:
  - `feat(payments): implement hmac signature verification for razorpay webhook`
  - `fix(booking): prevent race condition on concurrent capacity allocation`
  - `refactor(ui): extract reusable DateRangePicker into packages/ui`

### 14.3 Git Safety Rules
- **Never force push (`git push -f`)** to `main` or `staging`.
- **Never commit generated files:** `dist/`, `.expo/`, `node_modules/`, coverage reports, build caches, or generated source files must be excluded via `.gitignore`.
- Always inspect the `git diff` before committing to verify that no accidental edits or unintended file deletions occurred.

---

## 15. Documentation Standards & ADRs

Code explains *how* the system works; documentation explains *why* it was built that way.

### 15.1 Architectural Decision Records (ADRs)
When introducing or altering an architectural pattern, record the decision in `docs/DECISIONS.md` using the standard ADR format:
- **Title:** `ADR-<number>: <Decision Title>`
- **Date & Author:** Date of decision and stakeholders involved.
- **Status:** Proposed | Accepted | Deprecated | Superseded.
- **Context & Problem Statement:** What technical or business challenge prompted this decision?
- **Decision:** What solution was chosen and why?
- **Consequences:** Positive outcomes, trade-offs, risks, and follow-up work required.

### 15.2 In-Code Documentation
- Document complex business logic, math algorithms, and regex patterns with concise JSDoc/TSDoc comments.
- Do not write trivial comments that merely repeat the code (e.g., `// Set user id: userId = id;`).
- Document all environment variables in `.env.example` with descriptions of purpose and sample values.

---

## 16. Dependency Management (pnpm Monorepo Rules)

Dependencies are a liability until proven otherwise. Every package imported into KeepSpace increases build times, maintenance overhead, and security attack vectors.

### 16.1 The 5-Step Dependency Checklist
Before installing any new package via `pnpm add`, agents must answer:
1. **Can this be implemented cleanly in 50 lines of pure TypeScript?** If yes, implement it in `packages/utils` instead of adding a dependency.
2. **Does an existing installed package already solve this?** (e.g., using `date-fns` when it is already in the project, rather than installing `moment` or `dayjs`).
3. **Is the library actively maintained?** Check commit frequency, open issues, and vulnerability history.
4. **Is it compatible with both browser/Vite and React Native/Expo?** (If being added to a shared package).
5. **What is the bundle footprint?** Use bundle analysis tools to prevent importing bloated libraries.

### 16.2 Lockfile Integrity
- The monorepo strictly relies on `pnpm-lock.yaml`.
- Never execute `npm install` or `yarn install`. The appearance of `package-lock.json` or `yarn.lock` will be treated as an immediate build-breaking error.
- Use workspace protocols (`workspace:*`) when referencing internal monorepo packages.

---

## 17. Working with Existing Code & Refactoring Rules

Legacy and existing code is the lifeblood of an operating business. Never treat existing code as disposable.

1. **Understand Before Modifying:** Trace the callers, tests, and database interactions of existing code before changing its behavior.
2. **Preserve Existing Functionality:** Unless a task specifically requests deprecation or removal of a feature, ensure all existing capabilities remain intact.
3. **Boy Scout Rule (Applied Safely):** Leave code cleaner than you found it, but keep cleanup commits separate from functional feature commits.
4. **Refactor Incrementally:** Favor small, test-backed incremental refactorings over sweeping, high-risk rewrites.
5. **Report Architectural Conflicts:** If existing code structure conflicts directly with a new requirement, halt, document the conflict, and seek architectural alignment before proceeding.

---

## 18. AI Agent Execution Protocol

Every AI agent operating in the KeepSpace repository must execute tasks following this mandatory 10-step lifecycle:

```mermaid
flowchart TD
    S1[1. Understand Requirement] --> S2[2. Inspect Repository]
    S2 --> S3[3. Read antigravity.md & Docs]
    S3 --> S4[4. Identify Scope & Affected Files]
    S4 --> S5[5. Formulate Minimal Plan]
    S5 --> S6[6. Implement Smallest Complete Solution]
    S6 --> S7[7. Test & Validate]
    S7 --> S8[8. Review Diffs & Security Audit]
    S8 --> S9[9. Update Documentation]
    S9 --> S10[10. Generate Completion Report]
```

1. **Understand Requirement:** Parse the user prompt, identify implicit constraints, and verify domain terminology.
2. **Inspect Repository:** Search the codebase to understand where similar functionality resides.
3. **Read `antigravity.md` & Docs:** Ensure compliance with technology, architectural, and security rules.
4. **Identify Scope:** Pinpoint the exact set of files that must be created or modified. Avoid modifying unrelated files.
5. **Formulate Minimal Plan:** Outline the approach succinctly before initiating file modifications.
6. **Implement Solution:** Write clean, modular, production-ready code with strict typing and input validation.
7. **Test & Validate:** Execute relevant unit tests, linters, and type checking. Verify that builds succeed.
8. **Review Diffs & Security Audit:** Verify that no credentials, secrets, or temporary debugging logs were left behind.
9. **Update Documentation:** Update relevant documentation or schema diagrams if architecture or contracts changed.
10. **Generate Completion Report:** Conclude the task with the standardized report described in Section 19.

---

## 19. Mandatory Completion Report Format

Upon completing any development task, the AI agent must present a final completion report structured exactly as follows:

```markdown
### KeepSpace Task Completion Report

**1. Objective:**
[Brief 1-2 sentence description of the primary task goal and problem solved]

**2. Files Created:**
- `path/to/new-file-1.ts` - [Purpose and contents]
- `path/to/new-file-2.tsx` - [Purpose and contents]

**3. Files Modified:**
- `path/to/modified-file.ts` - [Exact nature of changes made]

**4. Architectural Decisions:**
[Summary of any architectural patterns, schema changes, or design choices applied]

**5. Dependencies Added / Removed:**
- Added: `package-name@version` (Justification: [...])
- Removed: `package-name` (Reason: [...])
*(Or: None)*

**6. Tests Executed & Actual Results:**
- `pnpm run typecheck` - [Pass / Fail status & details]
- `pnpm run lint` - [Pass / Fail status & details]
- `pnpm test <path-to-test>` - [X tests passed, 0 failed]

**7. Security Considerations:**
[Analysis of RLS policies, input validation, payment safety, and PII protections touched]

**8. Known Limitations:**
[Edge cases, simulated behaviors, or platform-specific constraints to be aware of]

**9. Remaining Work / Next Steps:**
- [ ] [Immediate follow-up task 1]
- [ ] [Immediate follow-up task 2]
```

---

## 20. Final Engineering Directive

> **KeepSpace is an India-first commercial marketplace built on trust, financial precision, physical security, and legal accountability.**
> 
> - **Correctness trumps speed.**
> - **Data integrity trumps developer convenience.**
> - **Security is an active continuous requirement, not an afterthought.**
> 
> Never compromise database constraints, security checks, or architectural boundaries to give the false impression of rapid progress. When in doubt: inspect existing code, verify against this specification, and consult the Principal Software Architect.
