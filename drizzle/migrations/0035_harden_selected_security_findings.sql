-- 1. Pin search_path on the email queue helpers (bodies are already schema-qualified)
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = '';
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = '';
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = '';
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = '';

-- 2. Public catalogues: expose only active rows (admins keep full access through their own policies)
DROP POLICY IF EXISTS "Anyone can view bots" ON public.bots;
CREATE POLICY "Anyone can view active bots" ON public.bots
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Anyone can read partner links" ON public.partner_links;
CREATE POLICY "Anyone can read active partner links" ON public.partner_links
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- 3. Rows written only by backend services (service role bypasses RLS) or definer triggers
DROP POLICY IF EXISTS "Allow edge log inserts" ON public.edge_logs;
DROP POLICY IF EXISTS trade_events_service_insert ON public.trade_events;
DROP POLICY IF EXISTS "Anyone can subscribe" ON public.newsletter_subscribers;

-- 4. Referral clicks: only for a real code, credited only to that code's owner
CREATE OR REPLACE FUNCTION public.is_valid_referral_click(_code text, _referrer uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT _code IS NOT NULL
    AND length(_code) BETWEEN 1 AND 64
    AND (
      EXISTS (
        SELECT 1 FROM public.affiliate_profiles ap
        WHERE upper(ap.affiliate_code) = upper(_code)
          AND (_referrer IS NULL OR _referrer = ap.user_id)
      )
      OR EXISTS (
        SELECT 1 FROM public.affiliate_links al
        WHERE upper(al.code) = upper(_code)
          AND (_referrer IS NULL OR _referrer = al.user_id)
      )
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_valid_referral_click(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_valid_referral_click(text, uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can insert referral clicks" ON public.referral_clicks;
CREATE POLICY "Visitors can record clicks on real referral codes" ON public.referral_clicks
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    public.is_valid_referral_click(code, referrer_user_id)
    AND length(coalesce(landing_path, '')) <= 500
    AND length(coalesce(ip_hash, '')) <= 128
    AND length(coalesce(user_agent_hash, '')) <= 128
    AND length(coalesce(device_fingerprint_hash, '')) <= 128
    AND length(coalesce(country, '')) <= 64
  );

-- 5. Chart storage: close the shared guest upload folder (chart uploads are subscriber-only)
DROP POLICY IF EXISTS "Guests can upload to guest folder" ON storage.objects;