-- Support patrimonial transactions that are visible in totals/history
-- without changing the user's available cash balance.

alter table public.transactions
  add column if not exists affects_balance boolean not null default true;

comment on column public.transactions.affects_balance is
  'When false, the transaction remains visible in financial totals/history but does not change available balance.';

create or replace function public.enforce_non_negative_transaction_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_income numeric := 0;
  v_expense numeric := 0;
  v_investment numeric := 0;
  v_boxed numeric := 0;
  v_available numeric := 0;
  v_prospective numeric := 0;
  v_excluded_id public.transactions.id%type := null;
begin
  if coalesce(new.status, 'PAID') = 'PENDING' then
    return new;
  end if;

  if coalesce(new.affects_balance, true) = false then
    return new;
  end if;

  if new.type not in ('expense', 'investment') then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  if tg_op = 'UPDATE' then
    v_excluded_id := old.id;
  end if;

  select
    coalesce(sum(case when type = 'income' then amount else 0 end), 0),
    coalesce(sum(case when type = 'expense' then amount else 0 end), 0),
    coalesce(sum(case when type = 'investment' then amount else 0 end), 0)
  into v_income, v_expense, v_investment
  from public.transactions
  where user_id = new.user_id
    and coalesce(status, 'PAID') <> 'PENDING'
    and coalesce(affects_balance, true) = true
    and (v_excluded_id is null or id <> v_excluded_id);

  select coalesce(sum(amount), 0)
  into v_boxed
  from public.investment_boxes
  where user_id = new.user_id;

  v_available := v_income - v_expense - v_investment - v_boxed;
  v_prospective := v_available - coalesce(new.amount, 0);

  if v_prospective < 0 then
    raise exception using
      errcode = 'P0001',
      message = 'A transferência não pode ser concluída pois o limite de transação é R$ ' ||
        replace(to_char(greatest(v_available, 0), 'FM999999999990.00'), '.', ',') || '.';
  end if;

  return new;
end;
$$;

drop trigger if exists transactions_non_negative_balance on public.transactions;

create trigger transactions_non_negative_balance
before insert or update of type, amount, status, user_id, affects_balance
on public.transactions
for each row
execute function public.enforce_non_negative_transaction_balance();

create or replace function public.transfer_to_investment_box(
  p_user_id uuid,
  p_box_id uuid,
  p_amount numeric
)
returns table(
  id uuid,
  name character varying,
  cdi_percent numeric,
  amount numeric,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
language plpgsql
set search_path = public
as $$
declare
  v_income numeric(14, 2);
  v_expense numeric(14, 2);
  v_transaction_investment numeric(14, 2);
  v_boxed numeric(14, 2);
  v_available numeric(14, 2);
  v_box_name varchar(120);
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'O valor do aporte é inválido.' using errcode = 'P0001';
  end if;

  select ib.name into v_box_name
  from public.investment_boxes as ib
  where ib.id = p_box_id and ib.user_id = p_user_id
  for update;

  if not found then
    raise exception 'Caixinha não encontrada.' using errcode = 'P0002';
  end if;

  select
    coalesce(sum(case when t.type = 'income' then t.amount else 0 end), 0),
    coalesce(sum(case when t.type = 'expense' then t.amount else 0 end), 0),
    coalesce(sum(case when t.type = 'investment' then t.amount else 0 end), 0)
  into v_income, v_expense, v_transaction_investment
  from public.transactions as t
  where t.user_id = p_user_id
    and coalesce(t.status, 'PAID') <> 'PENDING'
    and coalesce(t.affects_balance, true) = true;

  select coalesce(sum(ib.amount), 0)
  into v_boxed
  from public.investment_boxes as ib
  where ib.user_id = p_user_id;

  v_available := v_income - v_expense - v_transaction_investment - v_boxed;

  if p_amount > v_available then
    raise exception 'O valor informado é maior que o saldo disponível.' using errcode = 'P0001';
  end if;

  insert into public.activity_logs (user_id, type, description, category, amount)
  values (p_user_id, 'investment-transfer', concat('Aporte em ', v_box_name), 'Transferência para investimento', p_amount);

  return query
  update public.investment_boxes as ib
  set amount = ib.amount + p_amount
  where ib.id = p_box_id and ib.user_id = p_user_id
  returning ib.id, ib.name, ib.cdi_percent, ib.amount, ib.created_at, ib.updated_at;
end;
$$;
