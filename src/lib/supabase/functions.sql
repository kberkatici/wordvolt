-- Günlük hak sınırı: misafir (anonim) 3, üye 10
create or replace function public.daily_limit()
returns integer
language sql
stable
as $$
  select case
    when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then 3
    else 10
  end;
$$;

-- Bugün kaç hak kullanıldı / kaç hak kaldı (hak harcamaz)
create or replace function public.get_daily_status()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Europe/Istanbul')::date;
  used integer;
  lim integer := public.daily_limit();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select count(*) into used
  from public.play_sessions
  where user_id = uid and play_date = today;

  return json_build_object(
    'used', used,
    'limit', lim,
    'remaining', greatest(lim - used, 0)
  );
end;
$$;

-- Yeni tur başlatır ve bir hak harcar; hak yoksa reddeder
create or replace function public.start_round()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Europe/Istanbul')::date;
  used integer;
  lim integer := public.daily_limit();
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  -- Aynı anda gelen iki isteğin limiti aşmaması için kullanıcıyı kilitle
  perform pg_advisory_xact_lock(hashtext(uid::text));

  select count(*) into used
  from public.play_sessions
  where user_id = uid and play_date = today;

  if used >= lim then
    return json_build_object('allowed', false, 'limit', lim, 'remaining', 0);
  end if;

  insert into public.play_sessions (user_id, play_date)
  values (uid, today)
  returning id into new_id;

  return json_build_object(
    'allowed', true,
    'session_id', new_id,
    'limit', lim,
    'remaining', lim - used - 1
  );
end;
$$;

-- Çağırma izinleri: yalnızca giriş yapmış (misafir dahil) kullanıcılar
revoke execute on function public.daily_limit() from public, anon, authenticated;
revoke execute on function public.get_daily_status() from public, anon;
revoke execute on function public.start_round() from public, anon;
grant execute on function public.get_daily_status() to authenticated;
grant execute on function public.start_round() to authenticated;