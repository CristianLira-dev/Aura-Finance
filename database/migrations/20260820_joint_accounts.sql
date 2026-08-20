-- Aura Finance: contas conjuntas, convites, movimentações compartilhadas e auditoria.

CREATE TABLE IF NOT EXISTS public.joint_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.joint_account_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  joint_account_id UUID NOT NULL REFERENCES public.joint_accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'member')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (joint_account_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.joint_account_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  joint_account_id UUID NOT NULL REFERENCES public.joint_accounts(id) ON DELETE CASCADE,
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invited_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(320) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.joint_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  joint_account_id UUID NOT NULL REFERENCES public.joint_accounts(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense', 'investment')),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  description VARCHAR(300) NOT NULL,
  category VARCHAR(100) NOT NULL,
  notes VARCHAR(500),
  transaction_date DATE NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.joint_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  joint_account_id UUID NOT NULL REFERENCES public.joint_accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(30) NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'INVITE', 'ACCEPT', 'REJECT', 'REMOVE', 'RENAME')),
  entity_type VARCHAR(40) NOT NULL,
  entity_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS joint_accounts_created_by_idx
  ON public.joint_accounts (created_by, created_at DESC);

CREATE INDEX IF NOT EXISTS joint_account_members_user_idx
  ON public.joint_account_members (user_id, status, joined_at DESC);

CREATE INDEX IF NOT EXISTS joint_account_members_account_idx
  ON public.joint_account_members (joint_account_id, status, joined_at ASC);

CREATE INDEX IF NOT EXISTS joint_account_invitations_recipient_idx
  ON public.joint_account_invitations (invited_user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS joint_account_invitations_account_idx
  ON public.joint_account_invitations (joint_account_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS joint_transactions_account_date_idx
  ON public.joint_transactions (joint_account_id, transaction_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS joint_audit_logs_account_created_idx
  ON public.joint_audit_logs (joint_account_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_joint_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS joint_accounts_set_updated_at ON public.joint_accounts;
CREATE TRIGGER joint_accounts_set_updated_at
BEFORE UPDATE ON public.joint_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_joint_updated_at();

DROP TRIGGER IF EXISTS joint_transactions_set_updated_at ON public.joint_transactions;
CREATE TRIGGER joint_transactions_set_updated_at
BEFORE UPDATE ON public.joint_transactions
FOR EACH ROW EXECUTE FUNCTION public.set_joint_updated_at();

CREATE OR REPLACE FUNCTION public.is_joint_account_member(p_joint_account_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.joint_account_members AS jam
    WHERE jam.joint_account_id = p_joint_account_id
      AND jam.user_id = (SELECT auth.uid())
      AND jam.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_joint_account_owner(p_joint_account_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.joint_account_members AS jam
    WHERE jam.joint_account_id = p_joint_account_id
      AND jam.user_id = (SELECT auth.uid())
      AND jam.role = 'owner'
      AND jam.status = 'active'
  );
$$;

REVOKE ALL ON FUNCTION public.is_joint_account_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_joint_account_owner(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_joint_account_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_joint_account_owner(UUID) TO authenticated;

ALTER TABLE public.joint_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.joint_account_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.joint_account_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.joint_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.joint_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS joint_accounts_member_select ON public.joint_accounts;
CREATE POLICY joint_accounts_member_select ON public.joint_accounts
FOR SELECT TO authenticated
USING (public.is_joint_account_member(id));

DROP POLICY IF EXISTS joint_accounts_owner_insert ON public.joint_accounts;
CREATE POLICY joint_accounts_owner_insert ON public.joint_accounts
FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = created_by);

DROP POLICY IF EXISTS joint_accounts_owner_update ON public.joint_accounts;
CREATE POLICY joint_accounts_owner_update ON public.joint_accounts
FOR UPDATE TO authenticated
USING (public.is_joint_account_owner(id))
WITH CHECK (public.is_joint_account_owner(id));

DROP POLICY IF EXISTS joint_accounts_owner_delete ON public.joint_accounts;
CREATE POLICY joint_accounts_owner_delete ON public.joint_accounts
FOR DELETE TO authenticated
USING (public.is_joint_account_owner(id));

DROP POLICY IF EXISTS joint_members_member_select ON public.joint_account_members;
CREATE POLICY joint_members_member_select ON public.joint_account_members
FOR SELECT TO authenticated
USING (public.is_joint_account_member(joint_account_id));

DROP POLICY IF EXISTS joint_members_owner_insert ON public.joint_account_members;
CREATE POLICY joint_members_owner_insert ON public.joint_account_members
FOR INSERT TO authenticated
WITH CHECK (public.is_joint_account_owner(joint_account_id));

DROP POLICY IF EXISTS joint_members_owner_update ON public.joint_account_members;
CREATE POLICY joint_members_owner_update ON public.joint_account_members
FOR UPDATE TO authenticated
USING (public.is_joint_account_owner(joint_account_id))
WITH CHECK (public.is_joint_account_owner(joint_account_id));

DROP POLICY IF EXISTS joint_members_owner_delete ON public.joint_account_members;
CREATE POLICY joint_members_owner_delete ON public.joint_account_members
FOR DELETE TO authenticated
USING (public.is_joint_account_owner(joint_account_id));

DROP POLICY IF EXISTS joint_invitations_member_select ON public.joint_account_invitations;
CREATE POLICY joint_invitations_member_select ON public.joint_account_invitations
FOR SELECT TO authenticated
USING (
  (SELECT auth.uid()) = invited_user_id
  OR (SELECT auth.uid()) = invited_by
  OR public.is_joint_account_member(joint_account_id)
);

DROP POLICY IF EXISTS joint_invitations_owner_insert ON public.joint_account_invitations;
CREATE POLICY joint_invitations_owner_insert ON public.joint_account_invitations
FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = invited_by
  AND public.is_joint_account_owner(joint_account_id)
);

DROP POLICY IF EXISTS joint_invitations_recipient_update ON public.joint_account_invitations;
CREATE POLICY joint_invitations_recipient_update ON public.joint_account_invitations
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = invited_user_id OR public.is_joint_account_owner(joint_account_id))
WITH CHECK ((SELECT auth.uid()) = invited_user_id OR public.is_joint_account_owner(joint_account_id));

DROP POLICY IF EXISTS joint_transactions_member_access ON public.joint_transactions;
CREATE POLICY joint_transactions_member_access ON public.joint_transactions
FOR SELECT TO authenticated
USING (public.is_joint_account_member(joint_account_id));

DROP POLICY IF EXISTS joint_transactions_member_insert ON public.joint_transactions;
CREATE POLICY joint_transactions_member_insert ON public.joint_transactions
FOR INSERT TO authenticated
WITH CHECK (
  public.is_joint_account_member(joint_account_id)
  AND (SELECT auth.uid()) = created_by
);

DROP POLICY IF EXISTS joint_transactions_member_update ON public.joint_transactions;
CREATE POLICY joint_transactions_member_update ON public.joint_transactions
FOR UPDATE TO authenticated
USING (public.is_joint_account_member(joint_account_id))
WITH CHECK (
  public.is_joint_account_member(joint_account_id)
  AND (SELECT auth.uid()) = updated_by
);

DROP POLICY IF EXISTS joint_transactions_member_delete ON public.joint_transactions;
CREATE POLICY joint_transactions_member_delete ON public.joint_transactions
FOR DELETE TO authenticated
USING (public.is_joint_account_member(joint_account_id));

DROP POLICY IF EXISTS joint_audit_member_select ON public.joint_audit_logs;
CREATE POLICY joint_audit_member_select ON public.joint_audit_logs
FOR SELECT TO authenticated
USING (public.is_joint_account_member(joint_account_id));

DROP POLICY IF EXISTS joint_audit_member_insert ON public.joint_audit_logs;
CREATE POLICY joint_audit_member_insert ON public.joint_audit_logs
FOR INSERT TO authenticated
WITH CHECK (
  public.is_joint_account_member(joint_account_id)
  AND (SELECT auth.uid()) = user_id
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.joint_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.joint_account_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.joint_account_invitations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.joint_transactions TO authenticated;
GRANT SELECT, INSERT ON public.joint_audit_logs TO authenticated;

GRANT ALL ON public.joint_accounts TO service_role;
GRANT ALL ON public.joint_account_members TO service_role;
GRANT ALL ON public.joint_account_invitations TO service_role;
GRANT ALL ON public.joint_transactions TO service_role;
GRANT ALL ON public.joint_audit_logs TO service_role;
