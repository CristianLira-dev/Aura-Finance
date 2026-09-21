-- Prevent paid outgoing transactions from making the user's available balance negative.
-- Pending flexible reminders remain outside the financial balance until they are paid.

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
  -- Pending reminders do not affect the balance yet.
  if coalesce(new.status, 'PAID') = 'PENDING' then
    return new;
  end if;

  -- Only outgoing movements can make the balance negative.
  if new.type not in ('expense', 'investment') then
    return new;
  end if;

  -- Serialize balance-sensitive writes for the same user inside the transaction.
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  if tg_op = 'UPDATE' then
    v_excluded_id := old.id;
  end if;

  select
    coalesce(sum(case when type = 'income' and coalesce(status, 'PAID') <> 'PENDING' then amount else 0 end), 0),
    coalesce(sum(case when type = 'expense' and coalesce(status, 'PAID') <> 'PENDING' then amount else 0 end), 0),
    coalesce(sum(case when type = 'investment' and coalesce(status, 'PAID') <> 'PENDING' then amount else 0 end), 0)
  into v_income, v_expense, v_investment
  from public.transactions
  where user_id = new.user_id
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
before insert or update of type, amount, status, user_id
on public.transactions
for each row
execute function public.enforce_non_negative_transaction_balance();
