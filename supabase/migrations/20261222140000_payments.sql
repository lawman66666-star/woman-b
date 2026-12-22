-- Payments: one row for every payment attempt with the payment company (Tap).
-- This table is the record of money. A booking is paid only when its payment here is captured.
-- No card numbers are ever stored: Tap keeps them, we keep only Tap's reference.

create table public.payment (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.booking (id),
  provider text not null default 'tap' check (provider in ('tap')),
  provider_ref text not null check (char_length(provider_ref) between 1 and 120), -- Tap's charge id
  amount_fils integer not null check (amount_fils > 0),
  currency text not null default 'KWD' check (currency = 'KWD'),
  status text not null default 'initiated'
    check (status in ('initiated', 'captured', 'failed', 'refunded')),
  failure_reason text check (char_length(failure_reason) <= 200),
  captured_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index payment_booking_id_idx on public.payment (booking_id);
create index payment_status_idx on public.payment (status);
-- A booking can have only one captured payment.
create unique index payment_one_captured_per_booking on public.payment (booking_id)
  where status in ('captured', 'refunded');

alter table public.payment enable row level security;
-- No policies on purpose: visitors get nothing.
revoke all on public.payment from public, anon, authenticated;
grant select, insert, update, delete on public.payment to service_role;

-- When she opens Tap's payment page: saves the attempt with the booking's own amount.
create function public.start_payment(p_booking_id uuid, p_provider_ref text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_amount integer;
  v_id uuid;
begin
  select amount_fils into v_amount from public.booking
  where id = p_booking_id and status = 'held' and held_until > now();
  if not found then
    raise exception 'booking is not waiting for payment';
  end if;
  insert into public.payment (booking_id, provider_ref, amount_fils)
  values (p_booking_id, p_provider_ref, v_amount)
  returning id into v_id;
  return v_id;
end;
$$;

-- Tap says the payment failed. The booking is not touched: its hold simply runs out.
create function public.fail_payment(p_provider_ref text, p_reason text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status text;
begin
  select status into v_status from public.payment
  where provider = 'tap' and provider_ref = p_provider_ref for update;
  if not found then
    raise exception 'payment not found';
  end if;
  if v_status = 'initiated' then
    update public.payment
    set status = 'failed', failure_reason = left(p_reason, 200), updated_at = now()
    where provider = 'tap' and provider_ref = p_provider_ref;
    return 'failed';
  end if;
  return v_status; -- already captured, failed or refunded: a late or repeated message changes nothing
end;
$$;

-- Replaces the first version: the payment row is now checked and marked captured first.
create or replace function public.confirm_payment(p_booking_id uuid, p_payment_ref text, p_amount_fils integer)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_slot uuid;
  v_booking public.booking;
  v_payment public.payment;
  v_new text := 'paid';
begin
  if p_payment_ref is null or p_payment_ref = '' then
    raise exception 'payment reference is missing';
  end if;
  select slot_id into v_slot from public.booking where id = p_booking_id;
  if not found then
    raise exception 'booking not found';
  end if;
  perform 1 from public.slot where id = v_slot for update;
  select * into v_booking from public.booking where id = p_booking_id for update;

  select * into v_payment from public.payment
  where provider = 'tap' and provider_ref = p_payment_ref for update;
  if not found then
    raise exception 'payment not found';
  end if;
  if v_payment.booking_id <> p_booking_id then
    raise exception 'payment belongs to another booking';
  end if;
  if p_amount_fils is distinct from v_payment.amount_fils
     or p_amount_fils is distinct from v_booking.amount_fils then
    raise exception 'wrong amount';
  end if;

  if v_booking.payment_ref is not null then
    if v_booking.payment_ref = p_payment_ref then
      return v_booking.status;
    end if;
    raise exception 'booking already has another payment';
  end if;

  update public.payment
  set status = 'captured', captured_at = now(), failure_reason = null, updated_at = now()
  where id = v_payment.id;

  if v_booking.status = 'cancelled' or exists (
    select 1 from public.booking b
    where b.slot_id = v_slot and b.id <> p_booking_id and b.status in ('held', 'paid')
  ) then
    v_new := 'refund_due';
  end if;
  update public.booking
  set status = v_new, payment_ref = p_payment_ref, paid_at = now()
  where id = p_booking_id;
  return v_new;
end;
$$;

-- After the owner refunds in Tap's dashboard and Tap confirms it.
create function public.mark_refunded(p_provider_ref text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_payment public.payment;
begin
  select * into v_payment from public.payment
  where provider = 'tap' and provider_ref = p_provider_ref for update;
  if not found then
    raise exception 'payment not found';
  end if;
  if v_payment.status = 'refunded' then
    return 'refunded';
  end if;
  if v_payment.status <> 'captured' then
    raise exception 'only a captured payment can be refunded';
  end if;
  update public.payment
  set status = 'refunded', refunded_at = now(), updated_at = now()
  where id = v_payment.id;
  update public.booking set status = 'refunded' where id = v_payment.booking_id;
  return 'refunded';
end;
$$;

revoke execute on function public.start_payment(uuid, text) from public, anon, authenticated;
revoke execute on function public.fail_payment(text, text) from public, anon, authenticated;
revoke execute on function public.confirm_payment(uuid, text, integer) from public, anon, authenticated;
revoke execute on function public.mark_refunded(text) from public, anon, authenticated;
grant execute on function public.start_payment(uuid, text) to service_role;
grant execute on function public.fail_payment(text, text) to service_role;
grant execute on function public.confirm_payment(uuid, text, integer) to service_role;
grant execute on function public.mark_refunded(text) to service_role;
