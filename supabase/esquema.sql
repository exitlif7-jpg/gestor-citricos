-- Base de datos del Gestor operativo de cítricos (Supabase / PostgreSQL).
-- Se pega completo en Supabase → SQL Editor → Run. Se puede volver a correr sin dañar nada.
--
-- Seguridad: la clave pública de la app (publishable key) está en el código y cualquiera
-- puede verla. Lo que protege los datos son estas reglas (RLS): solo los correos que
-- estén en la tabla `miembros` pueden leer o escribir registros.

-- 1. Miembros del equipo -----------------------------------------------------------
create table if not exists public.miembros (
  correo   text primary key check (correo = lower(correo)),
  nombre   text,
  agregado timestamptz not null default now()
);
alter table public.miembros enable row level security;

drop policy if exists "cada quien ve su registro" on public.miembros;
create policy "cada quien ve su registro" on public.miembros
  for select to authenticated
  using (correo = lower(auth.jwt() ->> 'email'));

-- ¿El usuario que hace la petición es del equipo?
create or replace function public.es_miembro() returns boolean
  language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.miembros where correo = lower(auth.jwt() ->> 'email'));
$$;
revoke all on function public.es_miembro() from public;
grant execute on function public.es_miembro() to authenticated;

-- 2. Registros: recomendaciones, labores y cosechas ---------------------------------
-- `datos` guarda el registro tal como lo usa la app. No se borra nada de verdad:
-- `borrado = true` avisa a los demás teléfonos que lo quiten.
create table if not exists public.registros (
  id             text primary key,
  tipo           text not null check (tipo in ('recipes', 'activities', 'harvests')),
  datos          jsonb not null default '{}'::jsonb,
  borrado        boolean not null default false,
  creado         timestamptz not null default now(),
  creado_por     text,
  actualizado    timestamptz not null default now(),
  modificado_por text
);
create index if not exists registros_actualizado on public.registros (actualizado);

-- La hora y el autor los pone el servidor, no el teléfono (el reloj del teléfono puede estar mal).
create or replace function public.registros_al_guardar() returns trigger
  language plpgsql set search_path = public
as $$
begin
  new.actualizado := clock_timestamp();
  new.modificado_por := lower(auth.jwt() ->> 'email');
  if tg_op = 'INSERT' then
    new.creado := new.actualizado;
    new.creado_por := new.modificado_por;
  else
    new.creado := old.creado;
    new.creado_por := old.creado_por;
  end if;
  return new;
end;
$$;
drop trigger if exists registros_al_guardar on public.registros;
create trigger registros_al_guardar before insert or update on public.registros
  for each row execute function public.registros_al_guardar();

alter table public.registros enable row level security;

drop policy if exists "el equipo lee" on public.registros;
create policy "el equipo lee" on public.registros
  for select to authenticated using (public.es_miembro());

drop policy if exists "el equipo agrega" on public.registros;
create policy "el equipo agrega" on public.registros
  for insert to authenticated with check (public.es_miembro());

drop policy if exists "el equipo edita" on public.registros;
create policy "el equipo edita" on public.registros
  for update to authenticated using (public.es_miembro()) with check (public.es_miembro());
-- Sin regla de DELETE: desde la app nadie puede borrar filas de la base de datos.

-- Permisos de la API: solo usuarios con sesión, y solo lo que la app usa.
-- (El proyecto no da acceso automático a tablas nuevas; los visitantes sin sesión no ven nada.)
revoke all on public.miembros, public.registros from anon, authenticated;
grant select on public.miembros to authenticated;
grant select, insert, update on public.registros to authenticated;

-- 3. Agregar personas al equipo -----------------------------------------------------
-- Cambia el correo y corre solo esta línea (en minúsculas). Repite por cada persona.
-- insert into public.miembros (correo, nombre) values ('correo@ejemplo.com', 'Nombre');
