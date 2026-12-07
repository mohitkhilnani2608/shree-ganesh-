-- ============================================================================
-- Migration 001: Security, Idempotency, Fee Ledger & Seat Capacity Constraints
-- Database: R Shree Ganesh Placement Services (PostgreSQL 15+ / MySQL 8+ Reference)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- UP MIGRATION (Run inside a transaction when applying to production DB)
-- ----------------------------------------------------------------------------
BEGIN;

-- 1. Replace plaintext credential columns with salted slow-hash storage (bcrypt/argon2id)
ALTER TABLE owner_accounts
  ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255),
  ADD COLUMN IF NOT EXISTS security_pin_hash VARCHAR(255),
  ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT TRUE;

ALTER TABLE candidate_accounts
  ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255),
  ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(32) DEFAULT 'google',
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE;

-- 2. Prevent vacancy seat/stock mismatch & negative seat counts
ALTER TABLE vacancies_db
  ADD COLUMN IF NOT EXISTS openings_remaining INTEGER DEFAULT 1;

ALTER TABLE vacancies_db
  ADD CONSTRAINT chk_vacancies_openings_nonnegative CHECK (openings_remaining >= 0);

-- 3. Duplicate-request protection & payment/fee/refund ledger (1st-month 10-day fee)
CREATE TABLE IF NOT EXISTS job_applications_db (
  id VARCHAR(64) PRIMARY KEY,
  vacancy_id VARCHAR(64) NOT NULL REFERENCES vacancies_db(id) ON DELETE CASCADE,
  candidate_id VARCHAR(64) NOT NULL REFERENCES candidates_personal_db(id) ON DELETE CASCADE,
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Applied',
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_candidate_vacancy UNIQUE (candidate_id, vacancy_id)
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id VARCHAR(64) PRIMARY KEY,
  candidate_id VARCHAR(64) REFERENCES candidates_personal_db(id),
  vacancy_id VARCHAR(64) REFERENCES vacancies_db(id),
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  fee_rule VARCHAR(120) DEFAULT 'First Month 10 Days Salary',
  amount_inr NUMERIC(10,2) NOT NULL CHECK (amount_inr >= 0),
  payment_status VARCHAR(32) NOT NULL CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  gateway_ref VARCHAR(120),
  refund_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Webhook Signature & Redacted Audit Log (never log plaintext secrets/passwords)
CREATE TABLE IF NOT EXISTS webhook_audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  source VARCHAR(64) NOT NULL,
  event_type VARCHAR(80) NOT NULL,
  hmac_signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  redacted_payload_json TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Schema version tracker for safe migrations & rollbacks
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(32) PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_migrations (version) VALUES ('001_security_backup_rollback')
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- ----------------------------------------------------------------------------
-- ROLLBACK SCRIPT (Run inside a transaction ONLY if rolling back 001)
-- ----------------------------------------------------------------------------
-- BEGIN;
-- DELETE FROM schema_migrations WHERE version = '001_security_backup_rollback';
-- DROP TABLE IF EXISTS webhook_audit_logs;
-- DROP TABLE IF EXISTS payment_transactions;
-- DROP TABLE IF EXISTS job_applications_db;
-- ALTER TABLE vacancies_db DROP CONSTRAINT IF EXISTS chk_vacancies_openings_nonnegative;
-- ALTER TABLE vacancies_db DROP COLUMN IF EXISTS openings_remaining;
-- ALTER TABLE candidate_accounts
--   DROP COLUMN IF EXISTS email_verified,
--   DROP COLUMN IF EXISTS auth_provider,
--   DROP COLUMN IF EXISTS password_hash;
-- ALTER TABLE owner_accounts
--   DROP COLUMN IF EXISTS mfa_enabled,
--   DROP COLUMN IF EXISTS security_pin_hash,
--   DROP COLUMN IF EXISTS password_hash;
-- COMMIT;
