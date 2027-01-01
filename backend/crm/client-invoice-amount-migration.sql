-- Add real client sale amounts independently of catalog prices and supplier costs.
-- Apply once, checking table_info before retrying a partially applied migration.
ALTER TABLE crm_vendor_invoices ADD COLUMN client_amount_cents INTEGER CHECK(client_amount_cents IS NULL OR client_amount_cents BETWEEN 0 AND 1000000000);
ALTER TABLE crm_vendor_invoices ADD COLUMN client_currency TEXT CHECK(client_currency IS NULL OR client_currency IN ('USD','CRC'));
