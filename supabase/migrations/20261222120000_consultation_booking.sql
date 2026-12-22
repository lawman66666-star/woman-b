-- Paid consultations: specialists, their times, and bookings.
-- Only our server (service_role) may read or write. The app and visitors never touch these
-- tables directly. No health data is kept here.

create table public.specialist (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('doctor', 'scholar')),
  name_ar text not null,
  name_en text not null,
  licence_no text not null,
  licence_checked_on date not null, -- the owner saw proof on this day
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.slot (
  id uuid primary key default gen_random_uuid(),
  specialist_id uuid not null references public.specialist (id),
  starts_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (specialist_id, starts_at)
);
create index slot_starts_at_idx on public.slot (starts_at);

create table public.booking (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.slot (id),
  contact_name text not null check (char_length(contact_name) between 2 and 80),
  contact text not null check (char_length(contact) between 5 and 120), -- phone or email
  amount_fils integer not null default 5000 check (amount_fils > 0), -- 5 KWD
  status text not null default 'held'
    check (status in ('held', 'paid', 'expired', 'cancelled', 'refund_due', 'refunded')),
  held_until timestamptz not null default now() + interval '15 minutes',
  payment_ref text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index booking_slot_id_idx on public.booking (slot_id);
-- One live booking per time. The database itself refuses a second one.
create unique index booking_one_live_per_slot on public.booking (slot_id)
  where status in ('held', 'paid');

alter table public.specialist enable row level security;
alter table public.slot enable row level security;
alter table public.booking enable row level security;
-- No policies on purpose: visitors get nothing.
revoke all on public.specialist, public.slot, public.booking from public, anon, authenticated;
grant select, insert, update, delete on public.specialist, public.slot, public.booking to service_role;

-- Keeps a time for 15 minutes while she pays. Returns the booking id, or null if it is taken.
create function public.hold_slot(p_slot_id uuid, p_name text, p_contact text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform 1
  from public.slot s
  join public.specialist p on p.id = s.specialist_id
  where s.id = p_slot_id and s.starts_at > now() and p.active
  for update of s;
  if not found then
    return null;
  end if;

  update public.booking set status = 'expired'
  where slot_id = p_slot_id and status = 'held' and held_until <= now();

  insert into public.booking (slot_id, contact_name, contact)
  values (p_slot_id, p_name, p_contact)
  on conflict (slot_id) where status in ('held', 'paid') do nothing
  returning id into v_id;
  return v_id;
end;
$$;

-- Called only after the payment company confirms the money. Safe to call twice.
-- Returns 'paid', or 'refund_due' when the time was lost before the money arrived.
create function public.confirm_payment(p_booking_id uuid, p_payment_ref text, p_amount_fils integer)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_slot uuid;
  v_booking public.booking;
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

  if v_booking.payment_ref is not null then
    if v_booking.payment_ref = p_payment_ref then
      return v_booking.status;
    end if;
    raise exception 'booking already has another payment';
  end if;
  if p_amount_fils is distinct from v_booking.amount_fils then
    raise exception 'wrong amount';
  end if;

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

revoke execute on function public.hold_slot(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.confirm_payment(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.hold_slot(uuid, text, text) to service_role;
grant execute on function public.confirm_payment(uuid, text, integer) to service_role;
