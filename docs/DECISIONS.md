# KeepSpace Architectural Decision Records (ADRs)

## ADR-001: Pessimistic Concurrency Locking for Host Booking Management

- **Date:** 2026-11-17
- **Status:** Accepted
- **Context:**
  In a physical storage marketplace, capacity is strictly physical and finite (cubic feet and square feet). When multiple customer booking requests exist for overlapping date intervals, or when two host sessions attempt concurrent accept and reject operations, race conditions could cause capacity overcommitment or inconsistent state transitions.
- **Decision:**
  Use PostgreSQL pessimistic row locks (`FOR UPDATE OF b, l`) locking both the target booking row and listing row within the `accept_booking_host` stored procedure. Re-evaluate real-time capacity and host calendar blackout blocks inside the serialized transaction before transitioning status to `confirmed`.
- **Consequences:**
  - **Positive:** Mathematically prevents overbooking and conflicting concurrent updates. Guarantees ACID transaction semantics.
  - **Trade-off:** Row lock holds until transaction commit; transaction duration is kept minimal (< 5ms) by keeping queries index-optimized.

---

## ADR-002: Session-Flag Database Anti-Tamper Guard for Status & Financial Immutability

- **Date:** 2026-11-17
- **Status:** Accepted
- **Context:**
  Supabase provides auto-generated REST APIs over PostgreSQL tables with Row Level Security. While RLS controls row-level SELECT/UPDATE permissions, column-level security or lifecycle state machine rules can be bypassed if a client issues a direct `PATCH /rest/v1/bookings` setting `status: 'confirmed'` or changing financial fields (`total_amount_paise`, etc.).
- **Decision:**
  Implement a database `BEFORE UPDATE` trigger (`check_booking_tamper_guard`) on `public.bookings`. Direct client-side updates attempting to change `status`, financial columns, `renter_id`, or `listing_id` are rejected immediately with exceptions `P0018`, `P0019`, and `P0033`. Legitimate transitions are only permitted when executed within authorized `SECURITY DEFINER` stored procedures (`accept_booking_host`, `reject_booking_host`, `cancel_booking_customer`) that set the transaction-local session setting `keepspace.authorized_transition = 'true'`.
- **Consequences:**
  - **Positive:** Complete server-authoritative control over the booking lifecycle. Zero trust placed in frontend assertions.
  - **Trade-off:** Any future state transition procedure must explicitly execute `PERFORM set_config('keepspace.authorized_transition', 'true', true);`.

---

## ADR-003: Conflict Invariance for Host Calendar Blackout Blocks

- **Date:** 2026-11-17
- **Status:** Accepted
- **Context:**
  Hosts need to block dates for maintenance or personal use (`listing_availability_blocks`). However, if a host marks a date range unavailable after a customer has already booked and had their reservation confirmed, silently cancelling or ignoring the confirmed booking would violate platform guarantees.
- **Decision:**
  Enforce strict conflict validation in the `add_listing_availability_block` RPC. If any confirmed or active reservation overlaps the requested blackout window, the RPC immediately aborts with exception `P0032` (`CONFLICTS_WITH_CONFIRMED_BOOKINGS`), identifying the number of conflicting reservations and reference code. Confirmed bookings always take precedence.
- **Consequences:**
  - **Positive:** Confirmed customer bookings cannot be silently invalidated by subsequent calendar blackout blocks.
  - **Trade-off:** Hosts must resolve or wait out existing confirmed reservations before scheduling structural maintenance blocks over those dates.

---

## ADR-004: Dual Baseline Evidence Preservation & Physical Handover State Machine

- **Date:** 2026-11-17
- **Status:** Accepted
- **Context:**
  Physical custody handover of belongings between customers and hosts is inherently vulnerable to disputes regarding pre-existing damage, transit damage, and item quantity discrepancies. In traditional platforms, updating an inventory item to reflect arrival inspection often overwrites what the customer originally declared, destroying the baseline evidence needed for insurance or dispute resolution. Furthermore, allowing hosts to unilaterally mark bookings completed upon item return without customer acknowledgement risks unaddressed missing or damaged goods claims.
- **Decision:**
  1. **Dual Baseline Preservation:** The `booking_inventory_items` schema explicitly separates customer-declared attributes (`declared_quantity`, `declared_condition`, `declared_photos`) from host-inspected attributes (`inspected_quantity`, `inspected_condition`, `inspected_photos`) and return attributes (`returned_quantity`, `returned_condition`, `return_photos`). Host arrival inspections never overwrite customer declarations.
  2. **Automated Discrepancy Ledger:** Any mismatch between declared and inspected quantities or conditions triggers an atomic insert into the dedicated `inventory_discrepancies` table with supporting evidence photographs and notes, preserving both viewpoints.
  3. **Atomic Check-In & Handover Prerequisites:** Check-in requires booking status `confirmed`, host KYC status `verified`, and an inventory manifest in `inspection_completed`. The check-in RPC atomically assigns the storage location reference, sets the transaction-local `keepspace.authorized_transition = 'true'`, records the `check_in` record, transitions the booking status to `active`, and sets the manifest status to `accepted_for_storage`. Duplicate check-in is strictly prevented via a database unique constraint `CONSTRAINT unique_booking_handover_type UNIQUE (booking_id, handover_type)`.
  4. **Customer-Confirmed Check-Out:** Host item return initiation records physical release in `pending_customer_ack`. The booking transitions to `completed` only when the customer acknowledges receipt. If the customer reports damage or missing items, the booking remains in dispute resolution and the manifest transitions to `disputed`.
  5. **Strictly Private Evidence Vault:** Storage bucket `booking-inventory` is non-public with RLS scoped strictly to booking parties (`renter_id`, listing `host_user_id`) and platform admins using the folder path `{booking_id}/{user_id}/...`.
- **Consequences:**
  - **Positive:** Guaranteed evidence preservation for dispute resolution and insurance; prevents unilateral completion and duplicate check-in race conditions.
  - **Trade-off:** Requires customer participation in return handover acknowledgment (or timeout-based administrative mediation).

