-- Ahorita Vuelvo: letreros QR dinámicos

create extension if not exists pgcrypto;

create or replace function public.short_code(n int default 6) returns text
language sql volatile as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random()*31)::int, 1), '')
  from generate_series(1, n)
$$;

-- Perfiles ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  friend_code text not null unique default public.short_code(8),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "perfiles visibles" on public.profiles for select using (true);
create policy "crear mi perfil" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "editar mi perfil" on public.profiles for update to authenticated using (id = auth.uid());

-- Amistades (bidireccionales, se crean vía RPC) -----------------------
create table public.friendships (
  user_id uuid not null references public.profiles on delete cascade,
  friend_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
alter table public.friendships enable row level security;
create policy "ver mis amistades" on public.friendships for select to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());
create policy "borrar mis amistades" on public.friendships for delete to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());

create or replace function public.add_friend(code text) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare f public.profiles;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select * into f from public.profiles where friend_code = lower(code);
  if f.id is null then raise exception 'Código no encontrado'; end if;
  if f.id = auth.uid() then raise exception 'Ese eres tú 🙃'; end if;
  insert into public.friendships values (auth.uid(), f.id, now()), (f.id, auth.uid(), now())
    on conflict do nothing;
  return f;
end $$;

-- Letreros --------------------------------------------------------------
create table public.signs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles on delete cascade default auth.uid(),
  slug text not null unique default public.short_code(6),
  name text not null default 'Mi letrero',
  message text not null default 'Ahorita vuelvo',
  sticker text not null default '🚽',
  color text not null default '#3ECF8E',
  visibility text not null default 'public' check (visibility in ('public','friends')),
  back_at timestamptz,
  views int not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.signs enable row level security;
alter table public.signs replica identity full;

create or replace function public.can_see_sign(s_owner uuid, s_visibility text) returns boolean
language sql stable security definer set search_path = public as $$
  select s_visibility = 'public'
      or s_owner = auth.uid()
      or exists (select 1 from public.friendships where user_id = s_owner and friend_id = auth.uid())
$$;

create policy "ver letreros" on public.signs for select using (public.can_see_sign(owner, visibility));
create policy "crear letreros" on public.signs for insert to authenticated with check (owner = auth.uid());
create policy "editar letreros" on public.signs for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "borrar letreros" on public.signs for delete to authenticated using (owner = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger signs_touch before update of message, sticker, color, visibility, back_at, name
  on public.signs for each row execute function public.touch_updated_at();

create or replace function public.bump_view(s text) returns void
language sql security definer set search_path = public as $$
  update public.signs set views = views + 1 where slug = s and public.can_see_sign(owner, visibility)
$$;

-- Mensajes frecuentes por usuario --------------------------------------
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles on delete cascade default auth.uid(),
  message text not null,
  sticker text not null default '💬',
  created_at timestamptz not null default now()
);
alter table public.favorites enable row level security;
create policy "mis frecuentes" on public.favorites for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- Reacciones (cualquiera que pueda ver el letrero) ---------------------
create table public.reactions (
  id bigint generated always as identity primary key,
  sign_id uuid not null references public.signs on delete cascade,
  emoji text not null check (emoji in ('😂','👍','❤️','💩','🔥','😱')),
  created_at timestamptz not null default now()
);
alter table public.reactions enable row level security;
create policy "ver reacciones" on public.reactions for select
  using (exists (select 1 from public.signs s where s.id = sign_id));
create policy "reaccionar" on public.reactions for insert
  with check (exists (select 1 from public.signs s where s.id = sign_id));

grant select on public.profiles, public.signs, public.reactions to anon;
grant insert on public.reactions to anon;
grant execute on function public.bump_view(text) to anon, authenticated;
grant execute on function public.add_friend(text) to authenticated;

-- Realtime ----------------------------------------------------------------
alter publication supabase_realtime add table public.signs, public.reactions;
