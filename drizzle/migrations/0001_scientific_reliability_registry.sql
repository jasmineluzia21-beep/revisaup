CREATE TABLE public.science_reviewers (user_id uuid PRIMARY KEY, can_review boolean NOT NULL DEFAULT true);
GRANT SELECT ON public.science_reviewers TO authenticated;
GRANT ALL ON public.science_reviewers TO service_role;
ALTER TABLE public.science_reviewers ENABLE ROW LEVEL SECURITY;
CREATE POLICY reviewer_self ON public.science_reviewers FOR SELECT TO authenticated USING (user_id = auth.uid());
INSERT INTO public.science_reviewers (user_id) VALUES ('ae488e1a-a13c-4bd6-86f5-179c286a1ec2');
CREATE FUNCTION public.is_science_reviewer() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.science_reviewers WHERE user_id = auth.uid() AND can_review) $$;
REVOKE ALL ON FUNCTION public.is_science_reviewer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_science_reviewer() TO authenticated, service_role;
CREATE TABLE public.scientific_sources (id text PRIMARY KEY, name text NOT NULL, institution text NOT NULL, topics text[] NOT NULL, url text NOT NULL, version text NOT NULL DEFAULT '', document_updated text NOT NULL DEFAULT '', checked_at timestamptz, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','source_checked','human_reviewed','needs_update')), fingerprint text NOT NULL DEFAULT '', document text NOT NULL DEFAULT '', note text NOT NULL DEFAULT 'Documento original ainda não consultado. Vigência não confirmada.', last_attempt timestamptz);
GRANT SELECT ON public.scientific_sources TO anon, authenticated;
GRANT ALL ON public.scientific_sources TO service_role;
ALTER TABLE public.scientific_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY sources_read ON public.scientific_sources FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.scientific_sources (id,name,institution,topics,url,version,document_updated) VALUES
('dm2','PCDT Diabete Melito Tipo 2','Ministério da Saúde',ARRAY['Diabetes mellitus tipo 2','Antidiabéticos e insulinas','Glicemia, HbA1c e TOTG'],'https://www.gov.br/saude/pt-br/assuntos/pcdt/d/diabete-melito-tipo-2.pdf','Portaria SCTIE/MS nº 13/2026','21/02/2026'),
('has','PCDT Hipertensão Arterial Sistêmica','Ministério da Saúde',ARRAY['Hipertensão arterial sistêmica','Anti-hipertensivos'],'https://www.gov.br/saude/pt-br/assuntos/pcdt/h/hipertensao-arterial-sistemica.pdf','Portaria SECTICS/MS nº 49/2025','23/07/2025'),
('dpoc','PCDT Doença Pulmonar Obstrutiva Crônica','Ministério da Saúde',ARRAY['DPOC','Exacerbação de DPOC'],'https://www.gov.br/saude/pt-br/assuntos/pcdt/d/doenca-pulmonar-obstrutiva-cronica','Portaria SAES/SCTIE nº 29/2025','27/11/2025'),
('asma','PCDT Asma','Ministério da Saúde',ARRAY['Asma','Crise de asma','Broncodilatadores e corticoides inalatórios'],'https://www.gov.br/saude/pt-br/assuntos/pcdt/a/asma','Portaria SAES/SCTIE nº 43/2026','24/03/2026'),
('drc','PCDT Estratégias para Atenuar a Progressão da Doença Renal Crônica','Ministério da Saúde',ARRAY['Doença renal crônica'],'https://www.gov.br/saude/pt-br/assuntos/pcdt/e/estrategias-para-atenuar-a-progressao-da-doenca-renal-cronica','Portaria SAES/SECTICS nº 11/2024','16/09/2024');
CREATE TABLE public.scientific_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), topic text NOT NULL, kind text NOT NULL, content jsonb NOT NULL, source_ids text[] NOT NULL, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','source_checked','human_reviewed','needs_update')), suspended boolean NOT NULL DEFAULT false, checked_at timestamptz, audit_note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.scientific_items TO anon, authenticated;
GRANT ALL ON public.scientific_items TO service_role;
ALTER TABLE public.scientific_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY items_public ON public.scientific_items FOR SELECT TO anon, authenticated USING (NOT suspended AND status IN ('source_checked','human_reviewed'));
CREATE POLICY items_reviewer ON public.scientific_items FOR SELECT TO authenticated USING (public.is_science_reviewer());
CREATE TABLE public.scientific_reports (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, item_id uuid NOT NULL REFERENCES public.scientific_items(id), reason text NOT NULL, status text NOT NULL DEFAULT 'pending', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.scientific_reports TO authenticated;
GRANT ALL ON public.scientific_reports TO service_role;
ALTER TABLE public.scientific_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY report_insert ON public.scientific_reports FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND length(reason) BETWEEN 10 AND 2000);
CREATE POLICY report_read ON public.scientific_reports FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_science_reviewer());
CREATE FUNCTION public.suspend_reported_item() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN UPDATE public.scientific_items SET suspended=true,status='needs_update',audit_note='Possível erro reportado; suspenso preventivamente até nova conferência.' WHERE id=NEW.item_id; RETURN NEW; END $$;
CREATE TRIGGER suspend_reported AFTER INSERT ON public.scientific_reports FOR EACH ROW EXECUTE FUNCTION public.suspend_reported_item();
CREATE FUNCTION public.invalidate_scientific_source() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN IF OLD.fingerprint <> '' AND (OLD.fingerprint <> NEW.fingerprint OR NEW.status='needs_update') THEN UPDATE public.scientific_items SET status='needs_update',suspended=true,audit_note='Fonte alterada ou vigência não confirmada. Gabarito e explicações aguardam nova conferência.' WHERE NEW.id=ANY(source_ids); END IF; RETURN NEW; END $$;
CREATE TRIGGER source_invalidation AFTER UPDATE ON public.scientific_sources FOR EACH ROW EXECUTE FUNCTION public.invalidate_scientific_source();