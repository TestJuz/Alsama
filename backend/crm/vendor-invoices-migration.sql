CREATE TABLE IF NOT EXISTS crm_vendor_invoices (
 id TEXT PRIMARY KEY,
 reservation_reference TEXT REFERENCES reservations(reference),
 item_index INTEGER,
 service_name TEXT,
 service_date TEXT,
 provider TEXT NOT NULL DEFAULT '',
 invoice_number TEXT NOT NULL DEFAULT '',
 payment_reference TEXT NOT NULL DEFAULT '',
 payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN ('pending','paid','not_applicable')),
 payment_method TEXT NOT NULL DEFAULT 'unspecified' CHECK(payment_method IN ('unspecified','payment_link','card','sinpe','bank_transfer','cash','other')),
 paid_on TEXT,
 amount_cents INTEGER CHECK(amount_cents IS NULL OR amount_cents BETWEEN 0 AND 1000000000),
 currency TEXT NOT NULL CHECK(currency IN ('CRC','USD')),
 note TEXT NOT NULL DEFAULT '',
 version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 updated_by TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(reservation_reference,item_index),
 CHECK((reservation_reference IS NULL AND item_index IS NULL AND service_name IS NOT NULL AND service_date IS NOT NULL)
  OR (reservation_reference IS NOT NULL AND item_index BETWEEN 0 AND 999 AND service_name IS NULL AND service_date IS NULL)),
 CHECK(payment_status<>'paid' OR (length(provider)>0 AND paid_on IS NOT NULL AND payment_method<>'unspecified' AND amount_cents IS NOT NULL))
);
