CREATE TABLE IF NOT EXISTS crm_payment_receipt (
  reference TEXT NOT NULL REFERENCES reservations(reference),
  payment_version INTEGER NOT NULL,
  actor TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','retry')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(reference,payment_version)
);
