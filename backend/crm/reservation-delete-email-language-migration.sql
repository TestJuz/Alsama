ALTER TABLE reservations ADD COLUMN deleted_at TEXT;
ALTER TABLE reservations ADD COLUMN deleted_by TEXT;
CREATE INDEX IF NOT EXISTS reservations_active_created ON reservations(deleted_at,created_at);
ALTER TABLE crm_payment_receipt ADD COLUMN language TEXT NOT NULL DEFAULT 'en' CHECK(language IN ('en','es'));
