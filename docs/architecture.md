# KeepSpace Architecture Specification

## 1. System Overview

KeepSpace is an India-first peer-to-peer (P2P) and commercial storage rental marketplace. The platform connects consumers and businesses requiring physical storage capacity with verified residential and commercial hosts possessing idle space.

```mermaid
flowchart TD
    subgraph Clients["Client Layer"]
        Web["Responsive Web App\n(React + Vite + Tailwind)"]
        Mobile["Android Mobile App\n(React Native + Expo)"]
        Admin["Admin & Ops Portal\n(React + Vite)"]
    end

    subgraph CDN["Edge & CDN"]
        CF["Cloudflare Pages & Edge Network"]
    end

    subgraph SupabasePlatform["Supabase Platform"]
        Auth["Supabase Auth\n(OTP / OAuth / JWT)"]
        Edge["Edge Functions (Deno)\n(Order creation, Webhook validation)"]
        Storage["Supabase Storage\n(Public & Private S3 Buckets)"]
        Postgres["PostgreSQL Database\n(PostGIS + Row Level Security)"]
    end

    subgraph ThirdParty["External Integrations"]
        RZP["Razorpay Payment Gateway\n(INR Orders & Webhooks)"]
        FCM["Firebase Cloud Messaging\n(Push Notifications)"]
        OSM["MapLibre / OpenStreetMap\n(Map Tiles & Geocoding)"]
    end

    Web --> CF
    Admin --> CF
    CF --> SupabasePlatform
    Mobile --> SupabasePlatform
    Edge --> RZP
    Edge --> FCM
    Web --> OSM
    Mobile --> OSM
    Edge --> Postgres
    Auth --> Postgres
    Storage --> Postgres
```

## 2. Monorepo Organization

The project is structured as a `pnpm` monorepo using workspace protocol linking:

```text
keepspace/
├── apps/
│   ├── web/          # React + Vite customer-facing responsive web application
│   └── mobile/       # React Native + Expo Android application
├── packages/
│   └── shared/       # Platform-agnostic TypeScript types, constants, schemas & utils
├── supabase/
│   ├── migrations/   # SQL migrations for PostgreSQL schema and PostGIS
│   ├── functions/    # Deno Edge Functions
│   └── seed.sql      # Local development database seed data
├── docs/             # Technical architecture, database, and setup documentation
└── antigravity.md    # Master AI agent and engineering rules
```

## 3. Layered Design & Separation of Concerns

1. **Presentation Layer:** Pure React / React Native components using styled design tokens (`shadcn/ui`, Tailwind). Zero raw SQL or database SDK calls directly inside components.
2. **Application Layer:** Custom hooks and state management (`AuthContext`, TanStack Query) coordinating asynchronous operations and user interactions.
3. **Domain Layer:** Pure TypeScript utilities in `packages/shared` managing calculations (paise/rupee conversions, volume, date intervals).
4. **Data Access Layer:** Supabase client SDK and edge function clients enforcing type-safe database queries.
5. **Database Layer:** PostgreSQL 15 with Row Level Security (RLS) guaranteeing data isolation, PostGIS enabling spatial radius searches, and atomic SQL transactions guarding against capacity overbooking.

## 4. Key Architectural Decisions

- **Strict Monorepo Dependency Hygiene:** Dependencies are managed exclusively with `pnpm`. No cross-package circular dependencies.
- **Unified TypeScript Types:** Canonical entity types are defined in `packages/shared/src/types` and consumed by both Web and Mobile.
- **Server-Authoritative Pricing & Transactions:** All financial calculations (prices, taxes, security deposits) happen in server-side Edge Functions or PostgreSQL RPCs.
- **PostGIS Spatial Search:** Space discovery relies on spatial indexing (`GIST`) and `ST_DWithin` queries against coordinates stored as `geography(Point, 4326)`.

## 5. Authentication & Role-Based Access Control (Stage 2)

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant Web as React Web App (AuthContext)
    participant Auth as Supabase Auth Service
    participant DB as PostgreSQL (profiles & user_roles)

    User->>Web: Submit Email & Password (or Email OTP)
    Web->>Auth: supabase.auth.signInWithPassword()
    Auth-->>Web: JWT Bearer Token & User ID
    Note over Web: State change: SIGNED_IN
    par Fetch Verified User Data
        Web->>DB: SELECT * FROM profiles WHERE id = user.id
        DB-->>Web: Sanitized User Profile
    and Fetch Database-Backed Roles
        Web->>DB: SELECT role FROM user_roles WHERE user_id = user.id
        DB-->>Web: Array of Roles ['customer', 'host_individual']
    end
    Note over Web: Roles cached in React state strictly from DB
    Web-->>User: Route through RequireAuth / RequireRole
```

### Authorization Rules
- **No Client Privilege Inference:** The client application never assumes administrative or host privileges based on email domain or metadata. Privileges are checked strictly against rows in `public.user_roles`.
- **Route Protection Architecture:**
  - `RequireAuth`: Verifies active session; redirects unauthenticated guests to `/login` preserving target route.
  - `RequireRole`: Verifies that server-returned roles include target permission (`customer`, `host_individual`, `host_business`, `admin`). Unpermitted roles receive an explicit 403 access restricted view.
  - `PublicOnlyRoute`: Prevents already logged-in users from accessing authentication forms (`/login`, `/register`).

## 6. Customer Booking System Architecture (Stage 5)

Stage 5 connects the public marketplace and listing detail pages with a production-grade, concurrency-safe customer booking workflow.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Renter (Customer)
    participant ListingPage as Listing Detail Page (/listings/:id)
    participant BookingForm as BookingForm Component
    participant BookingService as bookingService
    participant Postgres as PostgreSQL RPC (create_booking_atomic)
    participant ConfPage as Booking Confirmation (/bookings/:id/confirmation)
    participant MyBookings as My Bookings Portal (/bookings)

    Customer->>ListingPage: Browse space details & pricing schedule
    ListingPage->>BookingForm: Render Interactive Booking Card
    Customer->>BookingForm: Select Start Date, End Date, Volume, Area, Notes
    BookingForm->>BookingService: checkListingAvailability(...)
    BookingService-->>BookingForm: Real-time Live Quote (base, deposit, GST, total)
    Customer->>BookingForm: Click "Request Booking Reservation"
    BookingForm->>BookingService: createBookingRequest(...)
    BookingService->>Postgres: SELECT * FROM create_booking_atomic(...)
    Note over Postgres: Pessimistic Row Lock (FOR UPDATE)<br/>Verify Host KYC verified<br/>Verify capacity & blackout dates<br/>Anti-Self-Booking check<br/>Compute integer paise pricing<br/>Insert bookings & booking_events
    Postgres-->>BookingService: Returns { booking_id, ref, total_paise, status='pending_host' }
    BookingService-->>BookingForm: Booking Created Successfully
    BookingForm->>ConfPage: Redirect to /bookings/:id/confirmation
    ConfPage-->>Customer: Display Booking Reference & Next Steps Checklist
    Customer->>MyBookings: Navigate to My Bookings to Track Status
```

### Key Customer Booking Invariants
1. **Pessimistic Concurrency Locking:** Concurrent booking requests for the same space serialize through `FOR UPDATE` on `public.listings`.
2. **Host KYC Prerequisite:** A space cannot accept customer bookings unless the host profile holds an approved `kyc_status = 'verified'` credential.
3. **Anti-Self-Booking:** Hosts are prohibited from reserving their own storage spaces.
4. **Authoritative Ledger Calculation:** All financial calculations (base rental, security deposit, platform fee, GST) execute in PostgreSQL with integer paise arithmetic.
5. **Deferred Payment Guarantee:** Razorpay payment capture is deferred for this milestone. Bookings initiate in `pending_host` state.
6. **Customer-Side Cancellation:** Renter can cancel eligible pending or future confirmed reservations via the `cancel_booking_customer` RPC. Direct client UPDATE manipulation of status or finances is strictly blocked at the database level.

## 7. Host Booking Management Architecture (Stage 6)

Stage 6 implements a production-grade host booking management experience allowing verified individual and commercial hosts to review customer booking requests, accept or decline bookings, manage listing calendar availability, and configure blackout periods.

```mermaid
sequenceDiagram
    autonumber
    actor Host as Listing Host
    participant HostDash as Host Bookings Dashboard (/host/bookings)
    participant DetailPage as Booking Request Detail (/host/bookings/:id)
    participant HostService as hostBookingService
    participant Postgres as PostgreSQL RPCs (accept_booking_host / reject_booking_host)
    participant AuditLog as booking_events (Audit Trail)

    Host->>HostDash: View Incoming Requests & Capacity Stats
    HostDash->>HostService: getHostBookings(filter)
    HostService-->>HostDash: Paginated requests list with renter info & amounts
    Host->>DetailPage: Select specific booking request to inspect
    DetailPage-->>Host: Display renter contact details, requested space, notes & pricing
    
    alt Host Accepts Booking
        Host->>DetailPage: Click "Accept Booking"
        DetailPage->>HostService: acceptBooking(bookingId)
        HostService->>Postgres: SELECT * FROM accept_booking_host(bookingId)
        Note over Postgres: Pessimistic Row Lock (FOR UPDATE OF b, l)<br/>Verify host owns listing (auth.uid())<br/>Verify host KYC status = 'verified'<br/>Verify booking is pending_host and not expired<br/>Verify capacity constraints & blackout blocks<br/>Set session flag & atomically UPDATE status = 'confirmed'
        Postgres->>AuditLog: INSERT booking_events (event_type = 'approved')
        Postgres-->>HostService: Returns { booking_id, new_status='confirmed', updated_at }
        HostService-->>DetailPage: Success: Reservation Confirmed
    else Host Rejects Booking
        Host->>DetailPage: Click "Decline Request" & Provide Reason
        DetailPage->>HostService: rejectBooking(bookingId, reason)
        HostService->>Postgres: SELECT * FROM reject_booking_host(bookingId, reason)
        Note over Postgres: Pessimistic Row Lock (FOR UPDATE OF b)<br/>Validate reason length >= 5 chars<br/>Verify host authorization<br/>Atomically UPDATE status = 'rejected', rejection_reason
        Postgres->>AuditLog: INSERT booking_events (event_type = 'rejected')
        Postgres-->>HostService: Returns { booking_id, new_status='rejected', updated_at }
        HostService-->>DetailPage: Success: Request Declined
    end
```

### Key Host Booking Invariants
1. **Pessimistic Dual Row Locking:** `accept_booking_host` locks both `bookings` and `listings` rows simultaneously (`FOR UPDATE OF b, l`) to serialize concurrent approval and booking actions.
2. **KYC Verification Guarantee:** Hosts cannot accept customer bookings unless their host profile remains in an approved `kyc_status = 'verified'` state.
3. **Non-Tamperable Privileged Transitions:** Database trigger `trigger_booking_tamper_guard` strictly rejects direct client REST updates modifying booking statuses or ledger financial totals without invoking authorized RPC procedures.
4. **Availability Conflict Protection:** Blackout blocks (`add_listing_availability_block`) cannot be applied over dates that overlap existing confirmed reservations. Confirmed customer reservations always take precedence.
5. **Privacy Isolation:** Host can only view customer contact details for bookings on spaces they own. Unrelated hosts and anonymous users are blocked by database RLS.

## 8. Inventory Management & Physical Handover Architecture (Stage 7)

Stage 7 bridges customer booking and host management with real-world custody handover of goods (receiving, storing, inspecting, and returning customer belongings).

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Booking Renter
    actor Host as Listing Host
    participant Web as React Web App
    participant InvService as inventoryService
    participant Postgres as PostgreSQL RPCs & Tables
    participant S3 as Storage Bucket (booking-inventory)
    participant AuditLog as handover_events (Append-Only)

    Customer->>Web: Navigate to /bookings/:id/inventory
    Web->>InvService: getOrCreateManifest(bookingId)
    InvService->>Postgres: SELECT * FROM get_or_create_inventory_manifest(bookingId)
    Postgres-->>Web: Manifest in 'draft' state
    
    Customer->>Web: Add items, quantities, condition, photos
    Web->>InvService: addInventoryItem(...)
    InvService->>Postgres: INSERT booking_inventory_items
    
    Customer->>Web: Click "Submit Manifest to Host"
    Web->>InvService: submitManifest(...)
    InvService->>Postgres: SELECT * FROM submit_inventory_manifest(bookingId)
    Note over Postgres: Verify item count > 0<br/>Transition status = 'submitted'<br/>Log handover_events ('inventory_submitted')
    
    Host->>Web: Navigate to /host/bookings/:id/inventory
    Host->>Web: Click "Start Physical Inspection"
    Web->>InvService: startHostInspection(bookingId)
    InvService->>Postgres: SELECT * FROM start_host_inspection(bookingId)
    Note over Postgres: Verify host KYC verified<br/>Transition status = 'under_inspection'
    
    loop For Each Item
        Host->>Web: Record observed quantity, condition, arrival photos
        Web->>InvService: recordItemInspection(...)
        InvService->>Postgres: SELECT * FROM record_item_inspection(...)
        Note over Postgres: Preserve declared values<br/>Record observed values<br/>If mismatch, insert into inventory_discrepancies
    end
    
    Host->>Web: Click "Complete Physical Inspection"
    Web->>InvService: completeHostInspection(...)
    InvService->>Postgres: SELECT * FROM complete_host_inspection(bookingId)
    Note over Postgres: Verify all items inspected<br/>Transition status = 'inspection_completed'
    
    Host->>Web: Click "Perform Physical Check-In" & Specify Unit (e.g. Bay 3)
    Web->>InvService: performCheckIn(...)
    InvService->>Postgres: SELECT * FROM perform_storage_check_in(...)
    Note over Postgres: Insert handover_records (check_in)<br/>Unique constraint check<br/>Set keepspace.authorized_transition = 'true'<br/>Atomically transition booking status = 'active'<br/>Atomically transition manifest = 'accepted_for_storage'<br/>Log booking_events ('activated') & handover_events
    
    Note over Customer,Host: Active Rental Period
    
    Host->>Web: Rental concludes: Click "Initiate Return Handover"
    Web->>InvService: initiateCheckOut(...)
    InvService->>Postgres: SELECT * FROM initiate_storage_check_out(...)
    Note over Postgres: Insert handover_records (check_out)<br/>Handover status = 'pending_customer_ack'
    
    Customer->>Web: Inspect returned belongings & click "Confirm Return"
    Web->>InvService: acknowledgeCheckOut(bookingId, notes, isDisputed=false)
    InvService->>Postgres: SELECT * FROM customer_acknowledge_checkout(...)
    Note over Postgres: Set keepspace.authorized_transition = 'true'<br/>Atomically transition booking status = 'completed'<br/>Log booking_events ('completed') & handover_events
```

### Key Inventory & Handover Invariants
1. **Dual Baseline Preservation:** Customer-declared values (`declared_quantity`, `declared_condition`, `declared_photos`) are stored in distinct columns and are never overwritten by host arrival inspections (`inspected_quantity`, `inspected_condition`, `inspected_photos`). Both values are permanently retained.
2. **Automated Discrepancy Tracking:** Any mismatch between declared and observed quantities or damaged/missing condition automatically creates an `inventory_discrepancies` record and logs a `discrepancy_reported` audit event.
3. **Atomic Handover & State Machine Coordination:**
   - Physical Check-In requires booking status `confirmed`, host KYC `verified`, and manifest inspection complete. Atomically updates booking to `active` and manifest to `accepted_for_storage`.
   - Unique constraint `CONSTRAINT unique_booking_handover_type UNIQUE (booking_id, handover_type)` guarantees duplicate check-in or check-out race conditions cannot occur.
   - Host return initiation marks physical release in `pending_customer_ack`. Booking transitions to `completed` strictly upon customer receipt confirmation.
4. **Append-Only Handover Audit Trail:** All custody events are written to `handover_events` with trigger `trigger_handover_events_immutable` preventing modifications or deletions (`P0009`).
5. **Private Evidence Vault:** All photos (inventory declaration, arrival inspection, check-in storage location, and return check-out) are stored in the private `booking-inventory` bucket protected by Supabase Storage RLS policies restricting access exclusively to the booking renter, listing host, and platform administrators.

