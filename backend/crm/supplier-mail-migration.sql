CREATE TABLE IF NOT EXISTS crm_supplier_mail (
 id TEXT PRIMARY KEY, reference TEXT NOT NULL REFERENCES reservations(reference),
 recipient TEXT NOT NULL, actor TEXT NOT NULL, item_indexes TEXT NOT NULL, language TEXT NOT NULL CHECK(language IN ('es','en')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','retry','accepted','failed')),
 attempts INTEGER NOT NULL DEFAULT 0, lease_until TEXT, provider_id TEXT, last_error TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS crm_supplier_mail_ref ON crm_supplier_mail(reference,created_at);
CREATE INDEX IF NOT EXISTS crm_supplier_mail_recipient ON crm_supplier_mail(recipient,created_at);
