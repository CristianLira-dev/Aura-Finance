-- Flexible recurring reminders
-- Existing transactions remain financially effective by default (PAID).

alter table public.transactions
  alter column transaction_date drop not null;

alter table public.transactions
  add column if not exists reference_month date,
  add column if not exists status text not null default 'PAID',
  add column if not exists source_schedule_id text,
  add column if not exists paid_at timestamptz;

update public.transactions
set status = 'PAID'
where status is null;

alter table public.transactions
  drop constraint if exists transactions_status_check;
alter table public.transactions
  add constraint transactions_status_check
  check (status in ('PENDING', 'PAID'));

alter table public.transactions
  drop constraint if exists transactions_pending_shape_check;
alter table public.transactions
  add constraint transactions_pending_shape_check
  check (
    (status = 'PAID' and transaction_date is not null)
    or
    (status = 'PENDING' and type = 'expense' and transaction_date is null and reference_month is not null)
  );

create unique index if not exists transactions_schedule_reference_unique
  on public.transactions (user_id, source_schedule_id, reference_month)
  where source_schedule_id is not null and reference_month is not null;

create index if not exists transactions_user_status_reference_idx
  on public.transactions (user_id, status, reference_month desc);

alter table public.scheduled_transactions
  alter column next_date drop not null;

alter table public.scheduled_transactions
  add column if not exists schedule_mode text not null default 'FIXED_DATE',
  add column if not exists next_reference_month date;

update public.scheduled_transactions
set schedule_mode = 'FIXED_DATE'
where schedule_mode is null;

alter table public.scheduled_transactions
  drop constraint if exists scheduled_transactions_schedule_mode_check;
alter table public.scheduled_transactions
  add constraint scheduled_transactions_schedule_mode_check
  check (schedule_mode in ('FIXED_DATE', 'FLEXIBLE_MONTH'));

alter table public.scheduled_transactions
  drop constraint if exists scheduled_transactions_schedule_shape_check;
alter table public.scheduled_transactions
  add constraint scheduled_transactions_schedule_shape_check
  check (
    (schedule_mode = 'FIXED_DATE' and next_date is not null)
    or
    (schedule_mode = 'FLEXIBLE_MONTH' and type = 'expense' and next_date is null and next_reference_month is not null)
  );

create index if not exists scheduled_transactions_user_mode_reference_idx
  on public.scheduled_transactions (user_id, schedule_mode, next_reference_month);
