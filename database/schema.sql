-- Aura Finance: esquema PostgreSQL para Supabase.
-- Aplique esta migração pelo MCP do Supabase ou pelo comando apropriado do projeto.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense', 'investment')),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  description VARCHAR(300) NOT NULL,
  category VARCHAR(100) NOT NULL,
  notes VARCHAR(500),
  transaction_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS transactions_user_date_idx
  ON public.transactions (user_id, transaction_date DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.scheduled_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  description VARCHAR(300) NOT NULL,
  category VARCHAR(100) NOT NULL,
  next_date DATE NOT NULL,
  recurrence VARCHAR(20) NOT NULL CHECK (recurrence IN ('one-time', 'monthly')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS scheduled_transactions_user_date_idx
  ON public.scheduled_transactions (user_id, next_date ASC);

CREATE TABLE IF NOT EXISTS public.investment_boxes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  cdi_percent NUMERIC(7, 2) NOT NULL CHECK (cdi_percent >= 0),
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  last_yield_applied_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.investment_boxes
  ADD COLUMN IF NOT EXISTS last_yield_applied_at DATE;

CREATE INDEX IF NOT EXISTS investment_boxes_user_idx
  ON public.investment_boxes (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type VARCHAR(60) NOT NULL,
  description VARCHAR(300) NOT NULL,
  category VARCHAR(120) NOT NULL,
  amount NUMERIC(14, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS activity_logs_user_created_idx
  ON public.activity_logs (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS investment_boxes_set_updated_at ON public.investment_boxes;
CREATE TRIGGER investment_boxes_set_updated_at
BEFORE UPDATE ON public.investment_boxes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.log_investment_box_creation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.activity_logs (user_id, type, description, category)
  VALUES (NEW.user_id, 'box-created', NEW.name, 'Caixinha criada');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS investment_boxes_log_creation ON public.investment_boxes;
CREATE TRIGGER investment_boxes_log_creation
AFTER INSERT ON public.investment_boxes
FOR EACH ROW EXECUTE FUNCTION public.log_investment_box_creation();

CREATE OR REPLACE FUNCTION public.transfer_to_investment_box(
  p_user_id UUID,
  p_box_id UUID,
  p_amount NUMERIC(14, 2)
)
RETURNS TABLE (
  id UUID,
  name VARCHAR,
  cdi_percent NUMERIC,
  amount NUMERIC,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_income NUMERIC(14, 2);
  v_expense NUMERIC(14, 2);
  v_invested NUMERIC(14, 2);
  v_available NUMERIC(14, 2);
  v_box_name VARCHAR(120);
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'O valor do aporte é inválido.' USING ERRCODE = 'P0001';
  END IF;

  SELECT ib.name
  INTO v_box_name
  FROM public.investment_boxes AS ib
  WHERE ib.id = p_box_id AND ib.user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Caixinha não encontrada.' USING ERRCODE = 'P0002';
  END IF;

  SELECT
    COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)
  INTO v_income, v_expense
  FROM public.transactions AS t
  WHERE t.user_id = p_user_id;

  SELECT COALESCE(SUM(ib.amount), 0)
  INTO v_invested
  FROM public.investment_boxes AS ib
  WHERE ib.user_id = p_user_id;

  v_available := v_income - v_expense - v_invested;
  IF p_amount > v_available THEN
    RAISE EXCEPTION 'O valor informado é maior que o saldo disponível.' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.activity_logs (user_id, type, description, category, amount)
  VALUES (
    p_user_id,
    'investment-transfer',
    CONCAT('Aporte em ', v_box_name),
    'Transferência para investimento',
    p_amount
  );

  RETURN QUERY
  UPDATE public.investment_boxes AS ib
  SET amount = ib.amount + p_amount
  WHERE ib.id = p_box_id AND ib.user_id = p_user_id
  RETURNING ib.id, ib.name, ib.cdi_percent, ib.amount, ib.created_at, ib.updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_to_investment_box(UUID, UUID, NUMERIC) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transfer_to_investment_box(UUID, UUID, NUMERIC) TO service_role;

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS transactions_owner_access ON public.transactions;
CREATE POLICY transactions_owner_access ON public.transactions
FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS scheduled_transactions_owner_access ON public.scheduled_transactions;
CREATE POLICY scheduled_transactions_owner_access ON public.scheduled_transactions
FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS investment_boxes_owner_access ON public.investment_boxes;
CREATE POLICY investment_boxes_owner_access ON public.investment_boxes
FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS activity_logs_owner_access ON public.activity_logs;
CREATE POLICY activity_logs_owner_access ON public.activity_logs
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheduled_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.investment_boxes TO authenticated;
GRANT SELECT ON public.activity_logs TO authenticated;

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
