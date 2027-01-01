create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.boxes (id bigint generated always as identity primary key, code_hash text not null unique, created_at timestamptz not null default now());
create sequence private.rev;
create table private.items (box bigint not null references private.boxes(id) on delete cascade, doc text not null, key text not null, val jsonb, ts bigint not null, rev bigint not null, primary key (box, doc, key));
create index items_box_rev on private.items (box, rev);
alter table private.boxes enable row level security;
alter table private.items enable row level security;
create function public.sync(p_code text, p_since bigint default 0, p_items jsonb default '[]', p_new boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_hash text; v_box bigint; v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint; v_out jsonb; v_rev bigint;
begin
  if p_code is null or p_code !~ '^[A-HJ-NP-Z2-9]{16}$' then return jsonb_build_object('error', 'code'); end if;
  v_hash := encode(sha256(convert_to('daily-philosophy:' || p_code, 'UTF8')), 'hex');
  if p_new then
    perform pg_advisory_xact_lock(7001);
    if (select count(*) from private.boxes) >= 20 then return jsonb_build_object('error', 'full'); end if;
    insert into private.boxes (code_hash) values (v_hash) on conflict do nothing;
  end if;
  select id into v_box from private.boxes where code_hash = v_hash;
  if v_box is null then return jsonb_build_object('error', 'code'); end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 500 or pg_column_size(p_items) > 1000000 then
    return jsonb_build_object('error', 'size');
  end if;
  perform pg_advisory_xact_lock(7002, v_box::int);
  if jsonb_array_length(p_items) > 0 then
    if (select count(*) from private.items where box = v_box) > 20000 then return jsonb_build_object('error', 'size'); end if;
    insert into private.items as i (box, doc, key, val, ts, rev)
    select distinct on (x->>'d', x->>'k') v_box, x->>'d', x->>'k', nullif(x->'v', 'null'::jsonb), least((x->>'t')::bigint, v_now + 1000), nextval('private.rev')
    from jsonb_array_elements(p_items) x
    where x->>'d' in ('kept','own','met','note','hide','pin','edit','lnk','gone','linfo','lfav','cats','ext') and length(x->>'k') between 1 and 1200 and (x->>'t') ~ '^\d{1,15}$'
    order by x->>'d', x->>'k', (x->>'t')::bigint desc
    on conflict (box, doc, key) do update set val = excluded.val, ts = excluded.ts, rev = excluded.rev where excluded.ts > i.ts;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('d', doc, 'k', key, 'v', val, 't', ts) order by rev), '[]'), coalesce(max(rev), p_since)
    into v_out, v_rev from private.items where box = v_box and rev > p_since;
  return jsonb_build_object('rev', v_rev, 'items', v_out);
end $$;
revoke all on function public.sync(text, bigint, jsonb, boolean) from public, authenticated;
grant execute on function public.sync(text, bigint, jsonb, boolean) to anon;

-- Later change: more apps with the same account
begin;create function public.sync(p_code text, p_since bigint, p_items jsonb, p_new boolean, p_docs text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_hash text; v_box bigint; v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint; v_out jsonb; v_rev bigint;
begin
  if p_code is null or p_code !~ '^[A-HJ-NP-Z2-9]{16}$' then return jsonb_build_object('error', 'code'); end if;
  v_hash := encode(sha256(convert_to('daily-philosophy:' || p_code, 'UTF8')), 'hex');
  if p_new then
    perform pg_advisory_xact_lock(7001);
    if (select count(*) from private.boxes) >= 20 then return jsonb_build_object('error', 'full'); end if;
    insert into private.boxes (code_hash) values (v_hash) on conflict do nothing;
  end if;
  select id into v_box from private.boxes where code_hash = v_hash;
  if v_box is null then return jsonb_build_object('error', 'code'); end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 500 or pg_column_size(p_items) > 1000000 then
    return jsonb_build_object('error', 'size');
  end if;
  perform pg_advisory_xact_lock(7002, v_box::int);
  if jsonb_array_length(p_items) > 0 then
    if (select count(*) from private.items where box = v_box) > 20000 then return jsonb_build_object('error', 'size'); end if;
    insert into private.items as i (box, doc, key, val, ts, rev)
    select distinct on (x->>'d', x->>'k') v_box, x->>'d', x->>'k', nullif(x->'v', 'null'::jsonb), least((x->>'t')::bigint, v_now + 1000), nextval('private.rev')
    from jsonb_array_elements(p_items) x
    where x->>'d' in ('kept','own','met','note','hide','pin','edit','lnk','gone','linfo','lfav','cats','ext','todo','todogroup','todoset') and length(x->>'k') between 1 and 1200 and (x->>'t') ~ '^\d{1,15}$'
    order by x->>'d', x->>'k', (x->>'t')::bigint desc
    on conflict (box, doc, key) do update set val = excluded.val, ts = excluded.ts, rev = excluded.rev where excluded.ts > i.ts;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('d', doc, 'k', key, 'v', val, 't', ts) order by rev), '[]'), coalesce(max(rev), p_since)
    into v_out, v_rev from private.items where box = v_box and rev > p_since and doc = any (p_docs);
  return jsonb_build_object('rev', v_rev, 'items', v_out);
end $$;
revoke all on function public.sync(text, bigint, jsonb, boolean, text[]) from public, authenticated;grant execute on function public.sync(text, bigint, jsonb, boolean, text[]) to anon;
create or replace function public.sync(p_code text, p_since bigint default 0, p_items jsonb default '[]', p_new boolean default false)
returns jsonb language sql security definer set search_path = '' as $$
  select public.sync(p_code, p_since, p_items, p_new, array['kept','own','met','note','hide','pin','edit','lnk','gone','linfo','lfav','cats','ext'])
$$;commit;
