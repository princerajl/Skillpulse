-- Skills Pulse: profile management tables (run once in the "skillpulse" database)
-- Safe to re-run. Does NOT touch your existing data.
-- Assumes users.id is an INTEGER/SERIAL. If it is UUID, do not run this - tell your mentor/Claude.

-- 1) New profile columns on the existing users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone      VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS location   TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS headline   TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio        TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 2) Enums
DO $$ BEGIN
  CREATE TYPE "SkillType" AS ENUM ('TECHNICAL', 'NON_TECHNICAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SkillLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3) Education (one row per user)
CREATE TABLE IF NOT EXISTS education (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  college_name    TEXT NOT NULL,
  degree          TEXT NOT NULL,
  branch          TEXT NOT NULL,
  study_year      INTEGER NOT NULL,
  graduation_year INTEGER NOT NULL,
  created_at      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4) Skills
CREATE TABLE IF NOT EXISTS skills (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  type       "SkillType" NOT NULL,
  level      "SkillLevel",
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, name)
);
CREATE INDEX IF NOT EXISTS skills_user_id_idx ON skills(user_id);

-- 5) Experience
CREATE TABLE IF NOT EXISTS experiences (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company     TEXT NOT NULL,
  role        TEXT NOT NULL,
  start_date  DATE NOT NULL,
  end_date    DATE,
  is_current  BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT,
  created_at  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS experiences_user_id_idx ON experiences(user_id);

-- 6) Projects
CREATE TABLE IF NOT EXISTS projects (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  description  TEXT NOT NULL,
  technologies TEXT[] NOT NULL,
  project_url  TEXT,
  created_at   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS projects_user_id_idx ON projects(user_id);
