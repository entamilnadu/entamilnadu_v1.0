-- Disposable Supabase auth contract for My Connect PostgreSQL integration tests.
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb);
INSERT INTO auth.users(id,email) VALUES ('10000000-0000-4000-8000-000000000001','sender-a@example.test'),('10000000-0000-4000-8000-000000000002','sender-b@example.test'),('10000000-0000-4000-8000-000000000003','recipient@example.test') ON CONFLICT(id) DO NOTHING;
