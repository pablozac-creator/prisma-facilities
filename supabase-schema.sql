-- PRISMA FACILITIES -- Schema Supabase
-- Correr en: SQL Editor > New query > Run

-- 1. INSTALACIONES
create table instalaciones (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  cliente    text not null,
  ubicacion  text,
  estado     text not null default 'activa' check (estado in ('activa','inactiva')),
  created_at timestamptz default now()
);

-- 2. PERFILES
create table profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  nombre         text not null,
  rol            text not null check (rol in ('admin','jefe_tecnico','tecnico','cliente_responsable','cliente_gerente')),
  instalacion_id uuid references instalaciones(id),
  created_at     timestamptz default now()
);

-- 3. SECTORES
create table sectores (
  id             uuid primary key default gen_random_uuid(),
  instalacion_id uuid not null references instalaciones(id) on delete cascade,
  nombre         text not null,
  color          text default '#E8721A',
  pin_top        numeric,
  pin_left       numeric,
  created_at     timestamptz default now()
);

-- 4. ORDENES DE TRABAJO
create table ordenes_trabajo (
  id                      uuid primary key default gen_random_uuid(),
  instalacion_id          uuid not null references instalaciones(id),
  sector_id               uuid references sectores(id),
  tipo                    text not null default 'OT' check (tipo in ('OT','OTA')),
  numero                  integer not null default 0,
  titulo                  text not null,
  descripcion             text,
  prioridad               text not null default 'media' check (prioridad in ('baja','media','alta','urgente')),
  estado                  text not null default 'pendiente' check (estado in ('pendiente','asignada','en_progreso','cerrada','certificada','rechazada')),
  presupuesto_monto       numeric,
  presupuesto_descripcion text,
  presupuesto_estado      text check (presupuesto_estado in ('pendiente','aprobado','rechazado')),
  solicitado_por          uuid references profiles(id),
  asignado_a              uuid references profiles(id),
  aprobado_por            uuid references profiles(id),
  certificado_por         uuid references profiles(id),
  fecha_solicitud         timestamptz default now(),
  fecha_inicio            timestamptz,
  fecha_cierre            timestamptz,
  fecha_certificacion     timestamptz,
  semana_programada       date,
  created_at              timestamptz default now()
);

-- 5. JORNADAS
create table jornadas (
  id             uuid primary key default gen_random_uuid(),
  ot_id          uuid references ordenes_trabajo(id) on delete cascade,
  tecnico_id     uuid not null references profiles(id),
  instalacion_id uuid not null references instalaciones(id),
  fecha          date not null default current_date,
  horas          numeric not null check (horas > 0 and horas <= 24),
  descripcion    text,
  created_at     timestamptz default now()
);

-- 6. EVIDENCIAS
create table evidencias (
  id          uuid primary key default gen_random_uuid(),
  ot_id       uuid not null references ordenes_trabajo(id) on delete cascade,
  url         text not null,
  descripcion text,
  subido_por  uuid references profiles(id),
  created_at  timestamptz default now()
);

-- 7. PROGRAMACION SEMANAL
create table programacion_semanal (
  id             uuid primary key default gen_random_uuid(),
  instalacion_id uuid not null references instalaciones(id),
  semana_inicio  date not null,
  ot_id          uuid references ordenes_trabajo(id),
  dia_semana     text check (dia_semana in ('lunes','martes','miercoles','jueves','viernes','sabado')),
  notas          text,
  creado_por     uuid references profiles(id),
  created_at     timestamptz default now()
);

-- 8. CERTIFICACIONES
create table certificaciones (
  id                 uuid primary key default gen_random_uuid(),
  instalacion_id     uuid not null references instalaciones(id),
  periodo            text not null,
  descripcion        text,
  monto_total        numeric,
  estado             text not null default 'borrador' check (estado in ('borrador','presentada','aprobada')),
  generado_por       uuid references profiles(id),
  aprobado_por       uuid references profiles(id),
  fecha_presentacion timestamptz,
  fecha_aprobacion   timestamptz,
  created_at         timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table instalaciones        enable row level security;
alter table profiles             enable row level security;
alter table sectores             enable row level security;
alter table ordenes_trabajo      enable row level security;
alter table jornadas             enable row level security;
alter table evidencias           enable row level security;
alter table programacion_semanal enable row level security;
alter table certificaciones      enable row level security;

-- Funciones helper
create or replace function get_my_rol()
returns text
language sql stable
as 'select rol from profiles where id = auth.uid()';

create or replace function get_my_instalacion()
returns uuid
language sql stable
as 'select instalacion_id from profiles where id = auth.uid()';

-- Policies profiles
create policy "profiles_select" on profiles for select
  using (id = auth.uid() or get_my_rol() = 'admin');

create policy "profiles_insert" on profiles for insert
  with check (get_my_rol() = 'admin');

create policy "profiles_update" on profiles for update
  using (id = auth.uid() or get_my_rol() = 'admin');

-- Policies instalaciones
create policy "instalaciones_select" on instalaciones for select
  using (get_my_rol() = 'admin' or id = get_my_instalacion());

create policy "instalaciones_write" on instalaciones for all
  using (get_my_rol() = 'admin');

-- Policies sectores
create policy "sectores_select" on sectores for select
  using (get_my_rol() = 'admin' or instalacion_id = get_my_instalacion());

create policy "sectores_write" on sectores for all
  using (get_my_rol() in ('admin','jefe_tecnico'));

-- Policies ordenes_trabajo
create policy "ot_select" on ordenes_trabajo for select
  using (get_my_rol() = 'admin' or instalacion_id = get_my_instalacion());

create policy "ot_insert" on ordenes_trabajo for insert
  with check (get_my_rol() in ('admin','jefe_tecnico','cliente_responsable','cliente_gerente'));

create policy "ot_update" on ordenes_trabajo for update
  using (get_my_rol() in ('admin','jefe_tecnico','tecnico','cliente_responsable'));

-- Policies jornadas
create policy "jornadas_select" on jornadas for select
  using (get_my_rol() = 'admin' or instalacion_id = get_my_instalacion());

create policy "jornadas_write" on jornadas for all
  using (get_my_rol() in ('admin','jefe_tecnico','tecnico'));

-- Policies evidencias
create policy "evidencias_select" on evidencias for select
  using (get_my_rol() = 'admin' or
    exists (select 1 from ordenes_trabajo o where o.id = ot_id and o.instalacion_id = get_my_instalacion()));

create policy "evidencias_insert" on evidencias for insert
  with check (get_my_rol() in ('admin','tecnico','jefe_tecnico'));

-- Policies programacion_semanal
create policy "prog_select" on programacion_semanal for select
  using (get_my_rol() = 'admin' or instalacion_id = get_my_instalacion());

create policy "prog_write" on programacion_semanal for all
  using (get_my_rol() in ('admin','jefe_tecnico','cliente_responsable'));

-- Policies certificaciones
create policy "cert_select" on certificaciones for select
  using (get_my_rol() = 'admin' or instalacion_id = get_my_instalacion());

create policy "cert_write" on certificaciones for all
  using (get_my_rol() in ('admin','jefe_tecnico'));

-- ============================================================
-- DATOS DEMO MSU AGRO
-- ============================================================

insert into instalaciones (id, nombre, cliente, ubicacion, estado) values
  ('00000000-0000-0000-0000-000000000001', 'Planta MSU AGRO', 'MSU AGRO S.A.', 'Provincia de Buenos Aires', 'activa');

insert into sectores (instalacion_id, nombre, color, pin_top, pin_left) values
  ('00000000-0000-0000-0000-000000000001', 'Linea Principal',       '#E8721A', 45, 38),
  ('00000000-0000-0000-0000-000000000001', 'Blancheado',            '#3B82F6', 45, 50),
  ('00000000-0000-0000-0000-000000000001', 'Celda de Acopio 01',    '#10B981', 45, 28),
  ('00000000-0000-0000-0000-000000000001', 'DMP',                   '#F59E0B', 45, 20),
  ('00000000-0000-0000-0000-000000000001', 'Secado 01',             '#8B5CF6', 40, 8),
  ('00000000-0000-0000-0000-000000000001', 'Secado 02',             '#EC4899', 55, 8),
  ('00000000-0000-0000-0000-000000000001', 'Taller y Panol',        '#6B7280', 65, 38),
  ('00000000-0000-0000-0000-000000000001', 'Camara de Frio',        '#06B6D4', 65, 48),
  ('00000000-0000-0000-0000-000000000001', 'Almacenaje y Precarga', '#84CC16', 45, 60),
  ('00000000-0000-0000-0000-000000000001', 'Silos DMP',             '#F97316', 25, 8),
  ('00000000-0000-0000-0000-000000000001', 'GLP',                   '#EF4444', 75, 8),
  ('00000000-0000-0000-0000-000000000001', 'Oficinas de Planta',    '#64748B', 30, 68),
  ('00000000-0000-0000-0000-000000000001', 'Sector de Carga',       '#A78BFA', 55, 72);
