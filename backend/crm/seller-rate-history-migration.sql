CREATE TABLE IF NOT EXISTS crm_seller_rate_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id INTEGER NOT NULL REFERENCES crm_sellers(id),
  general_bps INTEGER NOT NULL CHECK(general_bps BETWEEN 0 AND 10000),
  private_bps INTEGER NOT NULL CHECK(private_bps BETWEEN 0 AND 10000),
  effective_at TEXT NOT NULL DEFAULT (datetime('now','+1 second'))
);
CREATE INDEX IF NOT EXISTS crm_seller_rate_history_lookup
  ON crm_seller_rate_history(seller_id,effective_at DESC,id DESC);
