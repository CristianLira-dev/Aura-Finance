DO $$
BEGIN
  IF to_regclass('public.email_verification_challenges') IS NOT NULL
     AND to_regclass('public.auth_codes') IS NULL THEN
    ALTER TABLE public.email_verification_challenges RENAME TO auth_codes;
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.auth_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(320) NOT NULL,
  purpose VARCHAR(20) NOT NULL CHECK (purpose IN ('signup', 'periodic')),
  code_hash VARCHAR(128) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS auth_codes_user_created_idx
  ON public.auth_codes (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS auth_codes_email_created_idx
  ON public.auth_codes (email, created_at DESC);

ALTER TABLE public.auth_codes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.auth_codes FROM anon, authenticated;
GRANT ALL ON TABLE public.auth_codes TO service_role;

DROP POLICY IF EXISTS email_verification_challenges_service_role_access ON public.auth_codes;
DROP POLICY IF EXISTS auth_codes_service_role_access ON public.auth_codes;
CREATE POLICY auth_codes_service_role_access
ON public.auth_codes
FOR ALL TO service_role
USING (true)
WITH CHECK (true);
