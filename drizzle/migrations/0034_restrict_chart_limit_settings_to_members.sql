DROP POLICY IF EXISTS "Anon can read chart limits" ON public.chart_limit_settings;
ALTER POLICY "Anyone authenticated can read chart limits" ON public.chart_limit_settings TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);
REVOKE SELECT ON public.chart_limit_settings FROM anon;
COMMENT ON POLICY "Anyone authenticated can read chart limits" ON public.chart_limit_settings IS 'Global chart limits are readable by signed-in members only; anonymous access is disabled.';