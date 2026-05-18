CREATE TABLE public.macros (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trigger TEXT NOT NULL DEFAULT '-',
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Umum',
  sort_order BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.macros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read macros" ON public.macros FOR SELECT USING (true);
CREATE POLICY "Public insert macros" ON public.macros FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update macros" ON public.macros FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Public delete macros" ON public.macros FOR DELETE USING (true);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER macros_set_updated_at
BEFORE UPDATE ON public.macros
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.macros REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.macros;