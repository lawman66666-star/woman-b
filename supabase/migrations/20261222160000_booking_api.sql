-- What the booking server needs: free times, giving a time back, and a booking's state.
-- Only our server (service_role) may call these.

-- Free times for the next 14 days, at least one hour ahead.
create function public.free_slots()
returns table (slot_id uuid, kind text, name_ar text, name_en text, starts_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.id, p.kind, p.name_ar, p.name_en, s.starts_at
  from public.slot s
  join public.specialist p on p.id = s.specialist_id
  where p.active
    and s.starts_at > now() + interval '1 hour'
    and s.starts_at < now() + interval '15 days'
    and not exists (
      select 1 from public.booking b
      where b.slot_id = s.id
        and (b.status = 'paid' or (b.status = 'held' and b.held_until > now()))
    )
  order by s.starts_at;
$$;

-- Gives a held time back when the payment page could not be opened.
create function public.release_hold(p_booking_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.booking set status = 'cancelled'
  where id = p_booking_id and status = 'held' and payment_ref is null;
$$;

-- The state of one payment and its booking, for the page she returns to. No name or contact.
create function public.booking_status(p_provider_ref text)
returns table (booking_id uuid, booking_status text, payment_status text, kind text, starts_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select b.id, b.status, pay.status, p.kind, s.starts_at
  from public.payment pay
  join public.booking b on b.id = pay.booking_id
  join public.slot s on s.id = b.slot_id
  join public.specialist p on p.id = s.specialist_id
  where pay.provider = 'tap' and pay.provider_ref = p_provider_ref;
$$;

revoke execute on function public.free_slots() from public, anon, authenticated;
revoke execute on function public.release_hold(uuid) from public, anon, authenticated;
revoke execute on function public.booking_status(text) from public, anon, authenticated;
grant execute on function public.free_slots() to service_role;
grant execute on function public.release_hold(uuid) to service_role;
grant execute on function public.booking_status(text) to service_role;
