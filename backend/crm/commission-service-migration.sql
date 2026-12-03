ALTER TABLE crm_commissions ADD COLUMN general_cents INTEGER CHECK(general_cents BETWEEN 0 AND 100000000);
ALTER TABLE crm_commissions ADD COLUMN private_cents INTEGER CHECK(private_cents BETWEEN 0 AND 100000000);
