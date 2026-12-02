-- JB Academy — esquema de base de datos para Supabase
-- Ejecútalo entero en Supabase > SQL Editor, una sola vez.


-- ---------- Perfiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  role text not null default 'student' check (role in ('student', 'admin')),
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Compras y suscripciones (solo las escribe el webhook de Stripe) ----------
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('community', 'program')),
  status text not null,
  stripe_session_id text unique,
  stripe_subscription_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Cursos y lecciones ----------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  required_plan text not null default 'community' check (required_plan in ('free', 'community', 'program')),
  position int not null default 1,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module text not null default '',
  title text not null,
  kind text not null default 'video' check (kind in ('video', 'theory', 'practice')),
  minutes int not null default 0,
  position int not null default 1,
  video_path text,          -- archivo en el bucket "videos"
  video_url text,           -- o enlace externo (YouTube, Vimeo, Bunny…)
  body text not null default '',
  exercise text not null default '',
  created_at timestamptz not null default now()
);
create index on public.lessons (course_id, position);

-- ---------- Progreso del alumno ----------
create table public.progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  done boolean not null default false,
  answer text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- ---------- Herramientas ----------
create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  channel text not null check (channel in ('voice', 'whatsapp')),
  content text not null,
  created_at timestamptz not null default now()
);

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  html text not null,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  tool text not null,
  created_at timestamptz not null default now()
);
create index on public.ai_usage (user_id, created_at);

-- ---------- Funciones de acceso ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- 0 = gratis, 1 = comunidad, 2 = programa (el programa incluye la comunidad)
create or replace function public.user_level(uid uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(max(case plan when 'program' then 2 when 'community' then 1 end), 0)
  from purchases where user_id = uid and status in ('active', 'trialing', 'paid');
$$;

create or replace function public.can_access_course(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from courses c
    where c.id = cid and c.published
      and (case c.required_plan when 'free' then 0 when 'community' then 1 else 2 end)
          <= public.user_level(auth.uid())
  );
$$;

-- ---------- Permisos de las tablas ----------
-- Los proyectos nuevos de Supabase ya no dan acceso automático a las tablas.
-- La seguridad real la ponen las políticas RLS de abajo.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on public.courses, public.lessons, public.progress, public.prompts, public.sites to authenticated;
grant insert on public.ai_usage to authenticated;

-- ---------- Seguridad por filas (RLS) ----------
alter table public.profiles enable row level security;
alter table public.purchases enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.progress enable row level security;
alter table public.prompts enable row level security;
alter table public.sites enable row level security;
alter table public.ai_usage enable row level security;

create policy "perfil propio o admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
-- El alumno solo puede cambiar su nombre; el rol no se puede tocar desde la app.
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;
create policy "editar perfil propio" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "compras propias o admin" on public.purchases for select using (user_id = auth.uid() or public.is_admin());

create policy "catálogo visible" on public.courses for select using (published or public.is_admin());
create policy "admin gestiona cursos" on public.courses for all using (public.is_admin()) with check (public.is_admin());

create policy "lecciones con acceso" on public.lessons for select using (public.can_access_course(course_id));
create policy "admin gestiona lecciones" on public.lessons for all using (public.is_admin()) with check (public.is_admin());

create policy "progreso propio" on public.progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin ve progreso" on public.progress for select using (public.is_admin());

create policy "prompts propios" on public.prompts for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "páginas propias" on public.sites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "páginas publicadas" on public.sites for select using (published);

create policy "uso IA propio (leer)" on public.ai_usage for select using (user_id = auth.uid());
create policy "uso IA propio (añadir)" on public.ai_usage for insert with check (user_id = auth.uid());

-- ---------- Almacenamiento de vídeos ----------
insert into storage.buckets (id, name, public) values ('videos', 'videos', false)
on conflict (id) do nothing;

create policy "admin sube vídeos" on storage.objects for insert
  with check (bucket_id = 'videos' and public.is_admin());
create policy "admin modifica vídeos" on storage.objects for update
  using (bucket_id = 'videos' and public.is_admin());
create policy "admin borra vídeos" on storage.objects for delete
  using (bucket_id = 'videos' and public.is_admin());
create policy "alumnos con acceso ven vídeos" on storage.objects for select
  using (bucket_id = 'videos' and (public.is_admin() or exists (
    select 1 from public.lessons l
    where l.video_path = storage.objects.name and public.can_access_course(l.course_id)
  )));
