CREATE TABLE IF NOT EXISTS public.email_verification_challenges (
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

CREATE INDEX IF NOT EXISTS email_verification_challenges_user_created_idx
  ON public.email_verification_challenges (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.email_verification_status (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(320) NOT NULL,
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS email_verification_status_email_idx
  ON public.email_verification_status (email);

DROP TRIGGER IF EXISTS email_verification_status_set_updated_at ON public.email_verification_status;
CREATE TRIGGER email_verification_status_set_updated_at
BEFORE UPDATE ON public.email_verification_status
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.email_verification_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_status ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.email_verification_challenges FROM anon, authenticated;
REVOKE ALL ON TABLE public.email_verification_status FROM anon, authenticated;
GRANT ALL ON TABLE public.email_verification_challenges TO service_role;
GRANT ALL ON TABLE public.email_verification_status TO service_role;
