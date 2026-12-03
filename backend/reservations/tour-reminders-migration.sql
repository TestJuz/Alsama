CREATE INDEX IF NOT EXISTS reservations_tour_reminder_candidates ON reservations(status,payment_status) WHERE status='confirmed' AND payment_status='paid';

CREATE TABLE IF NOT EXISTS reservation_tour_reminders (
  reference TEXT NOT NULL REFERENCES reservations(reference),
  service_day TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  due_epoch INTEGER NOT NULL,
  created_epoch INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','retry','accepted','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_epoch INTEGER NOT NULL DEFAULT 0,
  lease_until_epoch INTEGER,
  accepted_epoch INTEGER,
  last_error TEXT,
  PRIMARY KEY(reference,service_day)
);
CREATE INDEX IF NOT EXISTS reservation_tour_reminders_created ON reservation_tour_reminders(created_epoch);
