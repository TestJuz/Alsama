ALTER TABLE reservations ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'unspecified' CHECK(payment_method IN ('unspecified','payment_link','card','sinpe','bank_transfer','cash','other'));
ALTER TABLE reservations ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unrecorded' CHECK(payment_status IN ('unrecorded','link_sent','pending_payment','paid','cancelled_provider','cancelled_customer','cancelled_alsama','alsama','other'));
ALTER TABLE reservations ADD COLUMN payment_version INTEGER NOT NULL DEFAULT 0 CHECK(payment_version>=0);
CREATE TABLE IF NOT EXISTS crm_payment_audit(id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT NOT NULL REFERENCES reservations(reference), actor TEXT NOT NULL, previous_method TEXT NOT NULL, next_method TEXT NOT NULL, previous_status TEXT NOT NULL, next_status TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS crm_payment_audit_reference ON crm_payment_audit(reference,id);
CREATE INDEX IF NOT EXISTS reservations_payment_status ON reservations(payment_status,created_at);
