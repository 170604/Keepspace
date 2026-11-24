-- Migration: 20261112000000_enable_postgis.sql
-- Description: Enable PostGIS extension for KeepSpace geospatial storage queries
-- Target Platform: PostgreSQL 15+ / Supabase

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
