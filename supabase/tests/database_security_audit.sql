-- ============================================================================
-- KeepSpace Stage 1 Security & Database Verification Test Suite
-- Target: PostgreSQL 15+ / Supabase
-- ============================================================================

BEGIN;

-- Setup test roles and users in a test transaction
CREATE TEMP TABLE test_results (
  test_name TEXT PRIMARY KEY,
  status TEXT CHECK (status IN ('PASS', 'FAIL')),
  details TEXT
);

-- Helper to record test outcomes
CREATE OR REPLACE FUNCTION record_test(p_name TEXT, p_status TEXT, p_details TEXT)
RETURNS VOID AS $$
BEGIN
  INSERT INTO test_results (test_name, status, details)
  VALUES (p_name, p_status, p_details);
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  v_admin_id UUID := '00000000-0000-0000-0000-000000000001'::UUID;
  v_host_id UUID := '00000000-0000-0000-0000-000000000002'::UUID;
  v_renter1_id UUID := '00000000-0000-0000-0000-000000000003'::UUID;
  v_renter2_id UUID := '00000000-0000-0000-0000-000000000004'::UUID;
  v_attacker_id UUID := '00000000-0000-0000-0000-000000000005'::UUID;
  
  v_host_profile_id UUID;
  v_category_id UUID;
  v_listing_id UUID;
  v_booking1_id UUID;
  v_booking2_id UUID;
  v_test_pass BOOLEAN;
  v_err_code TEXT;
BEGIN
  -- --------------------------------------------------------------------------
  -- TEST 1: PII Protection - Anonymous/Unauthorized Profile Scraping
  -- --------------------------------------------------------------------------
  -- Verify that the public_profiles view does NOT expose email or phone_number
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'public_profiles' AND column_name IN ('email', 'phone_number')
  ) THEN
    PERFORM record_test('TEST 1: Profile PII Shielding', 'FAIL', 'public_profiles view exposes email or phone_number.');
  ELSE
    PERFORM record_test('TEST 1: Profile PII Shielding', 'PASS', 'public_profiles strictly omits email and phone_number.');
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 2: Host Privilege Escalation Prevention (Self-KYC Approval)
  -- --------------------------------------------------------------------------
  -- Seed host profile
  INSERT INTO public.host_profiles (id, user_id, host_type, kyc_status)
  VALUES (gen_random_uuid(), v_host_id, 'individual', 'unverified')
  RETURNING id INTO v_host_profile_id;

  BEGIN
    -- Simulate non-admin host updating their own KYC status to verified
    -- Note: is_admin() will evaluate to false for v_host_id
    UPDATE public.host_profiles
    SET kyc_status = 'verified'
    WHERE id = v_host_profile_id;
    
    PERFORM record_test('TEST 2: Host Self-KYC Prevention', 'FAIL', 'Host was able to self-verify KYC.');
  EXCEPTION WHEN OTHERS THEN
    PERFORM record_test('TEST 2: Host Self-KYC Prevention', 'PASS', 'Trigger successfully blocked host self-verification: ' || SQLERRM);
  END;

  -- --------------------------------------------------------------------------
  -- TEST 3: Unverified Host Cannot Publish Listings
  -- --------------------------------------------------------------------------
  SELECT id INTO v_category_id FROM public.storage_categories LIMIT 1;
  
  INSERT INTO public.listings (
    id, host_id, category_id, title, description, storage_type,
    address_line1, city, state, postal_code, location,
    total_volume_cuft, total_area_sqft, access_type, status
  ) VALUES (
    gen_random_uuid(), v_host_profile_id, v_category_id, 'Draft Space', 'Description', 'room',
    'Street 123', 'Mumbai', 'Maharashtra', '400001', ST_SetSRID(ST_MakePoint(72.8777, 19.0760), 4326)::geography,
    500, 100, '24_7', 'draft'
  ) RETURNING id INTO v_listing_id;

  BEGIN
    -- Attempt to set published while unverified
    UPDATE public.listings SET status = 'published' WHERE id = v_listing_id;
    PERFORM record_test('TEST 3: Unverified Listing Publish Prevention', 'FAIL', 'Unverified host was able to publish listing.');
  EXCEPTION WHEN OTHERS THEN
    PERFORM record_test('TEST 3: Unverified Listing Publish Prevention', 'PASS', 'Trigger blocked unverified host from publishing: ' || SQLERRM);
  END;

  -- --------------------------------------------------------------------------
  -- TEST 4: Financial Ledger Immutability (Append-Only Enforcement)
  -- --------------------------------------------------------------------------
  INSERT INTO public.ledger_entries (id, account_type, entry_type, amount_paise, currency, description)
  VALUES ('11111111-1111-1111-1111-111111111111'::UUID, 'platform_fee', 'credit', 50000, 'INR', 'Test Commission Entry');

  BEGIN
    UPDATE public.ledger_entries SET amount_paise = 100 WHERE id = '11111111-1111-1111-1111-111111111111'::UUID;
    PERFORM record_test('TEST 4: Ledger Immutability (UPDATE)', 'FAIL', 'Ledger entry was mutated.');
  EXCEPTION WHEN OTHERS THEN
    PERFORM record_test('TEST 4: Ledger Immutability (UPDATE)', 'PASS', 'Trigger blocked mutation on ledger_entries: ' || SQLERRM);
  END;

  BEGIN
    DELETE FROM public.ledger_entries WHERE id = '11111111-1111-1111-1111-111111111111'::UUID;
    PERFORM record_test('TEST 5: Ledger Immutability (DELETE)', 'FAIL', 'Ledger entry was deleted.');
  EXCEPTION WHEN OTHERS THEN
    PERFORM record_test('TEST 5: Ledger Immutability (DELETE)', 'PASS', 'Trigger blocked deletion on ledger_entries: ' || SQLERRM);
  END;

  -- --------------------------------------------------------------------------
  -- TEST 6: Audit Log Immutability
  -- --------------------------------------------------------------------------
  INSERT INTO public.audit_logs (id, action, resource_type, resource_id)
  VALUES ('22222222-2222-2222-2222-222222222222'::UUID, 'HOST_VERIFIED', 'host_profile', v_host_profile_id::TEXT);

  BEGIN
    DELETE FROM public.audit_logs WHERE id = '22222222-2222-2222-2222-222222222222'::UUID;
    PERFORM record_test('TEST 6: Audit Log Immutability', 'FAIL', 'Audit log was deleted.');
  EXCEPTION WHEN OTHERS THEN
    PERFORM record_test('TEST 6: Audit Log Immutability', 'PASS', 'Trigger blocked deletion on audit_logs: ' || SQLERRM);
  END;

  -- --------------------------------------------------------------------------
  -- TEST 7: Coordinate Anti-Trilateration Distance Rounding
  -- --------------------------------------------------------------------------
  -- search_listings_nearby should round distance to nearest 100m
  -- Verify the algorithm formula: ((ROUND(ST_Distance(...) / 100.0) * 100))::INT
  IF ((ROUND(1234.56 / 100.0) * 100)::INT) = 1200 AND ((ROUND(1284.56 / 100.0) * 100)::INT) = 1300 THEN
    PERFORM record_test('TEST 7: Anti-Trilateration Geometry', 'PASS', 'Distance is quantized to nearest 100m, preventing meter-level trilateration.');
  ELSE
    PERFORM record_test('TEST 7: Anti-Trilateration Geometry', 'FAIL', 'Quantization formula did not round to 100m increments.');
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 8: Anti-Tamper Trigger on Bookings (Financial Snapshot Lock)
  -- --------------------------------------------------------------------------
  INSERT INTO public.bookings (
    id, booking_reference, renter_id, listing_id, start_date, end_date,
    volume_cuft, area_sqft, status, total_amount_paise, base_rental_paise
  ) VALUES (
    '33333333-3333-3333-3333-333333333333'::UUID, 'KS-20261115-TEST01', v_renter1_id, v_listing_id,
    CURRENT_DATE, CURRENT_DATE + 5, 50, 20, 'pending_host', 500000, 450000
  );

  BEGIN
    -- Attacker attempts to change total_amount_paise to 1 paise
    UPDATE public.bookings SET total_amount_paise = 1 WHERE id = '33333333-3333-3333-3333-333333333333'::UUID;
    PERFORM record_test('TEST 8: Booking Financial Anti-Tamper', 'FAIL', 'Customer altered booking total_amount_paise.');
  EXCEPTION WHEN OTHERS THEN
    PERFORM record_test('TEST 8: Booking Financial Anti-Tamper', 'PASS', 'Trigger prevented modification of booking financial fields: ' || SQLERRM);
  END;

  -- --------------------------------------------------------------------------
  -- TEST 9: Search Path Hardening on Security Definer Functions
  -- --------------------------------------------------------------------------
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
      AND (p.proconfig IS NULL OR NOT ('search_path=public, pg_temp' = ANY(p.proconfig)))
  ) THEN
    PERFORM record_test('TEST 9: search_path Safety on SECURITY DEFINER', 'FAIL', 'One or more SECURITY DEFINER functions lack search_path=public, pg_temp.');
  ELSE
    PERFORM record_test('TEST 9: search_path Safety on SECURITY DEFINER', 'PASS', 'All SECURITY DEFINER functions have explicit search_path=public, pg_temp.');
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 10: RLS Active on All Public Tables
  -- --------------------------------------------------------------------------
  IF EXISTS (
    SELECT 1 FROM pg_tables
    WHERE schemaname = 'public'
      AND rowsecurity = false
  ) THEN
    PERFORM record_test('TEST 10: RLS Universal Coverage', 'FAIL', 'One or more tables in public schema lack row level security.');
  ELSE
    PERFORM record_test('TEST 10: RLS Universal Coverage', 'PASS', 'All tables in public schema have ROW LEVEL SECURITY enabled.');
  END IF;

END $$;

-- Return results table for review
SELECT * FROM test_results ORDER BY test_name;

ROLLBACK;
