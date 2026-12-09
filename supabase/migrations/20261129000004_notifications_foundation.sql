-- ============================================================================
-- DueQu Cloud Migration — Phase 2, Migration 004
-- Notifications Foundation: Preferences, Device Tokens, Jobs & Delivery Logs
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

-- ============================================================================
-- 1. NOTIFICATION PREFERENCES (Account Default + Per-Item Overrides)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id UUID,
  enabled BOOLEAN NOT NULL DEFAULT true,
  lead_days INTEGER[] NOT NULL DEFAULT ARRAY[7, 2, 1, 0],
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_notif_pref_item_user FOREIGN KEY (item_id, user_id)
    REFERENCES public.life_items (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_notif_pref_user_default
  ON public.notification_preferences (user_id)
  WHERE item_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notif_pref_user_item
  ON public.notification_preferences (user_id, item_id)
  WHERE item_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences FORCE ROW LEVEL SECURITY;

CREATE POLICY notif_pref_all_own ON public.notification_preferences
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 2. DEVICE PUSH TOKENS (Multi-Device per Account + Token Rotation)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.device_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  expo_push_token TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_device_tokens_id_user UNIQUE (id, user_id),
  CONSTRAINT uq_device_tokens_user_device UNIQUE (user_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_device_tokens_user_active
  ON public.device_tokens (user_id, is_active)
  WHERE is_active = true;

DROP TRIGGER IF EXISTS trg_device_tokens_updated_at ON public.device_tokens;
CREATE TRIGGER trg_device_tokens_updated_at
  BEFORE UPDATE ON public.device_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_tokens FORCE ROW LEVEL SECURITY;

CREATE POLICY device_tokens_all_own ON public.device_tokens
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 3. NOTIFICATION JOBS (Server-Scheduled Queue)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notification_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  occurrence_id UUID NOT NULL,
  target_due_date DATE NOT NULL,
  days_before INTEGER NOT NULL CHECK (days_before >= 0),
  scheduled_for TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'cancelled', 'failed')),
  locked_at TIMESTAMPTZ,
  worker_id TEXT,
  invalidated_at TIMESTAMPTZ,
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_notification_jobs_id_user UNIQUE (id, user_id),
  CONSTRAINT fk_notif_job_occ_user FOREIGN KEY (occurrence_id, user_id)
    REFERENCES public.occurrences (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_notification_jobs_active_or_sent
  ON public.notification_jobs (occurrence_id, days_before, target_due_date)
  WHERE status IN ('pending', 'processing', 'sent');

CREATE INDEX IF NOT EXISTS idx_notification_jobs_pending_due
  ON public.notification_jobs (status, scheduled_for)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_notification_jobs_processing_lock
  ON public.notification_jobs (status, locked_at)
  WHERE status = 'processing';

DROP TRIGGER IF EXISTS trg_notification_jobs_updated_at ON public.notification_jobs;
CREATE TRIGGER trg_notification_jobs_updated_at
  BEFORE UPDATE ON public.notification_jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.notification_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_jobs FORCE ROW LEVEL SECURITY;

CREATE POLICY notification_jobs_select_own ON public.notification_jobs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.notification_jobs FROM authenticated, anon;
GRANT SELECT ON public.notification_jobs TO authenticated;

-- ============================================================================
-- 4. NOTIFICATION DELIVERY LOGS (Per-Device Dispatch Audit Trail)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notification_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL,
  user_id UUID NOT NULL,
  device_token_id UUID NOT NULL,
  expo_ticket_id TEXT,
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('sent', 'receipt_ok', 'receipt_error')),
  error_code TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_delivery_job_device UNIQUE (job_id, device_token_id),
  CONSTRAINT fk_delivery_job_user FOREIGN KEY (job_id, user_id)
    REFERENCES public.notification_jobs (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_delivery_token_user FOREIGN KEY (device_token_id, user_id)
    REFERENCES public.device_tokens (id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE public.notification_delivery_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_delivery_logs FORCE ROW LEVEL SECURITY;

CREATE POLICY delivery_logs_select_own ON public.notification_delivery_logs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.notification_delivery_logs FROM authenticated, anon;
GRANT SELECT ON public.notification_delivery_logs TO authenticated;

-- ============================================================================
-- 5. STALE JOB CANCELLATION TRIGGER & WORKER CLAIM RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.sync_notification_jobs_on_occurrence_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF (NEW.lifecycle_status != 'open' OR NEW.is_deleted = true OR NEW.due_date IS DISTINCT FROM OLD.due_date) THEN
    UPDATE public.notification_jobs
    SET status = 'cancelled',
        updated_at = now()
    WHERE occurrence_id = NEW.id
      AND status = 'pending';

    UPDATE public.notification_jobs
    SET invalidated_at = now(),
        updated_at = now()
    WHERE occurrence_id = NEW.id
      AND status = 'processing';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_notification_jobs_on_occurrence_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_occ_sync_notification_jobs ON public.occurrences;
CREATE TRIGGER trg_occ_sync_notification_jobs
  AFTER UPDATE OF lifecycle_status, is_deleted, due_date ON public.occurrences
  FOR EACH ROW EXECUTE FUNCTION public.sync_notification_jobs_on_occurrence_change();

CREATE OR REPLACE FUNCTION public.claim_due_notification_jobs(
  p_worker_id TEXT,
  p_batch_size INTEGER DEFAULT 50
)
RETURNS SETOF public.notification_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Recover crashed worker jobs older than 5 minutes
  UPDATE public.notification_jobs
  SET status = CASE WHEN retry_count + 1 >= 3 THEN 'failed' ELSE 'pending' END,
      retry_count = retry_count + 1,
      locked_at = NULL,
      worker_id = NULL,
      last_error = COALESCE(last_error, 'Worker lock expired (>5m)')
  WHERE status = 'processing'
    AND locked_at < now() - interval '5 minutes';

  RETURN QUERY
  WITH claimed AS (
    SELECT id
    FROM public.notification_jobs
    WHERE status = 'pending'
      AND scheduled_for <= now()
    ORDER BY scheduled_for ASC
    LIMIT GREATEST(1, LEAST(COALESCE(p_batch_size, 50), 200))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.notification_jobs j
  SET status = 'processing',
      locked_at = now(),
      worker_id = p_worker_id,
      updated_at = now()
  FROM claimed
  WHERE j.id = claimed.id
  RETURNING j.*;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_due_notification_jobs(TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_due_notification_jobs(TEXT, INTEGER) TO service_role;
