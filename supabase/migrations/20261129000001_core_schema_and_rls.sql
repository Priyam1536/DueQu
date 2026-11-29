-- ============================================================================
-- DueQu Cloud Migration — Phase 2, Migration 001
-- Core Schema, Constraints, Indexes, and Row Level Security (RLS)
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES (Safe Upgrade of Existing Production Table)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  avatar_url TEXT,
  full_name TEXT,
  country TEXT NOT NULL DEFAULT 'India',
  country_code CHAR(2) NOT NULL DEFAULT 'IN',
  default_currency CHAR(3) NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Upgrade existing production profiles table without dropping or renaming columns
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT 'India';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country_code CHAR(2) NOT NULL DEFAULT 'IN';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS default_currency CHAR(3) NOT NULL DEFAULT 'INR';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_profiles_default_currency_len'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_default_currency_len
      CHECK (char_length(default_currency) = 3);
  END IF;
END $$;

-- Backfill full_name from existing name without overwriting populated full_name
UPDATE public.profiles
SET full_name = name
WHERE (full_name IS NULL OR btrim(full_name) = '')
  AND name IS NOT NULL
  AND btrim(name) != '';

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

-- Verify existing profiles policies by USING / WITH CHECK expressions;
-- fail loudly if an existing policy is misconfigured, and create only if missing.
DO $$
DECLARE
  v_pol RECORD;
  v_has_select BOOLEAN := false;
  v_has_insert BOOLEAN := false;
  v_has_update BOOLEAN := false;
  v_qual TEXT;
  v_check TEXT;
  v_valid_exprs TEXT[] := ARRAY['(auth.uid()=id)', 'auth.uid()=id', '(id=auth.uid())', 'id=auth.uid()'];
BEGIN
  FOR v_pol IN
    SELECT policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    v_qual := regexp_replace(COALESCE(v_pol.qual, ''), '\s+', '', 'g');
    v_check := regexp_replace(COALESCE(v_pol.with_check, ''), '\s+', '', 'g');

    IF v_pol.cmd IN ('SELECT', 'ALL') THEN
      IF NOT (v_qual = ANY(v_valid_exprs)) THEN
        RAISE EXCEPTION 'Unsafe existing SELECT policy "%" on public.profiles: USING = "%"', v_pol.policyname, v_pol.qual;
      END IF;
      v_has_select := true;
    END IF;

    IF v_pol.cmd IN ('INSERT', 'ALL') THEN
      IF NOT (v_check = ANY(v_valid_exprs)) THEN
        RAISE EXCEPTION 'Unsafe existing INSERT policy "%" on public.profiles: WITH CHECK = "%"', v_pol.policyname, v_pol.with_check;
      END IF;
      v_has_insert := true;
    END IF;

    IF v_pol.cmd IN ('UPDATE', 'ALL') THEN
      IF NOT (v_qual = ANY(v_valid_exprs)) OR NOT (v_check = ANY(v_valid_exprs)) THEN
        RAISE EXCEPTION 'Unsafe existing UPDATE policy "%" on public.profiles: USING = "%", WITH CHECK = "%"', v_pol.policyname, v_pol.qual, v_pol.with_check;
      END IF;
      v_has_update := true;
    END IF;
  END LOOP;

  IF NOT v_has_select THEN
    CREATE POLICY "Users can view their own profile" ON public.profiles
      FOR SELECT TO authenticated
      USING (auth.uid() = id);
  END IF;

  IF NOT v_has_insert THEN
    CREATE POLICY "Users can insert their own profile" ON public.profiles
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT v_has_update THEN
    CREATE POLICY "Users can update their own profile" ON public.profiles
      FOR UPDATE TO authenticated
      USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- ============================================================================
-- 2. LIFE ITEMS (Core Entity)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.life_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('subscription', 'warranty', 'bill', 'insurance', 'document')),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  category TEXT,
  notes TEXT,
  lifecycle_status TEXT NOT NULL DEFAULT 'active' CHECK (lifecycle_status IN ('active', 'paused', 'cancelled', 'archived')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  brand_name TEXT,
  brand_domain TEXT,
  brand_logo_url TEXT,
  brand_source TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT uq_life_items_id_user UNIQUE (id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_life_items_user_active
  ON public.life_items (user_id, is_deleted, is_archived);

CREATE TRIGGER trg_life_items_updated_at
  BEFORE UPDATE ON public.life_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.life_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_items FORCE ROW LEVEL SECURITY;

CREATE POLICY life_items_select_own ON public.life_items
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY life_items_insert_own ON public.life_items
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY life_items_update_own ON public.life_items
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY life_items_delete_own ON public.life_items
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 3. EXTENSION TABLES (Composite FK enforces same-user ownership)
-- ============================================================================

-- 3a. Subscriptions
CREATE TABLE IF NOT EXISTS public.item_subscriptions (
  item_id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  provider TEXT,
  plan_name TEXT,
  price_minor BIGINT CHECK (price_minor IS NULL OR (price_minor > 0 AND price_minor <= 1000000000000)),
  currency CHAR(3) DEFAULT 'INR' CHECK (currency IS NULL OR char_length(currency) = 3),
  billing_frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_frequency IN ('one_time', 'monthly', 'quarterly', 'yearly')),
  trial_end_date DATE,
  auto_renew BOOLEAN NOT NULL DEFAULT true,
  cancellation_url TEXT,
  notes TEXT,
  CONSTRAINT fk_sub_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE public.item_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_subscriptions FORCE ROW LEVEL SECURITY;

CREATE POLICY item_subscriptions_all_own ON public.item_subscriptions
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3b. Warranties
CREATE TABLE IF NOT EXISTS public.item_warranties (
  item_id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  product_name TEXT,
  manufacturer TEXT,
  retailer TEXT,
  purchase_date DATE NOT NULL,
  purchase_price_minor BIGINT CHECK (purchase_price_minor IS NULL OR (purchase_price_minor >= 0 AND purchase_price_minor <= 1000000000000)),
  currency CHAR(3) DEFAULT 'INR' CHECK (currency IS NULL OR char_length(currency) = 3),
  coverage_duration_months INTEGER NOT NULL CHECK (coverage_duration_months > 0),
  expiry_date DATE NOT NULL,
  invoice_reference TEXT,
  serial_number TEXT,
  notes TEXT,
  CONSTRAINT fk_warranty_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE public.item_warranties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_warranties FORCE ROW LEVEL SECURITY;

CREATE POLICY item_warranties_all_own ON public.item_warranties
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3c. Bills
CREATE TABLE IF NOT EXISTS public.item_bills (
  item_id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  biller_name TEXT,
  bill_type TEXT NOT NULL CHECK (bill_type IN ('utility', 'credit_card', 'rent', 'medical', 'tax', 'emi', 'other')),
  amount_minor BIGINT CHECK (amount_minor IS NULL OR (amount_minor > 0 AND amount_minor <= 1000000000000)),
  currency CHAR(3) DEFAULT 'INR' CHECK (currency IS NULL OR char_length(currency) = 3),
  is_variable_amount BOOLEAN NOT NULL DEFAULT false,
  is_autopay BOOLEAN NOT NULL DEFAULT false,
  payment_method_info TEXT,
  late_fee_minor BIGINT CHECK (late_fee_minor IS NULL OR (late_fee_minor >= 0 AND late_fee_minor <= 1000000000000)),
  account_number_masked TEXT,
  CONSTRAINT fk_bill_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE public.item_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_bills FORCE ROW LEVEL SECURITY;

CREATE POLICY item_bills_all_own ON public.item_bills
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3d. Insurances
CREATE TABLE IF NOT EXISTS public.item_insurances (
  item_id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  provider TEXT NOT NULL,
  policy_number TEXT,
  policy_type TEXT NOT NULL CHECK (policy_type IN ('health', 'vehicle', 'life', 'home', 'travel', 'other')),
  premium_amount_minor BIGINT CHECK (premium_amount_minor IS NULL OR (premium_amount_minor > 0 AND premium_amount_minor <= 1000000000000)),
  premium_currency CHAR(3) DEFAULT 'INR' CHECK (premium_currency IS NULL OR char_length(premium_currency) = 3),
  coverage_amount_minor BIGINT CHECK (coverage_amount_minor IS NULL OR (coverage_amount_minor > 0 AND coverage_amount_minor <= 1000000000000)),
  coverage_currency CHAR(3) DEFAULT 'INR' CHECK (coverage_currency IS NULL OR char_length(coverage_currency) = 3),
  coverage_start_date DATE NOT NULL,
  coverage_end_date DATE NOT NULL,
  policy_document_ref TEXT,
  CONSTRAINT fk_insurance_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE public.item_insurances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_insurances FORCE ROW LEVEL SECURITY;

CREATE POLICY item_insurances_all_own ON public.item_insurances
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3e. Documents
CREATE TABLE IF NOT EXISTS public.item_documents (
  item_id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('id', 'contract', 'receipt', 'certificate', 'tax_form', 'other')),
  issuer TEXT,
  document_number_masked TEXT,
  issue_date DATE,
  expiry_date DATE,
  storage_path TEXT,
  encryption_envelope_json JSONB,
  metadata_json JSONB,
  CONSTRAINT fk_document_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE public.item_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_documents FORCE ROW LEVEL SECURITY;

CREATE POLICY item_documents_all_own ON public.item_documents
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 4. RECURRENCE SCHEDULES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL,
  user_id UUID NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('one_time', 'monthly', 'quarterly', 'yearly')),
  interval_count INTEGER NOT NULL DEFAULT 1 CHECK (interval_count >= 1),
  anchor_day INTEGER NOT NULL CHECK (anchor_day BETWEEN 1 AND 31),
  next_due_date DATE NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_schedules_id_user UNIQUE (id, user_id),
  CONSTRAINT fk_schedule_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_schedules_active_item
  ON public.schedules (item_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_schedules_user_active
  ON public.schedules (user_id, is_active);

CREATE TRIGGER trg_schedules_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules FORCE ROW LEVEL SECURITY;

CREATE POLICY schedules_all_own ON public.schedules
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 5. OCCURRENCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.occurrences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL,
  user_id UUID NOT NULL,
  schedule_id UUID,
  due_date DATE NOT NULL,
  nominal_amount_minor BIGINT CHECK (nominal_amount_minor IS NULL OR (nominal_amount_minor >= 0 AND nominal_amount_minor <= 1000000000000)),
  currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (char_length(currency) = 3),
  lifecycle_status TEXT NOT NULL DEFAULT 'open' CHECK (lifecycle_status IN ('open', 'completed', 'skipped', 'cancelled')),
  completed_at TIMESTAMPTZ,
  is_migrated BOOLEAN NOT NULL DEFAULT false,
  reconciliation_status TEXT NOT NULL DEFAULT 'none' CHECK (reconciliation_status IN ('none', 'needs_review', 'resolved_as_paid', 'resolved_as_waived')),
  reconciliation_note TEXT,
  reconciled_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT uq_occurrences_id_user UNIQUE (id, user_id),
  CONSTRAINT fk_occ_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_occ_schedule_user FOREIGN KEY (schedule_id, user_id)
    REFERENCES public.schedules (id, user_id) ON DELETE SET NULL (schedule_id) ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_occurrences_item_due
  ON public.occurrences (item_id, due_date)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_occurrences_user_due
  ON public.occurrences (user_id, due_date, lifecycle_status)
  WHERE is_deleted = false;

CREATE TRIGGER trg_occurrences_updated_at
  BEFORE UPDATE ON public.occurrences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.occurrences FORCE ROW LEVEL SECURITY;

CREATE POLICY occurrences_select_own ON public.occurrences
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY occurrences_insert_own ON public.occurrences
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND is_migrated = false);

CREATE POLICY occurrences_update_own ON public.occurrences
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND is_migrated = false);

CREATE POLICY occurrences_delete_own ON public.occurrences
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 6. PAYMENTS & HISTORICAL LEDGER
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL,
  user_id UUID NOT NULL,
  occurrence_id UUID,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('payment', 'refund')),
  original_payment_id UUID,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0 AND amount_minor <= 1000000000000),
  currency CHAR(3) NOT NULL CHECK (char_length(currency) = 3),
  paid_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  payment_method TEXT,
  reference_number TEXT,
  receipt_url TEXT,
  notes TEXT,
  is_migrated BOOLEAN NOT NULL DEFAULT false,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT uq_payments_id_user UNIQUE (id, user_id),
  CONSTRAINT chk_payment_refund_link CHECK (
    (transaction_type = 'payment' AND original_payment_id IS NULL) OR
    (transaction_type = 'refund'  AND original_payment_id IS NOT NULL)
  ),
  CONSTRAINT chk_payment_succeeded_paid_at CHECK (
    (status = 'succeeded' AND paid_at IS NOT NULL) OR
    (status != 'succeeded')
  ),
  CONSTRAINT fk_pay_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pay_occ_user FOREIGN KEY (occurrence_id, user_id)
    REFERENCES public.occurrences (id, user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pay_orig_user FOREIGN KEY (original_payment_id, user_id)
    REFERENCES public.payments (id, user_id) ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Prevents duplicate V1 settlements while preserving migrated historical partial records
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_v1_single_settlement
  ON public.payments (occurrence_id)
  WHERE status = 'succeeded'
    AND transaction_type = 'payment'
    AND is_deleted = false
    AND is_migrated = false;

CREATE INDEX IF NOT EXISTS idx_payments_occurrence_status
  ON public.payments (occurrence_id, status)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_payments_user_paid_at
  ON public.payments (user_id, paid_at DESC)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_payments_original
  ON public.payments (original_payment_id)
  WHERE original_payment_id IS NOT NULL;

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;

CREATE POLICY payments_select_own ON public.payments
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Mobile clients can only SELECT; anon has zero privileges; service_role & postgres preserved
REVOKE ALL ON public.payments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.payments TO authenticated;

-- ============================================================================
-- 7. MIGRATION RUNS (Server-Side Resumable Migration Audit)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.migration_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'conflict', 'completed', 'failed')),
  current_stage TEXT NOT NULL DEFAULT 'backup',
  last_processed_id TEXT,
  source_counts_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  migrated_counts_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  conflicts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_migration_runs_user
  ON public.migration_runs (user_id, started_at DESC);

CREATE TRIGGER trg_migration_runs_updated_at
  BEFORE UPDATE ON public.migration_runs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.migration_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.migration_runs FORCE ROW LEVEL SECURITY;

CREATE POLICY migration_runs_select_own ON public.migration_runs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.migration_runs FROM authenticated, anon;
GRANT SELECT ON public.migration_runs TO authenticated;
