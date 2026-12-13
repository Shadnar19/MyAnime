-- =====================================================
-- MyAnime · Novedades de "Mi lista"
-- Ejecutar UNA vez en Supabase > SQL Editor
-- (es seguro volver a ejecutarlo: no rompe nada)
-- =====================================================

-- 1. Seguimiento, notas personales y favoritos
alter table public.animes_favoritos
  add column if not exists mi_puntuacion  smallint,
  add column if not exists episodios       integer,
  add column if not exists episodio_actual integer not null default 0,
  add column if not exists fecha_fin       date,
  add column if not exists notas           text,
  add column if not exists favorito        boolean not null default false;

alter table public.animes_favoritos
  drop constraint if exists animes_favoritos_mi_puntuacion_check;
alter table public.animes_favoritos
  add constraint animes_favoritos_mi_puntuacion_check
  check (mi_puntuacion between 1 and 10);

alter table public.animes_favoritos
  drop constraint if exists animes_favoritos_notas_largo_check;
alter table public.animes_favoritos
  add constraint animes_favoritos_notas_largo_check
  check (notas is null or char_length(notas) <= 1000);

-- 2. Lista pública (enlace para compartir)
create table if not exists public.listas_publicas (
  user_id   uuid primary key references auth.users on delete cascade default auth.uid(),
  token     text not null unique default replace(gen_random_uuid()::text, '-', ''),
  activa    boolean not null default true,
  creado_en timestamptz not null default now()
);

alter table public.listas_publicas enable row level security;

grant select, insert, update, delete on table public.listas_publicas to authenticated;

drop policy if exists "Ver mi enlace"        on public.listas_publicas;
drop policy if exists "Crear mi enlace"      on public.listas_publicas;
drop policy if exists "Actualizar mi enlace" on public.listas_publicas;
drop policy if exists "Borrar mi enlace"     on public.listas_publicas;

create policy "Ver mi enlace"        on public.listas_publicas for select to authenticated using ( auth.uid() = user_id );
create policy "Crear mi enlace"      on public.listas_publicas for insert to authenticated with check ( auth.uid() = user_id );
create policy "Actualizar mi enlace" on public.listas_publicas for update to authenticated using ( auth.uid() = user_id ) with check ( auth.uid() = user_id );
create policy "Borrar mi enlace"     on public.listas_publicas for delete to authenticated using ( auth.uid() = user_id );

-- 3. Función que lee una lista pública a partir de su token.
--    Devuelve SOLO datos básicos: nunca tus notas personales ni tu usuario.
create or replace function public.lista_publica(p_token text)
returns table (
  titulo text, imagen text, puntuacion numeric, mi_puntuacion smallint,
  estado text, generos text[], extra text, sinopsis text,
  anilist_id integer, favorito boolean, episodios integer, episodio_actual integer
)
language sql
security definer
set search_path = public
stable
as $$
  select a.titulo, a.imagen, a.puntuacion, a.mi_puntuacion,
         a.estado, a.generos, a.extra, a.sinopsis,
         a.anilist_id, a.favorito, a.episodios, a.episodio_actual
  from public.animes_favoritos a
  join public.listas_publicas l on l.user_id = a.user_id
  where l.token = p_token and l.activa
  order by a.creado_en desc;
$$;

revoke all on function public.lista_publica(text) from public;
grant execute on function public.lista_publica(text) to anon, authenticated;
