-- ============================================================================
-- DueQu Cloud Migration — Phase 2, Migration 002
-- Integrity Triggers, Settlement View, Recurrence Engine & Payment RPCs
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

-- ============================================================================
-- 1. EXTENSION TABLE TYPE VALIDATION TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enforce_item_extension_type()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_expected_type TEXT := TG_ARGV[0];
  v_actual_type TEXT;
BEGIN
  SELECT type INTO v_actual_type
  FROM public.life_items
  WHERE id = NEW.item_id AND user_id = NEW.user_id;

  IF v_actual_type IS NULL OR v_actual_type != v_expected_type THEN
    RAISE EXCEPTION 'Type Error: % can only reference life_items of type %.', TG_TABLE_NAME, v_expected_type
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_item_subscriptions_type ON public.item_subscriptions;
CREATE TRIGGER trg_item_subscriptions_type
  BEFORE INSERT OR UPDATE OF item_id, user_id ON public.item_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_item_extension_type('subscription');

DROP TRIGGER IF EXISTS trg_item_warranties_type ON public.item_warranties;
CREATE TRIGGER trg_item_warranties_type
  BEFORE INSERT OR UPDATE OF item_id, user_id ON public.item_warranties
  FOR EACH ROW EXECUTE FUNCTION public.enforce_item_extension_type('warranty');

DROP TRIGGER IF EXISTS trg_item_bills_type ON public.item_bills;
CREATE TRIGGER trg_item_bills_type
  BEFORE INSERT OR UPDATE OF item_id, user_id ON public.item_bills
  FOR EACH ROW EXECUTE FUNCTION public.enforce_item_extension_type('bill');

DROP TRIGGER IF EXISTS trg_item_insurances_type ON public.item_insurances;
CREATE TRIGGER trg_item_insurances_type
  BEFORE INSERT OR UPDATE OF item_id, user_id ON public.item_insurances
  FOR EACH ROW EXECUTE FUNCTION public.enforce_item_extension_type('insurance');

DROP TRIGGER IF EXISTS trg_item_documents_type ON public.item_documents;
CREATE TRIGGER trg_item_documents_type
  BEFORE INSERT OR UPDATE OF item_id, user_id ON public.item_documents
  FOR EACH ROW EXECUTE FUNCTION public.enforce_item_extension_type('document');

-- ============================================================================
-- 2. IS_MIGRATED IMMUTABILITY & ROLE GUARD (No Client-Settable GUC)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enforce_is_migrated_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.is_migrated = true
       AND current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
      RAISE EXCEPTION 'Forbidden: is_migrated is restricted to server-side migration.'
        USING ERRCODE = '42501';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.is_migrated IS DISTINCT FROM OLD.is_migrated
       AND current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
      RAISE EXCEPTION 'Forbidden: is_migrated is immutable.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_occurrences_is_migrated_guard ON public.occurrences;
CREATE TRIGGER trg_occurrences_is_migrated_guard
  BEFORE INSERT OR UPDATE ON public.occurrences
  FOR EACH ROW EXECUTE FUNCTION public.enforce_is_migrated_guard();

DROP TRIGGER IF EXISTS trg_payments_is_migrated_guard ON public.payments;
CREATE TRIGGER trg_payments_is_migrated_guard
  BEFORE INSERT OR UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_is_migrated_guard();

-- ============================================================================
-- 3. REFUND ARITHMETIC & V1 PAYMENT INTEGRITY TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.validate_payment_refund_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_orig RECORD;
  v_total_refunded BIGINT := 0;
BEGIN
  -- V1 rule: disallow creating new non-migrated refunds
  IF NEW.is_migrated = false AND NEW.transaction_type = 'refund' THEN
    RAISE EXCEPTION 'New refunds are not supported in V1.'
      USING ERRCODE = 'P0001';
  END IF;

  -- Validate refund linkage & arithmetic
  IF NEW.transaction_type = 'refund' THEN
    SELECT id, user_id, item_id, currency, amount_minor, status, transaction_type, is_deleted
    INTO v_orig
    FROM public.payments
    WHERE id = NEW.original_payment_id
    FOR UPDATE;

    IF NOT FOUND OR v_orig.is_deleted = true THEN
      RAISE EXCEPTION 'Original payment not found or deleted.' USING ERRCODE = '23503';
    END IF;

    IF v_orig.transaction_type != 'payment' OR v_orig.status != 'succeeded' THEN
      RAISE EXCEPTION 'Refund must reference a succeeded payment.' USING ERRCODE = '23514';
    END IF;

    IF v_orig.user_id != NEW.user_id OR v_orig.item_id != NEW.item_id OR v_orig.currency != NEW.currency THEN
      RAISE EXCEPTION 'Refund user, item, and currency must match original payment.' USING ERRCODE = '23514';
    END IF;

    -- For non-migrated refunds, enforce strict arithmetic bound
    IF NEW.is_migrated = false AND NEW.is_deleted = false AND NEW.status = 'succeeded' THEN
      SELECT COALESCE(SUM(amount_minor), 0)
      INTO v_total_refunded
      FROM public.payments
      WHERE original_payment_id = NEW.original_payment_id
        AND transaction_type = 'refund'
        AND status = 'succeeded'
        AND is_deleted = false
        AND id != NEW.id;

      IF (v_total_refunded + NEW.amount_minor) > v_orig.amount_minor THEN
        RAISE EXCEPTION 'Refund exceeds available payment amount.' USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_refund_integrity ON public.payments;
CREATE TRIGGER trg_payments_refund_integrity
  BEFORE INSERT OR UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.validate_payment_refund_integrity();

-- ============================================================================
-- 4. SETTLEMENT VIEW (Preserves Historical Totals + Audit Counts)
-- ============================================================================
CREATE OR REPLACE VIEW public.v_occurrence_settlement
WITH (security_invoker = true) AS
WITH occurrence_payments AS (
  SELECT
    p.occurrence_id,
    COALESCE(SUM(CASE WHEN p.transaction_type = 'payment' AND p.status = 'succeeded' AND p.is_deleted = false THEN p.amount_minor ELSE 0 END), 0) AS total_paid_minor,
    COALESCE(SUM(CASE WHEN p.transaction_type = 'refund'  AND p.status = 'succeeded' AND p.is_deleted = false THEN p.amount_minor ELSE 0 END), 0) AS total_refunded_minor,
    COUNT(*) FILTER (WHERE p.status = 'failed'    AND p.is_deleted = false) AS failed_attempts_count,
    COUNT(*) FILTER (WHERE p.status = 'cancelled' AND p.is_deleted = false) AS cancelled_attempts_count,
    COUNT(*) FILTER (WHERE p.status = 'pending'   AND p.is_deleted = false) AS pending_attempts_count
  FROM public.payments p
  WHERE p.occurrence_id IS NOT NULL
  GROUP BY p.occurrence_id
)
SELECT
  o.id AS occurrence_id,
  o.item_id,
  o.user_id,
  o.due_date,
  o.lifecycle_status,
  o.reconciliation_status,
  o.nominal_amount_minor,
  o.currency,
  COALESCE(op.total_paid_minor, 0) AS total_paid_minor,
  COALESCE(op.total_refunded_minor, 0) AS total_refunded_minor,
  (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) AS raw_net_paid_minor,
  GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) AS net_paid_minor,
  COALESCE(op.failed_attempts_count, 0) AS failed_attempts_count,
  COALESCE(op.cancelled_attempts_count, 0) AS cancelled_attempts_count,
  COALESCE(op.pending_attempts_count, 0) AS pending_attempts_count,
  (
    COALESCE(op.total_refunded_minor, 0) > COALESCE(op.total_paid_minor, 0)
    OR o.reconciliation_status = 'needs_review'
  ) AS has_inconsistent_history,
  CASE
    WHEN (o.nominal_amount_minor IS NULL OR o.nominal_amount_minor = 0)
     AND COALESCE(op.total_paid_minor, 0) = 0 THEN 'non_financial'
    WHEN (o.nominal_amount_minor IS NULL OR o.nominal_amount_minor = 0)
     AND GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) > 0 THEN 'overpaid'
    WHEN COALESCE(op.total_paid_minor, 0) > 0
     AND GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) = 0 THEN 'refunded'
    WHEN o.nominal_amount_minor > 0
     AND COALESCE(op.total_paid_minor, 0) = 0 THEN 'unpaid'
    WHEN o.nominal_amount_minor > 0
     AND GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) > 0
     AND GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) < o.nominal_amount_minor THEN 'partially_paid'
    WHEN o.nominal_amount_minor > 0
     AND GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) = o.nominal_amount_minor THEN 'paid'
    WHEN o.nominal_amount_minor > 0
     AND GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) > o.nominal_amount_minor THEN 'overpaid'
    ELSE 'unpaid'
  END AS settlement_status,
  GREATEST(
    0,
    COALESCE(o.nominal_amount_minor, 0) - GREATEST(0, COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0))
  ) AS outstanding_balance_minor
FROM public.occurrences o
LEFT JOIN occurrence_payments op ON o.id = op.occurrence_id
WHERE o.is_deleted = false;

REVOKE ALL ON public.v_occurrence_settlement FROM PUBLIC, anon;
GRANT SELECT ON public.v_occurrence_settlement TO authenticated;

-- ============================================================================
-- 5. DETERMINISTIC RECURRENCE & OCCURRENCE GENERATION (SECURITY INVOKER)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.days_in_month(p_year INTEGER, p_month INTEGER)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, public
AS $$
  SELECT CASE p_month
    WHEN 1 THEN 31
    WHEN 2 THEN CASE WHEN (p_year % 4 = 0 AND p_year % 100 != 0) OR (p_year % 400 = 0) THEN 29 ELSE 28 END
    WHEN 3 THEN 31
    WHEN 4 THEN 30
    WHEN 5 THEN 31
    WHEN 6 THEN 30
    WHEN 7 THEN 31
    WHEN 8 THEN 31
    WHEN 9 THEN 30
    WHEN 10 THEN 31
    WHEN 11 THEN 30
    WHEN 12 THEN 31
    ELSE 30
  END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_next_occurrence_date(
  p_anchor_day INTEGER,
  p_current_due DATE,
  p_frequency TEXT,
  p_interval_count INTEGER DEFAULT 1
)
RETURNS DATE
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_step INTEGER;
  v_total_months INTEGER;
  v_target_year INTEGER;
  v_target_month INTEGER;
  v_target_day INTEGER;
BEGIN
  IF p_frequency = 'one_time' THEN
    RETURN NULL;
  END IF;

  v_step := CASE p_frequency
    WHEN 'monthly' THEN 1
    WHEN 'quarterly' THEN 3
    WHEN 'yearly' THEN 12
    ELSE 0
  END * GREATEST(1, COALESCE(p_interval_count, 1));

  IF v_step <= 0 THEN
    RAISE EXCEPTION 'Unsupported recurrence frequency: %', p_frequency;
  END IF;

  v_total_months := (EXTRACT(YEAR FROM p_current_due)::INTEGER * 12 + (EXTRACT(MONTH FROM p_current_due)::INTEGER - 1)) + v_step;
  v_target_year := v_total_months / 12;
  v_target_month := (v_total_months % 12) + 1;
  v_target_day := LEAST(p_anchor_day, public.days_in_month(v_target_year, v_target_month));

  RETURN make_date(v_target_year, v_target_month, v_target_day);
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_occurrences_for_schedule(
  p_schedule_id UUID,
  p_lookahead_days INTEGER DEFAULT 90
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_sch RECORD;
  v_item RECORD;
  v_nominal BIGINT := NULL;
  v_currency CHAR(3) := 'INR';
  v_local_today DATE;
  v_window_end DATE;
  v_cursor DATE;
  v_inserted INTEGER := 0;
  v_iter INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_sch
  FROM public.schedules
  WHERE id = p_schedule_id AND user_id = v_user_id AND is_active = true;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  SELECT * INTO v_item
  FROM public.life_items
  WHERE id = v_sch.item_id AND user_id = v_user_id AND is_deleted = false;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  -- Resolve nominal amount & currency from extension table
  IF v_item.type = 'subscription' THEN
    SELECT price_minor, COALESCE(currency, 'INR') INTO v_nominal, v_currency
    FROM public.item_subscriptions WHERE item_id = v_item.id AND user_id = v_user_id;
  ELSIF v_item.type = 'bill' THEN
    SELECT amount_minor, COALESCE(currency, 'INR') INTO v_nominal, v_currency
    FROM public.item_bills WHERE item_id = v_item.id AND user_id = v_user_id;
  ELSIF v_item.type = 'insurance' THEN
    SELECT premium_amount_minor, COALESCE(premium_currency, 'INR') INTO v_nominal, v_currency
    FROM public.item_insurances WHERE item_id = v_item.id AND user_id = v_user_id;
  END IF;

  v_local_today := (now() AT TIME ZONE COALESCE(v_sch.timezone, 'UTC'))::DATE;
  v_window_end := v_local_today + GREATEST(1, COALESCE(p_lookahead_days, 90));

  IF v_sch.frequency = 'one_time' THEN
    v_cursor := COALESCE(v_sch.next_due_date, v_sch.start_date);
    IF v_cursor <= v_window_end AND (v_sch.end_date IS NULL OR v_cursor <= v_sch.end_date) THEN
      INSERT INTO public.occurrences (
        item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, lifecycle_status, is_migrated
      ) VALUES (
        v_item.id, v_user_id, v_sch.id, v_cursor, v_nominal, v_currency, 'open', false
      )
      ON CONFLICT (item_id, due_date) WHERE is_deleted = false DO NOTHING;
      GET DIAGNOSTICS v_inserted = ROW_COUNT;
    END IF;
    RETURN v_inserted;
  END IF;

  v_cursor := make_date(
    EXTRACT(YEAR FROM v_sch.start_date)::INTEGER,
    EXTRACT(MONTH FROM v_sch.start_date)::INTEGER,
    LEAST(v_sch.anchor_day, public.days_in_month(EXTRACT(YEAR FROM v_sch.start_date)::INTEGER, EXTRACT(MONTH FROM v_sch.start_date)::INTEGER))
  );

  IF v_cursor < v_sch.start_date THEN
    v_cursor := public.calculate_next_occurrence_date(v_sch.anchor_day, v_cursor, v_sch.frequency, v_sch.interval_count);
  END IF;

  WHILE v_cursor IS NOT NULL AND v_cursor <= v_window_end AND v_iter < 500 LOOP
    v_iter := v_iter + 1;
    EXIT WHEN v_sch.end_date IS NOT NULL AND v_cursor > v_sch.end_date;

    IF v_cursor >= v_sch.start_date THEN
      INSERT INTO public.occurrences (
        item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, lifecycle_status, is_migrated
      ) VALUES (
        v_item.id, v_user_id, v_sch.id, v_cursor, v_nominal, v_currency, 'open', false
      )
      ON CONFLICT (item_id, due_date) WHERE is_deleted = false DO NOTHING;

      IF FOUND THEN
        v_inserted := v_inserted + 1;
      END IF;
    END IF;

    v_cursor := public.calculate_next_occurrence_date(v_sch.anchor_day, v_cursor, v_sch.frequency, v_sch.interval_count);
  END LOOP;

  RETURN v_inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_occurrences_for_schedule(UUID, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_occurrences_for_schedule(UUID, INTEGER) TO authenticated;

-- ============================================================================
-- 6. PAYMENT & LEGACY RECONCILIATION RPCs (Restricted SECURITY DEFINER)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.mark_occurrence_paid(
  p_occurrence_id UUID,
  p_payment_method TEXT DEFAULT 'app_manual',
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_occ RECORD;
  v_net_paid_minor BIGINT := 0;
  v_payment_id UUID := gen_random_uuid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  -- Lock occurrence row + verify ownership before evaluating settlement
  SELECT *
  INTO v_occ
  FROM public.occurrences
  WHERE id = p_occurrence_id
    AND user_id = v_user_id
    AND is_deleted = false
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Occurrence not found or access denied.' USING ERRCODE = 'P0002';
  END IF;

  IF v_occ.lifecycle_status IN ('completed', 'skipped', 'cancelled') THEN
    RAISE EXCEPTION 'Occurrence is already %.', v_occ.lifecycle_status USING ERRCODE = 'P0001';
  END IF;

  IF v_occ.reconciliation_status = 'needs_review' THEN
    RAISE EXCEPTION 'LEGACY_RECONCILIATION_REQUIRED: Historical payments require manual review.'
      USING ERRCODE = 'P0001';
  END IF;

  -- Inspect ALL non-deleted payment & refund records (migrated + V1)
  SELECT
    COALESCE(SUM(CASE WHEN transaction_type = 'payment' AND status = 'succeeded' THEN amount_minor ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN transaction_type = 'refund' AND status = 'succeeded' THEN amount_minor ELSE 0 END), 0)
  INTO v_net_paid_minor
  FROM public.payments
  WHERE occurrence_id = p_occurrence_id
    AND user_id = v_user_id
    AND is_deleted = false;

  -- Block if any net positive payment already exists (prevents duplicate or partial V1 payment)
  IF v_net_paid_minor > 0 THEN
    IF v_occ.nominal_amount_minor IS NOT NULL AND v_net_paid_minor < v_occ.nominal_amount_minor THEN
      RAISE EXCEPTION 'LEGACY_RECONCILIATION_REQUIRED: Partial historical payment exists.'
        USING ERRCODE = 'P0001';
    END IF;
    RAISE EXCEPTION 'Occurrence is already paid.' USING ERRCODE = 'P0001';
  END IF;

  IF v_occ.nominal_amount_minor IS NULL OR v_occ.nominal_amount_minor <= 0 THEN
    RAISE EXCEPTION 'Non-financial occurrence cannot be marked paid with a payment.' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.payments (
    id, item_id, user_id, occurrence_id, transaction_type, original_payment_id,
    amount_minor, currency, paid_at, status, payment_method, notes, is_migrated
  ) VALUES (
    v_payment_id, v_occ.item_id, v_user_id, v_occ.id, 'payment', NULL,
    v_occ.nominal_amount_minor, v_occ.currency, now(), 'succeeded',
    COALESCE(NULLIF(trim(p_payment_method), ''), 'app_manual'), p_notes, false
  );

  UPDATE public.occurrences
  SET lifecycle_status = 'completed',
      completed_at = now(),
      updated_at = now()
  WHERE id = v_occ.id
    AND user_id = v_user_id;

  RETURN v_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_occurrence_paid(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_occurrence_paid(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.resolve_legacy_occurrence(
  p_occurrence_id UUID,
  p_resolution TEXT,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_occ RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_resolution NOT IN ('resolved_as_paid', 'resolved_as_waived') THEN
    RAISE EXCEPTION 'Invalid reconciliation resolution: %', p_resolution USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_occ
  FROM public.occurrences
  WHERE id = p_occurrence_id
    AND user_id = v_user_id
    AND is_deleted = false
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Occurrence not found or access denied.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.occurrences
  SET reconciliation_status = p_resolution,
      reconciliation_note = COALESCE(p_note, reconciliation_note),
      reconciled_at = now(),
      lifecycle_status = CASE WHEN p_resolution = 'resolved_as_paid' THEN 'completed' ELSE 'skipped' END,
      completed_at = CASE WHEN p_resolution = 'resolved_as_paid' THEN COALESCE(completed_at, now()) ELSE completed_at END,
      updated_at = now()
  WHERE id = v_occ.id
    AND user_id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_legacy_occurrence(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_legacy_occurrence(UUID, TEXT, TEXT) TO authenticated;
