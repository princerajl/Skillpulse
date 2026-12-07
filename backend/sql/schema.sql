-- Skill Pulse: tables for Admin Opportunity Management
-- Safe to run multiple times (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  full_name      VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL UNIQUE,
  password_hash  VARCHAR(255)  NOT NULL,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Admin check needs a role. Added to the existing users table without touching other columns.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';

CREATE TABLE IF NOT EXISTS opportunities (
  id               SERIAL PRIMARY KEY,
  title            VARCHAR(255) NOT NULL,
  description      TEXT         NOT NULL,
  organization     VARCHAR(255) NOT NULL,
  type             VARCHAR(30)  NOT NULL CHECK (type IN (
                     'job', 'internship', 'placement', 'hackathon',
                     'competition', 'event', 'government_tender', 'scholarship')),
  location         VARCHAR(255),
  application_link TEXT         NOT NULL,
  deadline         TIMESTAMPTZ,
  status           VARCHAR(20)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_opportunities_type       ON opportunities (type);
CREATE INDEX IF NOT EXISTS idx_opportunities_status     ON opportunities (status);
CREATE INDEX IF NOT EXISTS idx_opportunities_created_at ON opportunities (created_at DESC);
