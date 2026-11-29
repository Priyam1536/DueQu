-- ============================================================================
-- DueQu Cloud Migration — Phase 2 SQL Security & Integrity Verification Suite
-- Run inside a transaction (rolls back cleanly at the end).
-- Assumes migrations 001..004 have been applied.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a UUID := '11111111-1111-4111-8111-111111111111';
  v_user_b UUID := '22222222-2222-4222-8222-222222222222';
  v_user_oauth UUID := '33333333-3333-4333-8333-333333333333';
  v_item_a UUID := 'aaaa1111-1111-4111-8111-111111111111';
  v_item_a2 UUID := 'aaaa3333-1111-4111-8111-111111111111';
  v_item_b UUID := 'aaaa2222-2222-4222-8222-222222222222';
  v_sch_a  UUID := 'bbbb1111-1111-4111-8111-111111111111';
  v_occ_open UUID := 'cccc1111-1111-4111-8111-111111111111';
  v_occ_hist_paid UUID := 'cccc2222-1111-4111-8111-111111111111';
  v_occ_hist_refunded UUID := 'cccc3333-1111-4111-8111-111111111111';
  v_occ_hist_partial UUID := 'cccc4444-1111-4111-8111-111111111111';
  v_occ_hist_failed UUID := 'cccc5555-1111-4111-8111-111111111111';
  v_pay_orig UUID := 'dddd1111-1111-4111-8111-111111111111';
  v_pay_refund UUID := 'dddd2222-1111-4111-8111-111111111111';
  v_cnt INTEGER;
  v_threw BOOLEAN;
  v_sqlstate TEXT;
  v_err_msg TEXT;
  v_prof RECORD;
BEGIN
  -- ------------------------------------------------------------------------
  -- Setup auth.users: Email signup (User A), minimal (User B), Google OAuth
  -- ------------------------------------------------------------------------
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, raw_user_meta_data, created_at, updated_at
  )
  VALUES
    (
      '00000000-0000-0000-0000-000000000000',
      v_user_a, 'authenticated', 'authenticated', 'usera@duequ.test', 'x',
      '{"name":"User A","full_name":"User A Full","country":"India","country_code":"IN","default_currency":"INR"}'::jsonb,
      now(), now()
    ),
    (
      '00000000-0000-0000-0000-000000000000',
      v_user_b, 'authenticated', 'authenticated', 'userb@duequ.test', 'x',
      '{"full_name":"User B"}'::jsonb,
      now(), now()
    ),
    (
      '00000000-0000-0000-0000-000000000000',
      v_user_oauth, 'authenticated', 'authenticated', 'oauth@duequ.test', 'x',
      '{"name":"Priyam Google","avatar_url":"https://lh3.googleusercontent.com/a/test"}'::jsonb,
      now(), now()
    );

  SELECT COUNT(*) INTO v_cnt FROM public.profiles WHERE id IN (v_user_a, v_user_b, v_user_oauth);
  IF v_cnt != 3 THEN
    RAISE EXCEPTION 'TEST FAIL: handle_new_user() did not create all 3 profiles.';
  END IF;

  -- Verify Google OAuth profile preserved name + avatar_url + defaulted currency
  SELECT * INTO v_prof FROM public.profiles WHERE id = v_user_oauth;
  IF v_prof.name != 'Priyam Google'
     OR v_prof.full_name != 'Priyam Google'
     OR v_prof.avatar_url != 'https://lh3.googleusercontent.com/a/test'
     OR v_prof.default_currency != 'INR' THEN
    RAISE EXCEPTION 'TEST FAIL: Google OAuth profile fields mismatch.';
  END IF;

  -- Verify existing profile preservation & backfill without overwriting populated full_name
  UPDATE public.profiles SET full_name = NULL WHERE id = v_user_b;
  UPDATE public.profiles
  SET full_name = name
  WHERE (full_name IS NULL OR btrim(full_name) = '')
    AND name IS NOT NULL
    AND btrim(name) != '';
  SELECT * INTO v_prof FROM public.profiles WHERE id = v_user_b;
  IF v_prof.full_name != 'User B' THEN
    RAISE EXCEPTION 'TEST FAIL: Backfill did not restore full_name from name.';
  END IF;

  -- Verify repeated profile initialization does not overwrite non-empty name/avatar
  INSERT INTO public.profiles (id, name, full_name, email, avatar_url)
  VALUES (v_user_oauth, 'Overwrite Attempt', 'Overwrite Full', 'other@duequ.test', '')
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(NULLIF(btrim(public.profiles.name), ''), EXCLUDED.name),
    full_name = COALESCE(NULLIF(btrim(public.profiles.full_name), ''), EXCLUDED.full_name),
    email = COALESCE(NULLIF(btrim(public.profiles.email), ''), EXCLUDED.email),
    avatar_url = COALESCE(NULLIF(btrim(public.profiles.avatar_url), ''), EXCLUDED.avatar_url);
  SELECT * INTO v_prof FROM public.profiles WHERE id = v_user_oauth;
  IF v_prof.name != 'Priyam Google' OR v_prof.avatar_url != 'https://lh3.googleusercontent.com/a/test' THEN
    RAISE EXCEPTION 'TEST FAIL: Repeated profile init overwrote existing name or avatar_url.';
  END IF;

  -- Setup User A items (v_item_a with schedule, v_item_a2 without schedule), User B item
  INSERT INTO public.life_items (id, user_id, type, title) VALUES
    (v_item_a, v_user_a, 'subscription', 'Netflix'),
    (v_item_a2, v_user_a, 'bill', 'Electricity'),
    (v_item_b, v_user_b, 'subscription', 'Spotify');

  INSERT INTO public.item_subscriptions (item_id, user_id, price_minor, currency, billing_frequency)
  VALUES (v_item_a, v_user_a, 50000, 'INR', 'monthly');

  INSERT INTO public.schedules (id, item_id, user_id, frequency, anchor_day, next_due_date, start_date, timezone)
  VALUES (v_sch_a, v_item_a, v_user_a, 'monthly', 31, '2026-01-31', '2026-01-31', 'Asia/Kolkata');

  -- 1) Clean open occurrence
  INSERT INTO public.occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, is_migrated)
  VALUES (v_occ_open, v_item_a, v_user_a, v_sch_a, '2026-01-31', 50000, 'INR', false);

  -- 2) Migrated occurrence with 1 historical succeeded payment
  INSERT INTO public.occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, is_migrated)
  VALUES (v_occ_hist_paid, v_item_a, v_user_a, v_sch_a, '2025-12-31', 50000, 'INR', true);
  INSERT INTO public.payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, paid_at, status, is_migrated)
  VALUES (gen_random_uuid(), v_item_a, v_user_a, v_occ_hist_paid, 'payment', 50000, 'INR', now() - interval '30 days', 'succeeded', true);

  -- 3) Migrated occurrence with historical payment fully refunded
  INSERT INTO public.occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, is_migrated)
  VALUES (v_occ_hist_refunded, v_item_a, v_user_a, v_sch_a, '2025-11-30', 50000, 'INR', true);
  INSERT INTO public.payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, paid_at, status, is_migrated)
  VALUES (v_pay_orig, v_item_a, v_user_a, v_occ_hist_refunded, 'payment', 50000, 'INR', now() - interval '60 days', 'succeeded', true);
  INSERT INTO public.payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, paid_at, status, is_migrated)
  VALUES (v_pay_refund, v_item_a, v_user_a, v_occ_hist_refunded, 'refund', v_pay_orig, 50000, 'INR', now() - interval '59 days', 'succeeded', true);

  -- 4) Migrated occurrence with partial payment (needs_review)
  INSERT INTO public.occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, is_migrated, reconciliation_status)
  VALUES (v_occ_hist_partial, v_item_a, v_user_a, v_sch_a, '2025-10-31', 50000, 'INR', true, 'needs_review');
  INSERT INTO public.payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, paid_at, status, is_migrated)
  VALUES (gen_random_uuid(), v_item_a, v_user_a, v_occ_hist_partial, 'payment', 20000, 'INR', now() - interval '90 days', 'succeeded', true);

  -- 5) Migrated occurrence with failed + cancelled attempts
  INSERT INTO public.occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, is_migrated)
  VALUES (v_occ_hist_failed, v_item_a, v_user_a, v_sch_a, '2025-09-30', 50000, 'INR', true);
  INSERT INTO public.payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, status, is_migrated)
  VALUES
    (gen_random_uuid(), v_item_a, v_user_a, v_occ_hist_failed, 'payment', 50000, 'INR', 'failed', true),
    (gen_random_uuid(), v_item_a, v_user_a, v_occ_hist_failed, 'payment', 50000, 'INR', 'cancelled', true);

  -- ------------------------------------------------------------------------
  -- TEST A: Cross-user composite FK rejected (as postgres, bypassing RLS)
  -- Uses v_item_a2 (belongs to User A, has NO active schedule) so
  -- uq_schedules_active_item cannot fire before fk_schedule_item_user (23503).
  -- ------------------------------------------------------------------------
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    INSERT INTO public.schedules (item_id, user_id, frequency, anchor_day, next_due_date, start_date)
    VALUES (v_item_a2, v_user_b, 'monthly', 1, '2026-02-01', '2026-02-01');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '23503' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: Cross-user composite FK did not raise 23503 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- ------------------------------------------------------------------------
  -- TEST B: Recurrence anchor preservation (31st Jan -> 28th Feb -> 31st Mar)
  -- ------------------------------------------------------------------------
  IF public.calculate_next_occurrence_date(31, '2026-01-31'::date, 'monthly', 1) != '2026-02-28'::date THEN
    RAISE EXCEPTION 'TEST FAIL: Expected 2026-02-28 for Jan 31 monthly.';
  END IF;
  IF public.calculate_next_occurrence_date(31, '2026-02-28'::date, 'monthly', 1) != '2026-03-31'::date THEN
    RAISE EXCEPTION 'TEST FAIL: Expected 2026-03-31 snap-back from Feb 28.';
  END IF;

  -- ------------------------------------------------------------------------
  -- TEST C: Switch to User B (authenticated) — RLS & Isolation Checks
  -- ------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;

  SELECT COUNT(*) INTO v_cnt FROM public.life_items WHERE id = v_item_a;
  IF v_cnt != 0 THEN
    RAISE EXCEPTION 'TEST FAIL: User B could read User A life_items.';
  END IF;

  -- User B cannot spoof user_id = User A on life_items (RLS WITH CHECK -> 42501)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    INSERT INTO public.life_items (user_id, type, title)
    VALUES (v_user_a, 'subscription', 'Spoofed Item');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '42501' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: User B spoofing user_id on life_items did not raise 42501 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- User B cannot attach a schedule to User A's item (v_item_a2) even with user_id = User B (composite FK -> 23503)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    INSERT INTO public.schedules (item_id, user_id, frequency, anchor_day, next_due_date, start_date)
    VALUES (v_item_a2, v_user_b, 'monthly', 1, '2026-02-01', '2026-02-01');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '23503' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: User B attaching schedule to User A item did not raise 23503 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- User B cannot set is_migrated = true even on User B's OWN item (42501)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    INSERT INTO public.occurrences (item_id, user_id, due_date, is_migrated)
    VALUES (v_item_b, v_user_b, '2026-05-01', true);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '42501' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: authenticated inserting is_migrated=true did not raise 42501 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- User B cannot directly write to payments (REVOKE INSERT -> 42501)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    INSERT INTO public.payments (item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, paid_at, status)
    VALUES (v_item_b, v_user_b, v_occ_open, 'payment', 50000, 'INR', now(), 'succeeded');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '42501' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: authenticated direct INSERT on payments did not raise 42501 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- User B cannot mark User A occurrence paid (mark_occurrence_paid -> P0002)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    PERFORM public.mark_occurrence_paid(v_occ_open);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = 'P0002' AND v_err_msg LIKE '%Occurrence not found or access denied%' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: User B calling mark_occurrence_paid on User A occurrence did not raise P0002 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- ------------------------------------------------------------------------
  -- TEST D: Switch to User A (authenticated) — Payment & Reconciliation Rules
  -- ------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;

  -- User A cannot toggle is_migrated on their own migrated occurrence (42501)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    UPDATE public.occurrences SET is_migrated = false WHERE id = v_occ_hist_paid;
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '42501' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: User A mutating is_migrated did not raise 42501 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- 1. Fresh occurrence: 1st call succeeds, 2nd call blocked (P0001: already completed)
  PERFORM public.mark_occurrence_paid(v_occ_open);
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    PERFORM public.mark_occurrence_paid(v_occ_open);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = 'P0001' AND v_err_msg LIKE '%Occurrence is already completed%' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: Double payment on open occurrence did not raise P0001 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- 2. Historical succeeded payment blocks V1 payment (P0001: already paid)
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    PERFORM public.mark_occurrence_paid(v_occ_hist_paid);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = 'P0001' AND v_err_msg LIKE '%Occurrence is already paid%' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: Historical succeeded payment did not raise P0001 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- 3. Historical fully refunded payment permits 1 new V1 payment, blocks 2nd (P0001)
  PERFORM public.mark_occurrence_paid(v_occ_hist_refunded);
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    PERFORM public.mark_occurrence_paid(v_occ_hist_refunded);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = 'P0001' AND v_err_msg LIKE '%Occurrence is already completed%' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: 2nd V1 payment after refund did not raise P0001 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  -- 4. Historical partial payment requires reconciliation, then resolves cleanly
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    PERFORM public.mark_occurrence_paid(v_occ_hist_partial);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = 'P0001' AND v_err_msg LIKE 'LEGACY_RECONCILIATION_REQUIRED%' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: Partial historical payment did not raise LEGACY_RECONCILIATION_REQUIRED (got %: %).', v_sqlstate, v_err_msg;
  END IF;
  PERFORM public.resolve_legacy_occurrence(v_occ_hist_partial, 'resolved_as_paid', 'Settled prior to cloud migration');

  -- 5. Failed/cancelled attempts remain preserved & allow V1 payment
  PERFORM public.mark_occurrence_paid(v_occ_hist_failed);
  SELECT COUNT(*) INTO v_cnt FROM public.payments WHERE occurrence_id = v_occ_hist_failed;
  IF v_cnt != 3 THEN
    RAISE EXCEPTION 'TEST FAIL: Expected 3 payment rows (failed, cancelled, new succeeded), got %.', v_cnt;
  END IF;

  -- 6. Notification job uniqueness (23505 unique_violation)
  RESET ROLE;
  INSERT INTO public.notification_jobs (user_id, occurrence_id, target_due_date, days_before, scheduled_for)
  VALUES (v_user_a, v_occ_open, '2026-01-31', 1, now() + interval '1 day');
  v_threw := false;
  v_sqlstate := '';
  v_err_msg := '';
  BEGIN
    INSERT INTO public.notification_jobs (user_id, occurrence_id, target_due_date, days_before, scheduled_for)
    VALUES (v_user_a, v_occ_open, '2026-01-31', 1, now() + interval '1 day');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
    IF v_sqlstate = '23505' THEN
      v_threw := true;
    END IF;
  END;
  IF NOT v_threw THEN
    RAISE EXCEPTION 'TEST FAIL: Duplicate notification job did not raise 23505 (got %: %).', v_sqlstate, v_err_msg;
  END IF;

  RAISE NOTICE 'ALL PHASE 2 SQL SECURITY & INTEGRITY TESTS PASSED.';
END $$;

ROLLBACK;
