import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
const connection = process.env['FACT_HISTORY_QA_DATABASE_URL'];
beforeAll(() => {
 if (!connection) return;
 if (!['localhost', '127.0.0.1'].includes(new URL(connection).hostname)) throw new Error('Only disposable localhost databases are allowed');
 const tables = execFileSync('psql', [connection, '-X', '-At', '-c', "select count(*) from pg_tables where schemaname='public'"], { encoding: 'utf8' });
 if (tables.trim() !== '0') throw new Error('Requires an empty disposable database');
 execFileSync('psql', [connection, '-X', '-v', 'ON_ERROR_STOP=1'], { stdio: ['pipe', 'ignore', 'pipe'], input: `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS; CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated; CREATE TABLE public.member_facts(id uuid primary key, user_id uuid not null, claim text not null, notes text not null, source_url text not null, created_at timestamptz default now()); GRANT ALL ON public.member_facts TO authenticated,service_role; ALTER TABLE public.member_facts ENABLE ROW LEVEL SECURITY; CREATE POLICY owner ON public.member_facts TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));` + readFileSync(new URL('../../drizzle/migrations/0022_member_fact_versions.sql', import.meta.url), 'utf8') });
});
// Every fixture is transaction-scoped and rolled back; no persistent account/data is created.
it.skipIf(!connection)('fact history records edits once, isolates owners, and deletes with its fact', () => {
 const result = execFileSync('psql', [connection ?? '', '-X', '-v', 'ON_ERROR_STOP=1', '-At'], { encoding: 'utf8', input: `
BEGIN;
SET LOCAL ROLE service_role;
INSERT INTO public.member_facts(id,user_id,claim,notes,source_url) VALUES ('00000000-0000-4000-8000-00000000fa01','00000000-0000-4000-8000-00000000fa02','original','notes','');
UPDATE public.member_facts SET claim='edited' WHERE id='00000000-0000-4000-8000-00000000fa01';
UPDATE public.member_facts SET claim='edited' WHERE id='00000000-0000-4000-8000-00000000fa01';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000fa02',true);
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-00000000fa02","role":"authenticated"}',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.member_fact_versions WHERE fact_id='00000000-0000-4000-8000-00000000fa01') <> 2 THEN RAISE EXCEPTION 'Owner history mismatch'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.member_fact_versions WHERE fact_id='00000000-0000-4000-8000-00000000fa01' AND claim='original') THEN RAISE EXCEPTION 'Original missing'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000fa03',true);
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-00000000fa03","role":"authenticated"}',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.member_fact_versions WHERE fact_id='00000000-0000-4000-8000-00000000fa01') THEN RAISE EXCEPTION 'Nonowner history exposed'; END IF;
 IF has_table_privilege('authenticated','public.member_fact_versions','UPDATE') OR has_table_privilege('authenticated','public.member_fact_versions','DELETE') OR has_table_privilege('authenticated','public.member_fact_versions','INSERT') THEN RAISE EXCEPTION 'History mutable'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000fa02',true);
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-00000000fa02","role":"authenticated"}',true);
DELETE FROM public.member_facts WHERE id='00000000-0000-4000-8000-00000000fa01';
SET LOCAL ROLE service_role;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM public.member_fact_versions WHERE fact_id='00000000-0000-4000-8000-00000000fa01') THEN RAISE EXCEPTION 'History leaked after deletion'; END IF; END $$;
ROLLBACK;
SELECT 'history checks passed';` });
 expect(result).toContain('history checks passed');
});
