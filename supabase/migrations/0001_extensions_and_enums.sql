-- 0001_extensions_and_enums.sql
-- Rythu Sahayam (రైతు సహాయం) — Extensions & Canonical Enum Types

-- Ensure standard UUID and cryptographic helpers are available.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Government jurisdiction level for a scheme
DO $$ BEGIN
  CREATE TYPE public.government_type AS ENUM (
    'central',
    'state',
    'joint'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Current application intake lifecycle state
DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM (
    'applications_open',
    'upcoming',
    'applications_closed',
    'continuous',
    'temporarily_suspended',
    'availability_unknown',
    'verification_required'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Verification confidence state against official primary sources
DO $$ BEGIN
  CREATE TYPE public.verification_status AS ENUM (
    'unverified',
    'pending_review',
    'verified',
    'outdated'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Editorial publication state
DO $$ BEGIN
  CREATE TYPE public.publication_status AS ENUM (
    'draft',
    'published',
    'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 5. Multilingual translation review workflow state
DO $$ BEGIN
  CREATE TYPE public.translation_status AS ENUM (
    'draft',
    'awaiting_review',
    'reviewed',
    'verified'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 6. Supported UI and scheme content language codes
DO $$ BEGIN
  CREATE TYPE public.language_code AS ENUM (
    'en',
    'te',
    'hi'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 7. Database-backed authorization roles (guest/anon is unauthenticated, not stored in user_roles)
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM (
    'farmer',
    'scheme_editor',
    'admin',
    'super_admin'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 8. Account lifecycle status (managed via audited admin/edge actions, never self-escalated)
DO $$ BEGIN
  CREATE TYPE public.account_status AS ENUM (
    'active',
    'suspended',
    'pending_deletion'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 9. Review status for intelligence-detected changes and pending admin queue items
DO $$ BEGIN
  CREATE TYPE public.update_review_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'needs_verification'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 10. Sync / intelligence pipeline execution status
DO $$ BEGIN
  CREATE TYPE public.job_status AS ENUM (
    'running',
    'succeeded',
    'partial',
    'failed'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
