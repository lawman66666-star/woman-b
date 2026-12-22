-- Owner's bookings list, and a job that closes abandoned holds.
-- Both run only as service_role (the consult function, or the database's own scheduler).

-- 1. Closes holds whose 15 minutes ran out without a payment.
-- The payment row stays as it is: if Tap captures it late, confirm_payment still records it
-- (paid when the time is still free, refund_due when someone else took it).
create function public.expire_holds()
returns integer
language sql
security invoker
set search_path = ''
as $$
  with closed as (
    update public.booking set status = 'expired'
    where status = 'held' and held_until < now()
    returning 1
  )
  select count(*)::integer from closed;
$$;

-- 2. The newest bookings for the owner's page: who, when, and the state of booking and payment.
create function public.admin_bookings(p_limit integer default 100)
returns table (
  booking_id uuid,
  created_at timestamptz,
  kind text,
  starts_at timestamptz,
  contact_name text,
  contact text,
  booking_status text,
  payment_status text,
  amount_fils integer,
  failure_reason text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select b.id, b.created_at, p.kind, s.starts_at, b.contact_name, b.contact, b.status,
         pay.status, b.amount_fils, pay.failure_reason
  from public.booking b
  join public.slot s on s.id = b.slot_id
  join public.specialist p on p.id = s.specialist_id
  left join lateral (
    select x.status, x.failure_reason from public.payment x
    where x.booking_id = b.id order by x.created_at desc limit 1
  ) pay on true
  order by b.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
$$;

revoke execute on function public.expire_holds() from public, anon, authenticated;
revoke execute on function public.admin_bookings(integer) from public, anon, authenticated;
grant execute on function public.expire_holds() to service_role;
grant execute on function public.admin_bookings(integer) to service_role;

-- 3. Run the clean-up every 10 minutes inside the database (pg_cron, free on every plan).
create extension if not exists pg_cron;
select cron.schedule('expire-booking-holds', '*/10 * * * *', 'select public.expire_holds()');
