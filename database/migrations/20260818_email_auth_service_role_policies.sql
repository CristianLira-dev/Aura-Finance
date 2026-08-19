DROP POLICY IF EXISTS email_verification_challenges_service_role_access ON public.email_verification_challenges;
CREATE POLICY email_verification_challenges_service_role_access
ON public.email_verification_challenges
FOR ALL TO service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS email_verification_status_service_role_access ON public.email_verification_status;
CREATE POLICY email_verification_status_service_role_access
ON public.email_verification_status
FOR ALL TO service_role
USING (true)
WITH CHECK (true);
