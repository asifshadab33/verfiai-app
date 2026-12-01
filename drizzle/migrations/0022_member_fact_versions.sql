CREATE TABLE public.member_fact_versions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 fact_id uuid NOT NULL REFERENCES public.member_facts(id) ON DELETE CASCADE,
 user_id uuid NOT NULL,
 claim text NOT NULL,
 notes text NOT NULL,
 source_url text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.member_fact_versions TO authenticated;
GRANT ALL ON public.member_fact_versions TO service_role;
ALTER TABLE public.member_fact_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read fact history" ON public.member_fact_versions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX member_fact_versions_owner_date_idx ON public.member_fact_versions(user_id, created_at DESC);
CREATE INDEX member_fact_versions_fact_date_idx ON public.member_fact_versions(fact_id, created_at DESC);
CREATE FUNCTION public.record_member_fact_version() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' THEN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'Fact ownership cannot change'; END IF;
  IF (NEW.claim, NEW.notes, NEW.source_url) IS NOT DISTINCT FROM (OLD.claim, OLD.notes, OLD.source_url) THEN RETURN NEW; END IF;
 END IF;
 INSERT INTO public.member_fact_versions(fact_id, user_id, claim, notes, source_url) VALUES (NEW.id, NEW.user_id, NEW.claim, NEW.notes, NEW.source_url);
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_member_fact_version() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER member_fact_version AFTER INSERT OR UPDATE ON public.member_facts FOR EACH ROW EXECUTE FUNCTION public.record_member_fact_version();
INSERT INTO public.member_fact_versions(fact_id, user_id, claim, notes, source_url, created_at) SELECT id, user_id, claim, notes, source_url, created_at FROM public.member_facts;