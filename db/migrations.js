// LifeOS Unified Life Item Engine — Schema Migrations

export const MIGRATIONS = [
  {
    version: 1,
    name: '001_initial_life_items_engine',
    up: async (db) => {
      // 1. Core Life Items table
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS life_items (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('subscription', 'warranty', 'bill', 'insurance', 'document')),
          title TEXT NOT NULL,
          category TEXT,
          notes TEXT,
          lifecycle_status TEXT NOT NULL DEFAULT 'active' CHECK (lifecycle_status IN ('active', 'paused', 'cancelled', 'archived')),
          is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
          is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
          is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          deleted_at TEXT,
          version INTEGER NOT NULL DEFAULT 1,
          UNIQUE(id, user_id)
        );
        CREATE INDEX IF NOT EXISTS idx_life_items_user_active ON life_items(user_id, is_deleted, is_archived);
      `);

      // 2. Type-specific extension tables
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS item_subscriptions (
          item_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          provider TEXT,
          plan_name TEXT,
          price_minor INTEGER CHECK (price_minor IS NULL OR (price_minor > 0 AND price_minor <= 1000000000000)),
          currency TEXT DEFAULT 'INR' CHECK (currency IS NULL OR length(currency) = 3),
          billing_frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_frequency IN ('one_time', 'monthly', 'quarterly', 'yearly')),
          trial_end_date TEXT,
          auto_renew INTEGER NOT NULL DEFAULT 1 CHECK (auto_renew IN (0, 1)),
          cancellation_url TEXT,
          notes TEXT,
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS item_warranties (
          item_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          product_name TEXT,
          manufacturer TEXT,
          retailer TEXT,
          purchase_date TEXT NOT NULL,
          purchase_price_minor INTEGER CHECK (purchase_price_minor IS NULL OR (purchase_price_minor >= 0 AND purchase_price_minor <= 1000000000000)),
          currency TEXT DEFAULT 'INR' CHECK (currency IS NULL OR length(currency) = 3),
          coverage_duration_months INTEGER NOT NULL CHECK (coverage_duration_months > 0),
          expiry_date TEXT NOT NULL,
          invoice_reference TEXT,
          serial_number TEXT,
          notes TEXT,
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS item_bills (
          item_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          biller_name TEXT,
          bill_type TEXT NOT NULL CHECK (bill_type IN ('utility', 'credit_card', 'rent', 'medical', 'tax', 'emi', 'other')),
          amount_minor INTEGER CHECK (amount_minor IS NULL OR (amount_minor > 0 AND amount_minor <= 1000000000000)),
          currency TEXT DEFAULT 'INR' CHECK (currency IS NULL OR length(currency) = 3),
          is_variable_amount INTEGER NOT NULL DEFAULT 0 CHECK (is_variable_amount IN (0, 1)),
          is_autopay INTEGER NOT NULL DEFAULT 0 CHECK (is_autopay IN (0, 1)),
          payment_method_info TEXT,
          late_fee_minor INTEGER CHECK (late_fee_minor IS NULL OR (late_fee_minor >= 0 AND late_fee_minor <= 1000000000000)),
          account_number_masked TEXT,
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS item_insurances (
          item_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          provider TEXT NOT NULL,
          policy_number TEXT,
          policy_type TEXT NOT NULL CHECK (policy_type IN ('health', 'vehicle', 'life', 'home', 'travel', 'other')),
          premium_amount_minor INTEGER CHECK (premium_amount_minor IS NULL OR (premium_amount_minor > 0 AND premium_amount_minor <= 1000000000000)),
          premium_currency TEXT DEFAULT 'INR' CHECK (premium_currency IS NULL OR length(premium_currency) = 3),
          coverage_amount_minor INTEGER CHECK (coverage_amount_minor IS NULL OR (coverage_amount_minor > 0 AND coverage_amount_minor <= 1000000000000)),
          coverage_currency TEXT DEFAULT 'INR' CHECK (coverage_currency IS NULL OR length(coverage_currency) = 3),
          coverage_start_date TEXT NOT NULL,
          coverage_end_date TEXT NOT NULL,
          policy_document_ref TEXT,
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS item_documents (
          item_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          document_type TEXT NOT NULL CHECK (document_type IN ('id', 'contract', 'receipt', 'certificate', 'tax_form', 'other')),
          issuer TEXT,
          document_number_masked TEXT,
          issue_date TEXT,
          expiry_date TEXT,
          storage_path TEXT,
          encryption_envelope_json TEXT,
          metadata_json TEXT,
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
        );
      `);

      // 3. Recurrence Schedules
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS schedules (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          frequency TEXT NOT NULL CHECK (frequency IN ('one_time', 'monthly', 'quarterly', 'yearly')),
          interval_count INTEGER NOT NULL DEFAULT 1 CHECK (interval_count >= 1),
          anchor_day INTEGER NOT NULL CHECK (anchor_day BETWEEN 1 AND 31),
          next_due_date TEXT NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT,
          timezone TEXT NOT NULL DEFAULT 'UTC',
          is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_schedules_active_item ON schedules(item_id) WHERE is_active = 1;
      `);

      // 4. Occurrences
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS occurrences (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          schedule_id TEXT,
          due_date TEXT NOT NULL,
          nominal_amount_minor INTEGER CHECK (nominal_amount_minor IS NULL OR (nominal_amount_minor >= 0 AND nominal_amount_minor <= 1000000000000)),
          currency TEXT NOT NULL DEFAULT 'INR' CHECK (length(currency) = 3),
          lifecycle_status TEXT NOT NULL DEFAULT 'open' CHECK (lifecycle_status IN ('open', 'completed', 'skipped', 'cancelled')),
          completed_at TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
          deleted_at TEXT,
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
          FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE SET NULL ON UPDATE CASCADE
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_occurrences_item_due ON occurrences(item_id, due_date) WHERE is_deleted = 0;
        CREATE INDEX IF NOT EXISTS idx_occurrences_user_due ON occurrences(user_id, due_date, lifecycle_status);
      `);

      // 5. Payments & Refund Ledger
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS payments (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          occurrence_id TEXT,
          transaction_type TEXT NOT NULL CHECK (transaction_type IN ('payment', 'refund')),
          original_payment_id TEXT,
          amount_minor INTEGER NOT NULL CHECK (amount_minor > 0 AND amount_minor <= 1000000000000),
          currency TEXT NOT NULL CHECK (length(currency) = 3),
          paid_at TEXT,
          status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
          payment_method TEXT,
          reference_number TEXT,
          receipt_url TEXT,
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
          deleted_at TEXT,
          CHECK (
            (transaction_type = 'payment' AND original_payment_id IS NULL) OR
            (transaction_type = 'refund' AND original_payment_id IS NOT NULL)
          ),
          CHECK (
            (status = 'succeeded' AND paid_at IS NOT NULL) OR
            (status != 'succeeded')
          ),
          FOREIGN KEY (item_id, user_id) REFERENCES life_items(id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
          FOREIGN KEY (occurrence_id) REFERENCES occurrences(id) ON DELETE RESTRICT ON UPDATE CASCADE,
          FOREIGN KEY (original_payment_id) REFERENCES payments(id) ON DELETE RESTRICT ON UPDATE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_payments_occurrence ON payments(occurrence_id, status);
        CREATE INDEX IF NOT EXISTS idx_payments_original ON payments(original_payment_id);
      `);

      // 6. Durable Sync Queue
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS sync_queue (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          table_name TEXT NOT NULL,
          record_id TEXT NOT NULL,
          operation TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
          payload_json TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'failed')),
          retry_count INTEGER NOT NULL DEFAULT 0,
          last_error TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue(user_id, status, created_at);
      `);

      // 7. Relational Integrity Triggers
      await db.execAsync(`
        -- Type verification triggers on extension tables
        CREATE TRIGGER IF NOT EXISTS trg_item_subscriptions_validate_type
        BEFORE INSERT ON item_subscriptions
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_subscriptions can only reference life_items of type subscription.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'subscription'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_warranties_validate_type
        BEFORE INSERT ON item_warranties
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_warranties can only reference life_items of type warranty.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'warranty'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_bills_validate_type
        BEFORE INSERT ON item_bills
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_bills can only reference life_items of type bill.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'bill'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_insurances_validate_type
        BEFORE INSERT ON item_insurances
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_insurances can only reference life_items of type insurance.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'insurance'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_documents_validate_type
        BEFORE INSERT ON item_documents
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_documents can only reference life_items of type document.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'document'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_life_items_immutable_type
        BEFORE UPDATE OF type ON life_items
        FOR EACH ROW
        WHEN NEW.type != OLD.type
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: life_items type is immutable.');
        END;

        -- Type verification triggers on extension table UPDATEs (item_id, user_id)
        CREATE TRIGGER IF NOT EXISTS trg_item_subscriptions_validate_type_update
        BEFORE UPDATE OF item_id, user_id ON item_subscriptions
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_subscriptions can only reference life_items of type subscription.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'subscription'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_warranties_validate_type_update
        BEFORE UPDATE OF item_id, user_id ON item_warranties
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_warranties can only reference life_items of type warranty.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'warranty'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_bills_validate_type_update
        BEFORE UPDATE OF item_id, user_id ON item_bills
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_bills can only reference life_items of type bill.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'bill'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_insurances_validate_type_update
        BEFORE UPDATE OF item_id, user_id ON item_insurances
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_insurances can only reference life_items of type insurance.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'insurance'
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_item_documents_validate_type_update
        BEFORE UPDATE OF item_id, user_id ON item_documents
        FOR EACH ROW
        BEGIN
          SELECT RAISE(ABORT, 'Type Error: item_documents can only reference life_items of type document.')
          WHERE NOT EXISTS (
            SELECT 1 FROM life_items WHERE id = NEW.item_id AND type = 'document'
          );
        END;

        -- Enforce occurrence schedule belongs to the same item and user
        CREATE TRIGGER IF NOT EXISTS trg_occurrences_validate_schedule_insert
        BEFORE INSERT ON occurrences
        FOR EACH ROW
        WHEN NEW.schedule_id IS NOT NULL
        BEGIN
          SELECT RAISE(ABORT, 'Integrity Error: Occurrence schedule_id does not belong to the same item and user.')
          WHERE NOT EXISTS (
            SELECT 1 FROM schedules
            WHERE id = NEW.schedule_id
              AND item_id = NEW.item_id
              AND user_id = NEW.user_id
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_occurrences_validate_schedule_update
        BEFORE UPDATE OF schedule_id, item_id ON occurrences
        FOR EACH ROW
        WHEN NEW.schedule_id IS NOT NULL
        BEGIN
          SELECT RAISE(ABORT, 'Integrity Error: Occurrence schedule_id does not belong to the same item.')
          WHERE NOT EXISTS (
            SELECT 1 FROM schedules
            WHERE id = NEW.schedule_id
              AND item_id = NEW.item_id
          );
        END;

        -- Enforce payment occurrence belongs to the same item and user
        CREATE TRIGGER IF NOT EXISTS trg_payments_validate_occurrence_insert
        BEFORE INSERT ON payments
        FOR EACH ROW
        WHEN NEW.occurrence_id IS NOT NULL
        BEGIN
          SELECT RAISE(ABORT, 'Integrity Error: Payment occurrence_id does not belong to the same item and user.')
          WHERE NOT EXISTS (
            SELECT 1 FROM occurrences
            WHERE id = NEW.occurrence_id
              AND item_id = NEW.item_id
              AND user_id = NEW.user_id
          );
        END;

        CREATE TRIGGER IF NOT EXISTS trg_payments_validate_occurrence_update
        BEFORE UPDATE OF occurrence_id, item_id ON payments
        FOR EACH ROW
        WHEN NEW.occurrence_id IS NOT NULL
        BEGIN
          SELECT RAISE(ABORT, 'Integrity Error: Payment occurrence_id does not belong to the same item.')
          WHERE NOT EXISTS (
            SELECT 1 FROM occurrences
            WHERE id = NEW.occurrence_id
              AND item_id = NEW.item_id
          );
        END;

        -- Enforce refund integrity on insert
        CREATE TRIGGER IF NOT EXISTS trg_payments_validate_refund_insert
        BEFORE INSERT ON payments
        FOR EACH ROW
        WHEN NEW.transaction_type = 'refund'
        BEGIN
          SELECT RAISE(ABORT, 'Refund Error: original_payment_id must reference a succeeded payment.')
          WHERE NOT EXISTS (
            SELECT 1 FROM payments
            WHERE id = NEW.original_payment_id
              AND transaction_type = 'payment'
              AND status = 'succeeded'
              AND is_deleted = 0
          );

          SELECT RAISE(ABORT, 'Refund Error: Item, user, or occurrence mismatch between refund and original payment.')
          WHERE NOT EXISTS (
            SELECT 1 FROM payments
            WHERE id = NEW.original_payment_id
              AND item_id = NEW.item_id
              AND user_id = NEW.user_id
              AND (
                (occurrence_id IS NULL AND NEW.occurrence_id IS NULL) OR
                (occurrence_id = NEW.occurrence_id)
              )
          );

          SELECT RAISE(ABORT, 'Refund Error: Currency mismatch with original payment.')
          WHERE NOT EXISTS (
            SELECT 1 FROM payments
            WHERE id = NEW.original_payment_id
              AND currency = NEW.currency
          );

          SELECT RAISE(ABORT, 'Refund Error: Cumulative refunds exceed the original payment amount.')
          WHERE NEW.status = 'succeeded' AND (
            SELECT COALESCE(SUM(amount_minor), 0) + NEW.amount_minor
            FROM payments
            WHERE original_payment_id = NEW.original_payment_id
              AND transaction_type = 'refund'
              AND status = 'succeeded'
              AND is_deleted = 0
          ) > (
            SELECT amount_minor
            FROM payments
            WHERE id = NEW.original_payment_id
          );
        END;

        -- Enforce refund integrity on update to succeeded
        CREATE TRIGGER IF NOT EXISTS trg_payments_validate_refund_update
        BEFORE UPDATE ON payments
        FOR EACH ROW
        WHEN NEW.transaction_type = 'refund' AND NEW.status = 'succeeded'
        BEGIN
          SELECT RAISE(ABORT, 'Refund Error: original_payment_id must reference a succeeded payment.')
          WHERE NOT EXISTS (
            SELECT 1 FROM payments
            WHERE id = NEW.original_payment_id
              AND transaction_type = 'payment'
              AND status = 'succeeded'
              AND is_deleted = 0
          );

          SELECT RAISE(ABORT, 'Refund Error: Item, user, or occurrence mismatch between refund and original payment.')
          WHERE NOT EXISTS (
            SELECT 1 FROM payments
            WHERE id = NEW.original_payment_id
              AND item_id = NEW.item_id
              AND user_id = NEW.user_id
              AND (
                (occurrence_id IS NULL AND NEW.occurrence_id IS NULL) OR
                (occurrence_id = NEW.occurrence_id)
              )
          );

          SELECT RAISE(ABORT, 'Refund Error: Currency mismatch with original payment.')
          WHERE NOT EXISTS (
            SELECT 1 FROM payments
            WHERE id = NEW.original_payment_id
              AND currency = NEW.currency
          );

          SELECT RAISE(ABORT, 'Refund Error: Cumulative refunds exceed the original payment amount.')
          WHERE (
            SELECT COALESCE(SUM(amount_minor), 0) + NEW.amount_minor
            FROM payments
            WHERE original_payment_id = NEW.original_payment_id
              AND transaction_type = 'refund'
              AND status = 'succeeded'
              AND is_deleted = 0
              AND id != OLD.id
          ) > (
            SELECT amount_minor
            FROM payments
            WHERE id = NEW.original_payment_id
          );
        END;

        -- Protect settled financial transactions from mutation (allows user_id account-linking cascade)
        CREATE TRIGGER IF NOT EXISTS trg_payments_immutable_settled
        BEFORE UPDATE ON payments
        FOR EACH ROW
        WHEN OLD.status = 'succeeded'
        BEGIN
          SELECT RAISE(ABORT, 'Ledger Error: Succeeded financial transactions are immutable.')
          WHERE NEW.amount_minor != OLD.amount_minor
             OR NEW.currency != OLD.currency
             OR NEW.status != 'succeeded'
             OR NEW.transaction_type != OLD.transaction_type
             OR NEW.original_payment_id IS NOT OLD.original_payment_id
             OR NEW.occurrence_id IS NOT OLD.occurrence_id
             OR NEW.item_id != OLD.item_id
             OR NEW.is_deleted != OLD.is_deleted;
        END;

        -- Prevent physical hard deletion of settled transactions
        CREATE TRIGGER IF NOT EXISTS trg_payments_prevent_hard_delete
        BEFORE DELETE ON payments
        FOR EACH ROW
        WHEN OLD.status = 'succeeded'
        BEGIN
          SELECT RAISE(ABORT, 'Ledger Error: Hard deletion of settled transactions is prohibited. Soft-delete or issue a refund.');
        END;
      `);

      // 8. Derived Occurrence Settlement View
      await db.execAsync(`
        CREATE VIEW IF NOT EXISTS v_occurrence_settlement AS
        WITH occurrence_payments AS (
          SELECT
            p.occurrence_id,
            COALESCE(SUM(CASE WHEN p.transaction_type = 'payment' AND p.status = 'succeeded' AND p.is_deleted = 0 THEN p.amount_minor ELSE 0 END), 0) AS total_paid_minor,
            COALESCE(SUM(CASE WHEN p.transaction_type = 'refund' AND p.status = 'succeeded' AND p.is_deleted = 0 THEN p.amount_minor ELSE 0 END), 0) AS total_refunded_minor
          FROM payments p
          WHERE p.occurrence_id IS NOT NULL
          GROUP BY p.occurrence_id
        )
        SELECT
          o.id AS occurrence_id,
          o.item_id,
          o.user_id,
          o.due_date,
          o.lifecycle_status,
          o.nominal_amount_minor,
          o.currency,
          COALESCE(op.total_paid_minor, 0) AS total_paid_minor,
          COALESCE(op.total_refunded_minor, 0) AS total_refunded_minor,
          (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) AS net_paid_minor,
          CASE
            WHEN (o.nominal_amount_minor IS NULL OR o.nominal_amount_minor = 0)
             AND COALESCE(op.total_paid_minor, 0) = 0 THEN 'non_financial'

            WHEN (o.nominal_amount_minor IS NULL OR o.nominal_amount_minor = 0)
             AND (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) > 0 THEN 'overpaid'

            WHEN COALESCE(op.total_paid_minor, 0) > 0
             AND (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) = 0 THEN 'refunded'

            WHEN o.nominal_amount_minor > 0
             AND COALESCE(op.total_paid_minor, 0) = 0 THEN 'unpaid'

            WHEN o.nominal_amount_minor > 0
             AND (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) > 0
             AND (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) < o.nominal_amount_minor THEN 'partially_paid'

            WHEN o.nominal_amount_minor > 0
             AND (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) = o.nominal_amount_minor THEN 'paid'

            WHEN o.nominal_amount_minor > 0
             AND (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)) > o.nominal_amount_minor THEN 'overpaid'

            ELSE 'unpaid'
          END AS settlement_status,
          CASE
            WHEN o.nominal_amount_minor IS NULL OR o.nominal_amount_minor = 0 THEN 0
            ELSE MAX(0, o.nominal_amount_minor - (COALESCE(op.total_paid_minor, 0) - COALESCE(op.total_refunded_minor, 0)))
          END AS outstanding_balance_minor
        FROM occurrences o
        LEFT JOIN occurrence_payments op ON o.id = op.occurrence_id;
      `);
    },
  },
  {
    version: 2,
    name: '002_brand_identity_columns',
    up: async (db) => {
      const cols = await db.getAllAsync(`PRAGMA table_info(life_items);`);
      const existing = new Set((cols || []).map((c) => c.name));

      if (!existing.has('brand_name')) {
        await db.execAsync(`ALTER TABLE life_items ADD COLUMN brand_name TEXT;`);
      }
      if (!existing.has('brand_domain')) {
        await db.execAsync(`ALTER TABLE life_items ADD COLUMN brand_domain TEXT;`);
      }
      if (!existing.has('brand_logo_url')) {
        await db.execAsync(`ALTER TABLE life_items ADD COLUMN brand_logo_url TEXT;`);
      }
      if (!existing.has('brand_source')) {
        await db.execAsync(`ALTER TABLE life_items ADD COLUMN brand_source TEXT;`);
      }

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS brand_cache (
          query_key TEXT PRIMARY KEY,
          brand_name TEXT,
          brand_domain TEXT,
          brand_logo_url TEXT,
          brand_source TEXT,
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
      `);
    },
  },
];

/**
 * Runs pending schema migrations transactionally.
 */
export async function runMigrations(db) {
  // Ensure migration tracker table exists
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS _schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const rows = await db.getAllAsync('SELECT version FROM _schema_migrations ORDER BY version ASC;');
  const appliedVersions = new Set(rows.map((r) => r.version));

  for (const migration of MIGRATIONS) {
    if (!appliedVersions.has(migration.version)) {
      console.log(`[DB Migration] Applying migration v${migration.version}: ${migration.name}...`);
      await db.withTransactionAsync(async () => {
        await migration.up(db);
        await db.runAsync(
          'INSERT INTO _schema_migrations (version, applied_at) VALUES (?, strftime("%Y-%m-%dT%H:%M:%fZ", "now"));',
          [migration.version]
        );
      });
      console.log(`[DB Migration] Migration v${migration.version} applied successfully.`);
    }
  }
}

/**
 * Returns highest schema version applied.
 */
export async function getSchemaVersion(db) {
  try {
    const row = await db.getFirstAsync('SELECT MAX(version) as version FROM _schema_migrations;');
    return row?.version || 0;
  } catch {
    return 0;
  }
}
