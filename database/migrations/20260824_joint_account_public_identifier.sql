-- Identificador público opaco para leituras específicas da área de membros.
-- Não expõe o UUID interno da conta e não depende da sessão do usuário.
ALTER TABLE public.joint_accounts
  ADD COLUMN IF NOT EXISTS public_id UUID NOT NULL DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX IF NOT EXISTS joint_accounts_public_id_uidx
  ON public.joint_accounts (public_id);

COMMENT ON COLUMN public.joint_accounts.public_id IS
  'Identificador público opaco usado exclusivamente para leitura da área de membros.';
