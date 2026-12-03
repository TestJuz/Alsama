CREATE TABLE IF NOT EXISTS crm_contact_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL REFERENCES reservations(reference),
  actor TEXT NOT NULL,
  email_changed INTEGER NOT NULL CHECK(email_changed IN (0,1)),
  phone_changed INTEGER NOT NULL CHECK(phone_changed IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS crm_contact_audit_reference ON crm_contact_audit(reference,id);
