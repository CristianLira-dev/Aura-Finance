-- Trigger functions are internal database mechanics and must not be exposed as RPCs.
revoke execute on function public.enforce_non_negative_transaction_balance()
from public, anon, authenticated;
