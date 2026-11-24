-- ============================================================================
-- KeepSpace Demo Data Seeder — Realistic Bengaluru Storage Listings
-- Environment: Development & Testing strictly. Never run on production.
-- ============================================================================

DO $$
BEGIN
  -- Safety check: ensure PostGIS extension is available for geometry
  CREATE EXTENSION IF NOT EXISTS postgis;
END $$;

-- 1. Insert Demo Storage Categories (Idempotent)
INSERT INTO public.storage_categories (id, name, slug, description, icon, display_order, is_active)
VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Self Storage Units', 'self-storage', 'Safe & flexible personal and commercial storage units', 'Package', 1, true),
  ('c0000000-0000-4000-8000-000000000002', 'Garage Storage', 'garage-storage', 'Park & store with peace of mind in secured garages', 'Car', 2, true),
  ('c0000000-0000-4000-8000-000000000003', 'Warehouse Storage', 'warehouse-storage', 'Store bulk goods and inventory in verified warehouses', 'Warehouse', 3, true),
  ('c0000000-0000-4000-8000-000000000004', 'Private Rooms', 'private-rooms', 'Secure private rooms for your household and personal needs', 'DoorOpen', 4, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- 2. Insert Demo Auth Users & Profiles (Idempotent)
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'demo-host-priya@keepspace.local',
    '$2a$10$demoHashedPasswordKeepSpace2026SecurePlaceHolder',
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Priya Sharma"}',
    NOW(),
    NOW()
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'demo-host-ramesh@keepspace.local',
    '$2a$10$demoHashedPasswordKeepSpace2026SecurePlaceHolder',
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Ramesh Kumar"}',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  updated_at = NOW();

INSERT INTO public.profiles (id, email, full_name, is_verified, bio, created_at, updated_at)
VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'demo-host-priya@keepspace.local',
    'Priya Sharma',
    true,
    'Verified KeepSpace partner managing secure personal and commercial storage facilities across Bengaluru East & Central.',
    NOW(),
    NOW()
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    'demo-host-ramesh@keepspace.local',
    'Ramesh Kumar',
    true,
    'Long-time South & North Bengaluru property host providing gated garages, inventory bays, and spare private rooms.',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  is_verified = EXCLUDED.is_verified,
  bio = EXCLUDED.bio,
  updated_at = NOW();

-- 3. Provision Host Roles (Idempotent)
INSERT INTO public.user_roles (user_id, role)
VALUES
  ('a0000000-0000-4000-8000-000000000001', 'host_business'),
  ('a0000000-0000-4000-8000-000000000002', 'host_individual')
ON CONFLICT (user_id, role) DO NOTHING;

-- 4. Provision Verified Host Profiles (Idempotent, satisfies KYC trigger)
INSERT INTO public.host_profiles (id, user_id, host_type, kyc_status, rating_average, total_reviews, bank_account_added, verified_at, created_at, updated_at)
VALUES
  (
    'h0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    'commercial',
    'verified',
    4.90,
    28,
    true,
    NOW(),
    NOW(),
    NOW()
  ),
  (
    'h0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'individual',
    'verified',
    4.80,
    42,
    true,
    NOW(),
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  kyc_status = 'verified',
  rating_average = EXCLUDED.rating_average,
  total_reviews = EXCLUDED.total_reviews,
  updated_at = NOW();

-- 5. Insert 12 Realistic Bengaluru Storage Listings (Idempotent)
INSERT INTO public.listings (
  id, host_id, category_id, title, description, storage_type, status,
  address_line1, address_line2, city, state, postal_code, country,
  location, approx_latitude, approx_longitude,
  total_volume_cuft, total_area_sqft, ceiling_height_ft,
  access_type, security_features, is_featured, published_at, created_at, updated_at
)
VALUES
  -- 1. Secure Box Storage Unit — Whitefield — ₹1,499/month
  (
    'd0000000-0000-4000-8000-000000000001',
    'h0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    'Secure Box Storage Unit',
    'Clean and dry lockable personal box storage unit in Whitefield tech corridor. Ideal for luggage, boxed household goods, seasonal decor, and sports equipment. Monitored 24/7 with CCTV and digital access control.',
    'commercial_unit',
    'published',
    'ITPL Main Road',
    'Prestige Shantiniketan Commercial Block',
    'Bengaluru',
    'Karnataka',
    '560066',
    'IN',
    ST_SetSRID(ST_MakePoint(77.7338, 12.9860), 4326)::geography,
    12.9860,
    77.7338,
    360.00,
    45.00,
    8.00,
    '24_7',
    ARRAY['24/7 CCTV', 'Gated Access', 'Fire Extinguisher', 'Biometric Entry', 'Moisture Proof'],
    true,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 2. Spacious Garage Storage — HSR Layout — ₹2,500/month
  (
    'd0000000-0000-4000-8000-000000000002',
    'h0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000002',
    'Spacious Garage Storage',
    'Large enclosed ground-floor garage in prime HSR Layout Sector 2. Perfect for motorcycle storage, tools, machinery, furniture overflow, or automotive spare parts. Direct ground-level vehicular ramp access.',
    'garage',
    'published',
    '27th Main, Sector 2',
    'Near HSR Club',
    'Bengaluru',
    'Karnataka',
    '560102',
    'IN',
    ST_SetSRID(ST_MakePoint(77.6446, 12.9121), 4326)::geography,
    12.9121,
    77.6446,
    1440.00,
    160.00,
    9.00,
    '24_7',
    ARRAY['Roll-up Steel Shutter', '24/7 CCTV', 'Flood Protected', 'Dedicated Driveway'],
    true,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 3. Business Inventory Warehouse — Electronic City — ₹8,500/month
  (
    'd0000000-0000-4000-8000-000000000003',
    'h0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000003',
    'Business Inventory Warehouse',
    'Commercial grade mini-warehouse bay suited for e-commerce inventory, retail stock, and distribution pallets in Electronic City Phase 1. Wide truck bay access, loading equipment on site, and round-the-clock physical security.',
    'warehouse',
    'published',
    'Phase 1, Hosur Road',
    'Near Wipro Gate 5',
    'Bengaluru',
    'Karnataka',
    '560100',
    'IN',
    ST_SetSRID(ST_MakePoint(77.6602, 12.8452), 4326)::geography,
    12.8452,
    77.6602,
    7200.00,
    600.00,
    12.00,
    'business_hours',
    ARRAY['Security Guard On-Site', 'Loading Dock', 'Forklift Available', '24/7 CCTV', 'Sprinkler System'],
    true,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 4. Luggage Storage Room — Indiranagar — ₹799/month
  (
    'd0000000-0000-4000-8000-000000000004',
    'h0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000004',
    'Luggage Storage Room',
    'Secure, dry spare private storage room in Indiranagar near 100 Feet Road. Convenient temporary lockup for suitcases, student travel luggage, books, and wardrobe trunks between relocations.',
    'room',
    'published',
    '12th Main, 100 Feet Road',
    'HAL 2nd Stage',
    'Bengaluru',
    'Karnataka',
    '560038',
    'IN',
    ST_SetSRID(ST_MakePoint(77.6408, 12.9784), 4326)::geography,
    12.9784,
    77.6408,
    270.00,
    30.00,
    9.00,
    'appointment_only',
    ARRAY['Keyed Door Lock', 'CCTV in Common Areas', 'Smoke Detector', 'Host Assisted Entry'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 5. Furniture Storage Space — Sarjapur Road — ₹1,999/month
  (
    'd0000000-0000-4000-8000-000000000005',
    'h0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    'Furniture Storage Space',
    'Dedicated furniture storage bay along Sarjapur Road. Ideal for storing 1BHK/2BHK home furniture during home renovation or travel: sofas, dining tables, mattresses, and appliances protected with moisture barriers.',
    'commercial_unit',
    'published',
    'Carmelaram Junction',
    'Sarjapur Main Road',
    'Bengaluru',
    'Karnataka',
    '560035',
    'IN',
    ST_SetSRID(ST_MakePoint(77.6974, 12.9105), 4326)::geography,
    12.9105,
    77.6974,
    720.00,
    80.00,
    9.00,
    '24_7',
    ARRAY['Pest Controlled', 'Climate Controlled', 'Gated Facility', '24/7 CCTV'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 6. Bike & Equipment Garage — Marathahalli — ₹1,200/month
  (
    'd0000000-0000-4000-8000-000000000006',
    'h0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000002',
    'Bike & Equipment Garage',
    'Covered, lockable garage compartment near Marathahalli bridge. Designed for long-term two-wheeler parking, bicycles, sports gear, camping kits, and hardware maintenance items.',
    'garage',
    'published',
    'Outer Ring Road',
    'Near Kalamandir Flyover',
    'Bengaluru',
    'Karnataka',
    '560037',
    'IN',
    ST_SetSRID(ST_MakePoint(77.7011, 12.9569), 4326)::geography,
    12.9569,
    77.7011,
    630.00,
    70.00,
    9.00,
    '24_7',
    ARRAY['Lockable Roller Shutter', 'Well-Lit Premise', 'Security Patrol', 'Paved Approach'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 7. Climate-Safe Storage — Koramangala — ₹3,499/month
  (
    'd0000000-0000-4000-8000-000000000007',
    'h0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    'Climate-Safe Storage',
    'Premium climate-controlled storage unit in Koramangala 4th Block. Humidity and temperature regulated for sensitive items including musical instruments, designer clothing, electronics, paintings, and legal archives.',
    'commercial_unit',
    'published',
    '4th Block, 80 Feet Road',
    'Near Sony World Signal',
    'Bengaluru',
    'Karnataka',
    '560034',
    'IN',
    ST_SetSRID(ST_MakePoint(77.6266, 12.9345), 4326)::geography,
    12.9345,
    77.6266,
    900.00,
    100.00,
    9.00,
    '24_7',
    ARRAY['Dehumidifier', 'Temperature Monitored', '24/7 CCTV', 'Smart Lock Pin Access', 'Fire Suppression'],
    true,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 8. Mini Warehouse for Stock — Hebbal — ₹6,000/month
  (
    'd0000000-0000-4000-8000-000000000008',
    'h0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000003',
    'Mini Warehouse for Stock',
    'Conveniently situated mini warehouse facility near Hebbal flyover with easy direct connectivity to airport corridor. Suited for FMCG distributors, event staging equipment, and small-business excess inventory.',
    'warehouse',
    'published',
    'Bellary Road',
    'Near Hebbal Lake Park',
    'Bengaluru',
    'Karnataka',
    '560024',
    'IN',
    ST_SetSRID(ST_MakePoint(77.5970, 13.0358), 4326)::geography,
    13.0358,
    77.5970,
    4800.00,
    400.00,
    12.00,
    'business_hours',
    ARRAY['Gated Industrial Compound', '24/7 Guard', 'Heavy Vehicle Access', 'High Bay Lighting', 'CCTV'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 9. Household Storage Room — JP Nagar — ₹999/month
  (
    'd0000000-0000-4000-8000-000000000009',
    'h0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000004',
    'Household Storage Room',
    'Quiet, dust-free spare private storage room inside a gated residential layout in JP Nagar 6th Phase. Suitable for home goods, boxed kitchenware, study books, winter apparel, and family memorabilia.',
    'room',
    'published',
    '15th Cross, 6th Phase',
    'Outer Ring Road Enclave',
    'Bengaluru',
    'Karnataka',
    '560078',
    'IN',
    ST_SetSRID(ST_MakePoint(77.5857, 12.9063), 4326)::geography,
    12.9063,
    77.5857,
    450.00,
    50.00,
    9.00,
    'appointment_only',
    ARRAY['Independent Key', 'Residential Gated Community', 'Dry Flooring', 'CCTV Surveillance'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 10. Large Storage Unit — Yelahanka — ₹2,999/month
  (
    'd0000000-0000-4000-8000-000000000010',
    'h0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    'Large Storage Unit',
    'Expansive self-storage lockup unit in Yelahanka New Town. Perfect for households relocating to North Bengaluru, multi-room furniture packs, home office equipment, and bulky appliances.',
    'commercial_unit',
    'published',
    'Major Sandeep Unnikrishnan Road',
    'Yelahanka New Town',
    'Bengaluru',
    'Karnataka',
    '560064',
    'IN',
    ST_SetSRID(ST_MakePoint(77.5963, 13.1007), 4326)::geography,
    13.1007,
    77.5963,
    1080.00,
    120.00,
    9.00,
    '24_7',
    ARRAY['24/7 Monitored Access', 'Fire Alarms', 'Perimeter Fencing', 'Heavy Duty Shutter'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 11. Commercial Goods Storage — Whitefield — ₹5,500/month
  (
    'd0000000-0000-4000-8000-000000000011',
    'h0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000003',
    'Commercial Goods Storage',
    'Secure commercial warehouse space situated in Whitefield EPIP zone. Built for hardware vendors, corporate event supplies, packaging materials, and dry commercial inventory.',
    'warehouse',
    'published',
    'Export Promotion Industrial Park (EPIP) Zone',
    'Near ITPL',
    'Bengaluru',
    'Karnataka',
    '560066',
    'IN',
    ST_SetSRID(ST_MakePoint(77.7212, 12.9784), 4326)::geography,
    12.9784,
    77.7212,
    3850.00,
    350.00,
    11.00,
    'business_hours',
    ARRAY['CCTV 360', 'Industrial Power Backup', 'Loading Bay', 'On-site Supervisor'],
    false,
    NOW(),
    NOW(),
    NOW()
  ),
  -- 12. Compact Garage Unit — HSR Layout — ₹1,499/month
  (
    'd0000000-0000-4000-8000-000000000012',
    'h0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000002',
    'Compact Garage Unit',
    'Compact and budget-friendly garage lockup in HSR Layout Sector 1. Clean, sheltered storage for bicycles, automotive spare sets, hobby tools, and outdoor recreation gear.',
    'garage',
    'published',
    '19th Main, Sector 1',
    'Near Agara Lake Road',
    'Bengaluru',
    'Karnataka',
    '560102',
    'IN',
    ST_SetSRID(ST_MakePoint(77.6512, 12.9165), 4326)::geography,
    12.9165,
    77.6512,
    765.00,
    85.00,
    9.00,
    '24_7',
    ARRAY['Private Key Lock', 'CCTV Covered Street', 'Clean Cement Flooring', 'Easy Car Drive-In'],
    false,
    NOW(),
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  storage_type = EXCLUDED.storage_type,
  status = EXCLUDED.status,
  total_volume_cuft = EXCLUDED.total_volume_cuft,
  total_area_sqft = EXCLUDED.total_area_sqft,
  security_features = EXCLUDED.security_features,
  updated_at = NOW();

-- 6. Insert Listing Rates in Minor Units (paise) (Idempotent)
INSERT INTO public.listing_rates (id, listing_id, daily_rate_paise, monthly_rate_paise, security_deposit_paise, minimum_duration_days, currency, created_at, updated_at)
VALUES
  ('r0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 6000, 149900, 200000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002', 10000, 250000, 300000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000003', 35000, 850000, 1200000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000004', 3500, 79900, 100000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000005', 8000, 199900, 250000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000006', 5000, 120000, 150000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000007', 14000, 349900, 400000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000008', 25000, 600000, 800000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000009', 'd0000000-0000-4000-8000-000000000009', 4000, 99900, 150000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-000000000010', 12000, 299900, 400000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000011', 22000, 550000, 700000, 1, 'INR', NOW(), NOW()),
  ('r0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-000000000012', 6000, 149900, 200000, 1, 'INR', NOW(), NOW())
ON CONFLICT (listing_id) DO UPDATE SET
  daily_rate_paise = EXCLUDED.daily_rate_paise,
  monthly_rate_paise = EXCLUDED.monthly_rate_paise,
  security_deposit_paise = EXCLUDED.security_deposit_paise,
  updated_at = NOW();

-- 7. Insert Listing Images with Local Assets (Idempotent)
INSERT INTO public.listing_images (id, listing_id, image_url, storage_path, display_order, is_cover, file_size_bytes, mime_type, created_at)
VALUES
  ('i0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', '/images/card-self-storage.jpg', 'public/images/card-self-storage.jpg', 0, true, 523786, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002', '/images/card-garage.jpg', 'public/images/card-garage.jpg', 0, true, 550442, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000003', '/images/card-warehouse.jpg', 'public/images/card-warehouse.jpg', 0, true, 529128, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000004', '/images/card-private-room.jpg', 'public/images/card-private-room.jpg', 0, true, 545723, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000005', '/images/card-self-storage.jpg', 'public/images/card-self-storage.jpg', 0, true, 523786, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000006', '/images/card-garage.jpg', 'public/images/card-garage.jpg', 0, true, 550442, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000007', '/images/card-self-storage.jpg', 'public/images/card-self-storage.jpg', 0, true, 523786, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000008', '/images/card-warehouse.jpg', 'public/images/card-warehouse.jpg', 0, true, 529128, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000009', 'd0000000-0000-4000-8000-000000000009', '/images/card-private-room.jpg', 'public/images/card-private-room.jpg', 0, true, 545723, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-000000000010', '/images/card-self-storage.jpg', 'public/images/card-self-storage.jpg', 0, true, 523786, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000011', '/images/card-warehouse.jpg', 'public/images/card-warehouse.jpg', 0, true, 529128, 'image/jpeg', NOW()),
  ('i0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-000000000012', '/images/card-garage.jpg', 'public/images/card-garage.jpg', 0, true, 550442, 'image/jpeg', NOW())
ON CONFLICT (id) DO UPDATE SET
  image_url = EXCLUDED.image_url,
  storage_path = EXCLUDED.storage_path;
