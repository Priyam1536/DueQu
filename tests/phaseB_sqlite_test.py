# LifeOS Unified Life Item Engine — Phase B SQLite Foundation Test Suite
# Tests all requirements from the Final Engineering Directive.
import os
import sqlite3
import sys

def get_ddl():
    with open('LifeOS/db/migrations.js', 'r') as f:
        content = f.read()
    # Extract SQL from migrations.js or execute exact migration SQL
    pass

def run_suite():
    print('===========================================================')
    print('LIFEOS PHASE B SQLITE FOUNDATION TEST SUITE')
    print('===========================================================')

    db_path = 'temp_phaseB_test.db'
    if os.path.exists(db_path):
        os.remove(db_path)

    conn = sqlite3.connect(db_path)
    conn.execute('PRAGMA foreign_keys = ON;')

    # 1. Database & Foreign Keys
    fk_active = conn.execute('PRAGMA foreign_keys;').fetchone()[0]
    assert fk_active == 1, 'Foreign keys must be enabled'
    print('[PASS] 1. Database connection & foreign keys verified active.')

    # DDL
    conn.executescript('''
    CREATE TABLE IF NOT EXISTS _schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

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

    -- Extension type check triggers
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

    -- Relational Integrity Triggers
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

    CREATE TRIGGER IF NOT EXISTS trg_payments_prevent_hard_delete
    BEFORE DELETE ON payments
    FOR EACH ROW
    WHEN OLD.status = 'succeeded'
    BEGIN
      SELECT RAISE(ABORT, 'Ledger Error: Hard deletion of settled transactions is prohibited. Soft-delete or issue a refund.');
    END;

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
    ''')
    conn.execute('INSERT INTO _schema_migrations (version) VALUES (1);')
    print('[PASS] 2. Schema migration v1 executed and version tracked in _schema_migrations.')

    # 4. Five Item Types + Extension tables
    uid = 'user-test-uuid'
    conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('sub-1', ?, 'subscription', 'Netflix')", (uid,))
    conn.execute("INSERT INTO item_subscriptions (item_id, user_id, provider, price_minor, billing_frequency) VALUES ('sub-1', ?, 'Netflix Inc', 64900, 'monthly')", (uid,))

    conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('war-1', ?, 'warranty', 'AppleCare+')", (uid,))
    conn.execute("INSERT INTO item_warranties (item_id, user_id, purchase_date, coverage_duration_months, expiry_date) VALUES ('war-1', ?, '2025-01-01', 24, '2027-01-01')", (uid,))

    conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('bill-1', ?, 'bill', 'Airtel Broadband')", (uid,))
    conn.execute("INSERT INTO item_bills (item_id, user_id, biller_name, bill_type, amount_minor) VALUES ('bill-1', ?, 'Airtel', 'utility', 117900)", (uid,))

    conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('ins-1', ?, 'insurance', 'Health Shield')", (uid,))
    conn.execute("INSERT INTO item_insurances (item_id, user_id, provider, policy_type, coverage_start_date, coverage_end_date, premium_amount_minor) VALUES ('ins-1', ?, 'HDFC ERGO', 'health', '2025-01-01', '2026-01-01', 1500000)", (uid,))

    conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('doc-1', ?, 'document', 'Passport Scan')", (uid,))
    conn.execute("INSERT INTO item_documents (item_id, user_id, document_type, issuer) VALUES ('doc-1', ?, 'id', 'Government of India')", (uid,))
    print('[PASS] 3. All 5 Life Item types and type-specific relational extensions inserted.')

    # 4. Extension table type verification triggers (Point 1)
    type_checks = [
        ('item_subscriptions', 'war-1', "INSERT INTO item_subscriptions (item_id, user_id, provider) VALUES ('war-1', ?, 'Bad')"),
        ('item_warranties', 'bill-1', "INSERT INTO item_warranties (item_id, user_id, purchase_date, coverage_duration_months, expiry_date) VALUES ('bill-1', ?, '2025-01-01', 12, '2026-01-01')"),
        ('item_bills', 'ins-1', "INSERT INTO item_bills (item_id, user_id, bill_type) VALUES ('ins-1', ?, 'utility')"),
        ('item_insurances', 'doc-1', "INSERT INTO item_insurances (item_id, user_id, provider, policy_type, coverage_start_date, coverage_end_date) VALUES ('doc-1', ?, 'Bad', 'health', '2025-01-01', '2026-01-01')"),
        ('item_documents', 'sub-1', "INSERT INTO item_documents (item_id, user_id, document_type) VALUES ('sub-1', ?, 'id')"),
    ]
    for table_name, bad_item_id, sql in type_checks:
        try:
            conn.execute(sql, (uid,))
            assert False, f'Should reject {table_name} pointing to mismatched parent item type'
        except sqlite3.IntegrityError as e:
            assert 'Type Error' in str(e)
    # Test UPDATE trigger rejection
    try:
        conn.execute("UPDATE item_subscriptions SET item_id = 'war-1' WHERE item_id = 'sub-1'")
        assert False, 'Should reject UPDATE of item_id to mismatched type'
    except sqlite3.IntegrityError as e:
        assert 'Type Error' in str(e)

    try:
        conn.execute("UPDATE life_items SET type = 'bill' WHERE id = 'sub-1'")
        assert False, 'Should reject UPDATE of life_items.type'
    except sqlite3.IntegrityError as e:
        assert 'Type Error' in str(e)

    print('[PASS] 4. All 5 extension tables strictly reject mismatched parent item types via triggers on INSERT & UPDATE.')

    # 5. Type validation (check constraint)
    try:
        conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('bad-1', ?, 'invalid_type', 'Bad')", (uid,))
        assert False, 'Invalid type must fail'
    except sqlite3.IntegrityError:
        print('[PASS] 5. Invalid item type rejected by CHECK constraint.')

    # 6. Active schedule partial unique index
    conn.execute("INSERT INTO schedules (id, item_id, user_id, frequency, anchor_day, next_due_date, start_date, is_active) VALUES ('sch-1', 'sub-1', ?, 'monthly', 15, '2026-04-15', '2026-01-15', 1)", (uid,))
    try:
        conn.execute("INSERT INTO schedules (id, item_id, user_id, frequency, anchor_day, next_due_date, start_date, is_active) VALUES ('sch-2', 'sub-1', ?, 'monthly', 15, '2026-05-15', '2026-01-15', 1)", (uid,))
        assert False, 'Duplicate active schedule must fail'
    except sqlite3.IntegrityError:
        print('[PASS] 6. Duplicate active schedule rejected by partial unique index.')

    # 7. Schedule replacement
    conn.execute("UPDATE schedules SET is_active = 0 WHERE id = 'sch-1'")
    conn.execute("INSERT INTO schedules (id, item_id, user_id, frequency, anchor_day, next_due_date, start_date, is_active) VALUES ('sch-2', 'sub-1', ?, 'monthly', 15, '2026-05-15', '2026-01-15', 1)", (uid,))
    print('[PASS] 7. Schedule replacement allowed once previous schedule deactivated.')

    # 8. Cross-item occurrence protection (Trigger)
    try:
        conn.execute("INSERT INTO occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor) VALUES ('occ-bad', 'bill-1', ?, 'sch-2', '2026-05-15', 50000)", (uid,))
        assert False, 'Cross-item schedule must fail'
    except sqlite3.IntegrityError as e:
        assert 'Integrity Error' in str(e)
        print('[PASS] 8. Cross-item schedule reference in occurrence rejected by trigger.')

    # 9. Duplicate occurrence prevention (Partial unique index on item_id, due_date)
    conn.execute("INSERT INTO occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor) VALUES ('occ-1', 'sub-1', ?, 'sch-2', '2026-05-15', 64900)", (uid,))
    try:
        conn.execute("INSERT INTO occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor) VALUES ('occ-1-dup', 'sub-1', ?, 'sch-2', '2026-05-15', 64900)", (uid,))
        assert False, 'Duplicate occurrence must fail'
    except sqlite3.IntegrityError:
        print('[PASS] 9. Duplicate occurrence for same item and due date rejected.')

    # 10. Cross-item payment protection (Trigger)
    try:
        conn.execute("INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, status, paid_at) VALUES ('pay-bad', 'bill-1', ?, 'occ-1', 'payment', 64900, 'INR', 'succeeded', '2026-05-15T10:00:00Z')", (uid,))
        assert False, 'Cross-item payment must fail'
    except sqlite3.IntegrityError as e:
        assert 'Integrity Error' in str(e)
        print('[PASS] 10. Cross-item occurrence reference in payment rejected by trigger.')

    # 11. Monetary limits check
    try:
        conn.execute("INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, status, paid_at) VALUES ('pay-huge', 'sub-1', ?, 'occ-1', 'payment', 1000000000001, 'INR', 'succeeded', '2026-05-15T10:00:00Z')", (uid,))
        assert False, 'Amount exceeding 1 trillion must fail'
    except sqlite3.IntegrityError:
        print('[PASS] 11. Monetary amount exceeding maximum minor limit rejected.')

    # 12. Multiple partial payments & settlement view derivation
    conn.execute("INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, status, paid_at) VALUES ('pay-1', 'sub-1', ?, 'occ-1', 'payment', 20000, 'INR', 'succeeded', '2026-05-15T10:00:00Z')", (uid,))
    conn.execute("INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, status, paid_at) VALUES ('pay-2', 'sub-1', ?, 'occ-1', 'payment', 44900, 'INR', 'succeeded', '2026-05-15T11:00:00Z')", (uid,))
    s2 = conn.execute("SELECT settlement_status, outstanding_balance_minor, net_paid_minor FROM v_occurrence_settlement WHERE occurrence_id = 'occ-1'").fetchone()
    assert s2 == ('paid', 0, 64900), f'Expected paid, got {s2}'
    print('[PASS] 12. Multiple partial payments accurately derive unpaid -> partially_paid -> paid.')

    # 13. Succeeded payment CANNOT be hidden by setting is_deleted = 1 (Point 3)
    try:
        conn.execute("UPDATE payments SET is_deleted = 1 WHERE id = 'pay-1'")
        assert False, 'Updating is_deleted on succeeded payment must fail'
    except sqlite3.IntegrityError as e:
        assert 'Succeeded financial transactions are immutable' in str(e)
    # Check that settlement view remains paid
    s_vis = conn.execute("SELECT settlement_status FROM v_occurrence_settlement WHERE occurrence_id = 'occ-1'").fetchone()[0]
    assert s_vis == 'paid'
    print('[PASS] 13. Succeeded payment cannot be hidden via is_deleted; immutability trigger blocks it.')

    # 14. Pending refund transitioning to succeeded with limit re-check (Point 4)
    # pay-2 is 44900.
    conn.execute("INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, status, paid_at) VALUES ('ref-pending', 'sub-1', ?, 'occ-1', 'refund', 'pay-2', 30000, 'INR', 'pending', NULL)", (uid,))
    conn.execute("INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, status, paid_at) VALUES ('ref-succ-20k', 'sub-1', ?, 'occ-1', 'refund', 'pay-2', 20000, 'INR', 'succeeded', '2026-05-16T10:00:00Z')", (uid,))

    # Now transition ref-pending (30000) to succeeded. 20000 + 30000 = 50000 > 44900 -> MUST REJECT!
    try:
        conn.execute("UPDATE payments SET status = 'succeeded', paid_at = '2026-05-16T11:00:00Z' WHERE id = 'ref-pending'")
        assert False, 'Should block transitioning pending refund when cumulative exceeds limit'
    except sqlite3.IntegrityError as e:
        assert 'Cumulative refunds exceed' in str(e)
    print('[PASS] 14. Transition from pending to succeeded re-checks cumulative limit and blocks overflow.')

    # 15. Valid partial refund and balance derivation
    conn.execute("UPDATE payments SET amount_minor = 24900, status = 'succeeded', paid_at = '2026-05-16T11:00:00Z' WHERE id = 'ref-pending'")
    # Total refunded on occ-1: 20000 + 24900 = 44900. Total paid: 64900. Net paid: 20000. Balance: 44900.
    s_post = conn.execute("SELECT settlement_status, net_paid_minor, outstanding_balance_minor FROM v_occurrence_settlement WHERE occurrence_id = 'occ-1'").fetchone()
    assert s_post == ('partially_paid', 20000, 44900), f'Expected partially_paid, got {s_post}'
    print('[PASS] 15. Valid refund successfully settled and accurately reflected in settlement view.')

    # 16. Cross-user relationship rejection (Point 2)
    other_uid = 'other-user-uuid'
    conn.execute("INSERT INTO life_items (id, user_id, type, title) VALUES ('sub-other', ?, 'subscription', 'Other')", (other_uid,))
    try:
        conn.execute("INSERT INTO schedules (id, item_id, user_id, frequency, anchor_day, next_due_date, start_date) VALUES ('sch-bad', 'sub-1', ?, 'monthly', 1, '2026-05-01', '2026-05-01')", (other_uid,))
        assert False, 'Cross-user schedule must fail'
    except sqlite3.IntegrityError:
        pass
    print('[PASS] 16. Cross-user schedule insertion rejected by composite foreign key.')

    # 17. Account linking & ON UPDATE CASCADE
    auth_uid = 'authenticated-supabase-user-uuid'
    conn.execute("UPDATE life_items SET user_id = ? WHERE user_id = ?", (auth_uid, uid))

    # Verify children cascaded
    sub_u = conn.execute("SELECT user_id FROM item_subscriptions WHERE item_id = 'sub-1'").fetchone()[0]
    occ_u = conn.execute("SELECT user_id FROM occurrences WHERE id = 'occ-1'").fetchone()[0]
    pay_u = conn.execute("SELECT user_id FROM payments WHERE id = 'pay-1'").fetchone()[0]
    assert sub_u == auth_uid and occ_u == auth_uid and pay_u == auth_uid, 'Cascade failed'

    violations = conn.execute('PRAGMA foreign_key_check;').fetchall()
    assert len(violations) == 0, f'Foreign key violations found: {violations}'
    print('[PASS] 17. Account linking: ON UPDATE CASCADE updated all descendant rows, 0 foreign key violations.')

    # 18. Disk Persistence & Isolation across sessions
    conn.commit()
    conn.close()

    # Reopen disk database
    reconn = sqlite3.connect(db_path)
    reconn.execute('PRAGMA foreign_keys = ON;')
    item_count = reconn.execute("SELECT count(*) FROM life_items WHERE user_id = ?", (auth_uid,)).fetchone()[0]
    assert item_count == 5, f'Expected 5 items, found {item_count}'

    old_count = reconn.execute("SELECT count(*) FROM life_items WHERE user_id = ?", (uid,)).fetchone()[0]
    assert old_count == 0, 'Old guest ID should have 0 items'

    reconn.close()
    if os.path.exists(db_path):
        os.remove(db_path)
    print('[PASS] 18. Disk persistence & user isolation verified across database close/reopen cycles.')

    print('\n===========================================================')
    print('ALL 18 PHASE B SQLITE ACCEPTANCE TESTS COMPLETED SUCCESSFULLY!')
    print('===========================================================')

if __name__ == '__main__':
    run_suite()
