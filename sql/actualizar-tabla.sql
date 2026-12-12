-- =====================================================
-- MyAnime · Actualización de la tabla animes_favoritos
-- Ejecutar UNA vez en Supabase > SQL Editor
-- (es seguro volver a ejecutarlo: no rompe nada)
-- =====================================================

-- 1. Permisos: a tu script le faltaba UPDATE (necesario para cambiar el estado)
grant select, insert, update, delete on table public.animes_favoritos to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 2. Nuevas columnas para guardar los datos de la API (AniList)
alter table public.animes_favoritos
  add column if not exists anilist_id integer,
  add column if not exists imagen     text,
  add column if not exists puntuacion numeric(3,1),
  add column if not exists sinopsis   text,
  add column if not exists generos    text[] default '{}',
  add column if not exists extra      text,
  add column if not exists estado     text not null default 'pendiente';

-- 3. Solo se admiten tres estados
alter table public.animes_favoritos
  drop constraint if exists animes_favoritos_estado_check;
alter table public.animes_favoritos
  add constraint animes_favoritos_estado_check
  check (estado in ('viendo', 'pendiente', 'completado'));

-- 3b. Tu puntuación personal (1 a 10, opcional)
alter table public.animes_favoritos
  add column if not exists mi_puntuacion smallint;
alter table public.animes_favoritos
  drop constraint if exists animes_favoritos_mi_puntuacion_check;
alter table public.animes_favoritos
  add constraint animes_favoritos_mi_puntuacion_check
  check (mi_puntuacion between 1 and 10);

-- 4. Evitar duplicados: un usuario no puede guardar dos veces el mismo anime
create unique index if not exists animes_usuario_anilist_unico
  on public.animes_favoritos (user_id, anilist_id)
  where anilist_id is not null;

-- 5. Regla RLS nueva: cada usuario solo puede ACTUALIZAR sus propios animes
alter table public.animes_favoritos enable row level security;

drop policy if exists "Usuarios actualizan sus propios animes" on public.animes_favoritos;
create policy "Usuarios actualizan sus propios animes"
on public.animes_favoritos for update
to authenticated
using ( auth.uid() = user_id )
with check ( auth.uid() = user_id );
