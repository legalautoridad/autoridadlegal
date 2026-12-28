-- =====================================================================
-- Autoridad Legal — Tarifas y presupuestos de casos
--   Catálogo (fuente: autoridad.legal/honorarios, vigente desde 2026-08-10)
--     * service_prices            precio base / bono de éxito por servicio
--     * price_supplements         suplementos (+200, +300, +500…)
--     * price_supplement_services a qué servicios aplica cada suplemento
--     * payment_options           pago íntegro, financiación, 60/40
--   Casos
--     * cases.service_id          tipo de servicio del caso (relleno automático
--                                 desde incident_type)
--     * case_quotes               presupuesto por caso (versión, estado,
--                                 descuento en € o %, IVA, total)
--     * case_quote_items          líneas: base, suplementos, bono de éxito, extra
--   create_case_quote(case_id)    crea el borrador con el precio del tipo de caso
-- Importes SIN IVA (la página indica que el 21 % se añade en la hoja de encargo).
-- Idempotente. Requiere crm_case_management.sql.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Catálogo de precios
-- ---------------------------------------------------------------------
create table if not exists public.service_prices (
  id                  uuid primary key default gen_random_uuid(),
  service_id          uuid not null references public.services (id) on delete restrict,
  price_kind          text not null check (price_kind in ('base', 'success_fee')),
  name                text not null,
  description         text,
  amount              numeric(10,2) not null check (amount >= 0),
  currency            char(3) not null default 'EUR',
  vat_rate            numeric(5,2) not null default 21,
  amount_includes_vat boolean not null default false,
  includes            text,                -- qué incluye (texto para la web / hoja de encargo)
  conditions          text,                -- condiciones (p. ej. bono solo si conserva el carnet)
  valid_from          date not null default current_date,
  valid_to            date,                -- null = vigente
  source              text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (valid_to is null or valid_to >= valid_from),
  unique (service_id, price_kind, valid_from)
);

-- Solo un precio vigente por servicio y tipo
create unique index if not exists service_prices_one_current
  on public.service_prices (service_id, price_kind) where valid_to is null;

create table if not exists public.price_supplements (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  name         text not null,
  description  text,
  pricing_mode text not null default 'fixed' check (pricing_mode in ('fixed', 'quote')),
  amount       numeric(10,2) check (amount is null or amount >= 0),
  currency     char(3) not null default 'EUR',
  vat_rate     numeric(5,2) not null default 21,
  sort_order   int not null default 0,
  is_active    boolean not null default true,
  valid_from   date not null default current_date,
  valid_to     date,
  source       text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check ((pricing_mode = 'fixed' and amount is not null) or (pricing_mode = 'quote' and amount is null))
);

create table if not exists public.price_supplement_services (
  supplement_id uuid not null references public.price_supplements (id) on delete cascade,
  service_id    uuid not null references public.services (id) on delete cascade,
  primary key (supplement_id, service_id)
);

create table if not exists public.payment_options (
  code                 text primary key,
  name                 text not null,
  description          text,
  kind                 text not null check (kind in ('full', 'financing', 'split')),
  first_payment_pct    numeric(5,2) check (first_payment_pct is null or first_payment_pct between 0 and 100),
  second_payment_days  int,
  max_months           int,
  provider             text,
  is_active            boolean not null default true,
  sort_order           int not null default 0
);


-- ---------------------------------------------------------------------
-- 2. Datos iniciales (autoridad.legal/honorarios, vigente desde 10/08/2026)
-- ---------------------------------------------------------------------
insert into public.service_prices
  (service_id, price_kind, name, description, amount, includes, conditions, valid_from, source)
select s.id, 'base', p.name, p.description, p.amount, p.includes, p.conditions, date '2026-08-10',
       'autoridad.legal/honorarios'
  from (values
    ('alcoholemia',  'Defensa por alcoholemia', 'Juicio rápido con conformidad', 680.00,
       'Precio cerrado. Procurador incluido.', null),
    ('drogas',       'Defensa por drogas al volante', 'Juicio rápido con conformidad', 680.00,
       'Precio cerrado. Procurador incluido.', null),
    ('velocidad',    'Defensa por exceso de velocidad', 'Juicio rápido con conformidad', 680.00,
       'Precio cerrado. Procurador incluido.', null),
    ('sin_carnet',   'Defensa por conducir sin carné', 'Juicio rápido con conformidad', 680.00,
       'Precio cerrado. Procurador incluido.', null),
    ('profesionales','Defensa de conductor profesional (C, D, E)', '680 € base + 500 € suplemento profesional', 1180.00,
       'Procedimiento completo en primera instancia hasta sentencia. Procurador incluido. Protección CAP y tacógrafo digital.', null),
    ('defensa-puntos-carnet', 'Provisión base de defensa técnica (multas y puntos)', 'Vía administrativa, toda España', 350.00,
       null, null)
  ) as p(slug, name, description, amount, includes, conditions)
  join public.services s on s.slug = p.slug
on conflict (service_id, price_kind, valid_from) do nothing;

insert into public.service_prices
  (service_id, price_kind, name, description, amount, conditions, valid_from, source)
select s.id, 'success_fee', 'Bono de éxito', 'Solo si el conductor conserva el permiso vigente', 150.00,
       'Se cobra únicamente si se conserva el carnet en vigor.', date '2026-08-10', 'autoridad.legal/honorarios'
  from public.services s
 where s.slug = 'defensa-puntos-carnet'
on conflict (service_id, price_kind, valid_from) do nothing;

insert into public.price_supplements (code, name, description, pricing_mode, amount, sort_order, valid_from, source)
values
  ('conductor_profesional', 'Conductor profesional / CAP y tacógrafo', 'Permisos C, D, E', 'fixed', 500.00, 10, date '2026-08-10', 'autoridad.legal/honorarios'),
  ('reincidencia',          'Reincidencia o antecedentes penales activos', null, 'fixed', 200.00, 20, date '2026-08-10', 'autoridad.legal/honorarios'),
  ('riesgo_prision',        'Riesgo de prisión efectiva (multirreincidencia)', null, 'fixed', 300.00, 30, date '2026-08-10', 'autoridad.legal/honorarios'),
  ('asistencia_detenido',   'Asistencia urgente al detenido en comisaría', null, 'fixed', 500.00, 40, date '2026-08-10', 'autoridad.legal/honorarios'),
  ('no_conformidad',        'No conformidad / apertura de juicio oral', null, 'fixed', 300.00, 50, date '2026-08-10', 'autoridad.legal/honorarios'),
  ('accidente_lesiones',    'Accidentes, daños, lesiones o reclamaciones', 'Presupuesto específico por escrito', 'quote', null, 60, date '2026-08-10', 'autoridad.legal/honorarios')
on conflict (code) do nothing;

-- A qué servicios aplica cada suplemento
insert into public.price_supplement_services (supplement_id, service_id)
select ps.id, s.id
  from (values
    ('conductor_profesional', array['alcoholemia','drogas','velocidad','sin_carnet']),
    ('reincidencia',          array['alcoholemia','drogas','velocidad','sin_carnet','profesionales']),
    ('riesgo_prision',        array['alcoholemia','drogas','velocidad','sin_carnet','profesionales']),
    ('asistencia_detenido',   array['alcoholemia','drogas','velocidad','sin_carnet','profesionales']),
    ('no_conformidad',        array['alcoholemia','drogas','velocidad','sin_carnet']),
    ('accidente_lesiones',    array['alcoholemia','drogas','velocidad','sin_carnet','profesionales'])
  ) as m(code, slugs)
  join public.price_supplements ps on ps.code = m.code
  join public.services s on s.slug = any (m.slugs)
on conflict do nothing;

insert into public.payment_options (code, name, description, kind, first_payment_pct, second_payment_days, max_months, provider, sort_order)
values
  ('full',        'Pago íntegro directo', 'Pago completo a la firma, tarjeta o transferencia', 'full', 100, null, null, null, 10),
  ('financing',   'Financiación hasta 12 meses', 'Financiación externa sujeta a aprobación', 'financing', null, null, 12, 'Klarna/Stripe', 20),
  ('split_60_40', 'Modalidad híbrida 60/40', '60 % a la firma y 40 % a los 30 días', 'split', 60, 30, null, null, 30)
on conflict (code) do nothing;


-- ---------------------------------------------------------------------
-- 3. Tipo de servicio del caso
-- ---------------------------------------------------------------------
alter table public.cases
  add column if not exists service_id uuid references public.services (id) on delete restrict;

create index if not exists cases_service_idx on public.cases (service_id);

-- incident_type (texto libre del triage) -> services.id
create or replace function public._service_id_for_incident_type(p_incident_type text)
returns uuid
language sql
stable
set search_path = public
as $$
  select s.id
    from public.services s
   where s.slug = case
                    when p_incident_type is null then null
                    when lower(replace(p_incident_type, '-', '_')) in
                         ('multa_puntos', 'multas', 'multa', 'puntos', 'defensa_puntos_carnet')
                      then 'defensa-puntos-carnet'
                    when lower(replace(p_incident_type, '-', '_')) in ('sin_carne', 'sin_carnet')
                      then 'sin_carnet'
                    when lower(p_incident_type) in ('profesional', 'profesionales')
                      then 'profesionales'
                    else lower(p_incident_type)
                  end;
$$;

create or replace function public.cases_fill_service()
returns trigger
language plpgsql
as $$
begin
  if new.service_id is null
     or (tg_op = 'UPDATE' and new.incident_type is distinct from old.incident_type
         and new.service_id is not distinct from old.service_id) then
    new.service_id := coalesce(public._service_id_for_incident_type(new.incident_type), new.service_id);
  end if;
  return new;
end;
$$;

drop trigger if exists cases_fill_service on public.cases;
create trigger cases_fill_service
before insert or update on public.cases
for each row execute function public.cases_fill_service();

-- Rellenar casos existentes (dispara el trigger)
update public.cases set service_id = public._service_id_for_incident_type(incident_type)
 where service_id is null and incident_type is not null;


-- ---------------------------------------------------------------------
-- 4. Presupuestos por caso
-- ---------------------------------------------------------------------
create table if not exists public.case_quotes (
  id                  uuid primary key default gen_random_uuid(),
  case_id             uuid not null references public.cases (id) on delete restrict,
  version             int not null default 1,
  status              text not null default 'draft'
                      check (status in ('draft', 'proposed', 'accepted', 'rejected', 'superseded')),
  service_id          uuid references public.services (id),
  payment_option_code text references public.payment_options (code),
  -- Importes (los calcula el trigger; no se escriben a mano)
  subtotal            numeric(10,2) not null default 0,   -- base + suplementos + extras
  discount_type       text check (discount_type in ('amount', 'percent')),
  discount_value      numeric(10,2),
  discount_amount     numeric(10,2) not null default 0,
  discount_note       text,
  taxable_base        numeric(10,2) not null default 0,   -- subtotal - descuento
  vat_rate            numeric(5,2) not null default 21,
  vat_amount          numeric(10,2) not null default 0,
  total               numeric(10,2) not null default 0,   -- base imponible + IVA
  success_fee_total   numeric(10,2) not null default 0,   -- condicional, aparte del total
  notes               text,
  created_by          uuid references auth.users (id) default auth.uid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  proposed_at         timestamptz,
  decided_at          timestamptz,
  unique (case_id, version),
  check (discount_type is not null or discount_value is null),
  check (discount_value is null or discount_value >= 0),
  check (discount_type <> 'percent' or discount_value <= 100)
);

-- Un único presupuesto aceptado por caso
create unique index if not exists case_quotes_one_accepted
  on public.case_quotes (case_id) where status = 'accepted';

create table if not exists public.case_quote_items (
  id               uuid primary key default gen_random_uuid(),
  quote_id         uuid not null references public.case_quotes (id) on delete cascade,
  item_kind        text not null check (item_kind in ('base', 'supplement', 'success_fee', 'custom')),
  service_price_id uuid references public.service_prices (id),
  supplement_id    uuid references public.price_supplements (id),
  description      text not null,
  quantity         int not null default 1 check (quantity > 0),
  unit_amount      numeric(10,2) not null check (unit_amount >= 0),   -- copia del precio al crear la línea
  sort_order       int not null default 0,
  created_at       timestamptz not null default now()
);

create index if not exists case_quote_items_quote_idx on public.case_quote_items (quote_id, sort_order);


-- ---------------------------------------------------------------------
-- 5. Cálculo de importes y bloqueo
-- ---------------------------------------------------------------------
create or replace function public.case_quotes_before_write()
returns trigger
language plpgsql
as $$
declare
  v_subtotal numeric(10,2);
  v_success  numeric(10,2);
begin
  -- Un presupuesto ya decidido no cambia (solo puede pasar a 'superseded')
  if tg_op = 'UPDATE' and old.status in ('accepted', 'rejected', 'superseded') then
    if not (new.status = 'superseded' and old.status <> 'superseded') then
      raise exception 'El presupuesto está % y no se puede modificar', old.status using errcode = '22023';
    end if;
  end if;

  select coalesce(sum(quantity * unit_amount) filter (where item_kind <> 'success_fee'), 0),
         coalesce(sum(quantity * unit_amount) filter (where item_kind =  'success_fee'), 0)
    into v_subtotal, v_success
    from public.case_quote_items
   where quote_id = new.id;

  new.subtotal          := v_subtotal;
  new.success_fee_total := v_success;

  if new.discount_type is null then
    new.discount_value  := null;
    new.discount_amount := 0;
  elsif new.discount_type = 'percent' then
    new.discount_amount := round(v_subtotal * new.discount_value / 100, 2);
  else
    new.discount_amount := new.discount_value;
  end if;

  if new.discount_amount > v_subtotal then
    raise exception 'El descuento (%) supera el subtotal (%)', new.discount_amount, v_subtotal
      using errcode = '23514';
  end if;

  new.taxable_base := v_subtotal - new.discount_amount;
  new.vat_amount   := round(new.taxable_base * new.vat_rate / 100, 2);
  new.total        := new.taxable_base + new.vat_amount;
  new.updated_at   := now();

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'proposed' then new.proposed_at := now(); end if;
    if new.status in ('accepted', 'rejected') then new.decided_at := now(); end if;
  end if;
  return new;
end;
$$;

drop trigger if exists case_quotes_before_write on public.case_quotes;
create trigger case_quotes_before_write
before insert or update on public.case_quotes
for each row execute function public.case_quotes_before_write();

-- Las líneas solo se tocan en borrador; después recalculan el presupuesto
create or replace function public.case_quote_items_guard()
returns trigger
language plpgsql
as $$
declare
  v_quote uuid := coalesce(new.quote_id, old.quote_id);
  v_status text;
begin
  select status into v_status from public.case_quotes where id = v_quote;
  if v_status is distinct from 'draft' then
    raise exception 'Solo se pueden modificar las líneas de un presupuesto en borrador' using errcode = '22023';
  end if;
  return coalesce(new, old);
end;
$$;

create or replace function public.case_quote_items_recalc()
returns trigger
language plpgsql
as $$
begin
  update public.case_quotes set updated_at = now()
   where id = coalesce(new.quote_id, old.quote_id);
  return null;
end;
$$;

drop trigger if exists case_quote_items_guard on public.case_quote_items;
create trigger case_quote_items_guard
before insert or update or delete on public.case_quote_items
for each row execute function public.case_quote_items_guard();

drop trigger if exists case_quote_items_recalc on public.case_quote_items;
create trigger case_quote_items_recalc
after insert or update or delete on public.case_quote_items
for each row execute function public.case_quote_items_recalc();


-- ---------------------------------------------------------------------
-- 6. Permisos
-- ---------------------------------------------------------------------
create or replace function public._can_access_case(p_case_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
      or exists (select 1 from public.cases c
                  where c.id = p_case_id and c.assigned_lawyer_id = auth.uid());
$$;

-- Editar el presupuesto: admin, o abogado asignado con el caso activo
create or replace function public._can_edit_case(p_case_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
      or exists (select 1 from public.cases c
                  where c.id = p_case_id
                    and c.assigned_lawyer_id = auth.uid()
                    and c.status in ('PENDING', 'OPEN', 'IN_PROGRESS'));
$$;

revoke all on function public._can_access_case(uuid) from public, anon;
revoke all on function public._can_edit_case(uuid)   from public, anon;
grant execute on function public._can_access_case(uuid) to authenticated;
grant execute on function public._can_edit_case(uuid)   to authenticated;

alter table public.service_prices            enable row level security;
alter table public.price_supplements         enable row level security;
alter table public.price_supplement_services enable row level security;
alter table public.payment_options           enable row level security;
alter table public.case_quotes               enable row level security;
alter table public.case_quote_items          enable row level security;

-- Catálogo: lectura pública (la web /honorarios puede leer de aquí); escritura solo admin
drop policy if exists service_prices_read on public.service_prices;
create policy service_prices_read on public.service_prices for select to anon, authenticated using (true);
drop policy if exists service_prices_admin on public.service_prices;
create policy service_prices_admin on public.service_prices for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists price_supplements_read on public.price_supplements;
create policy price_supplements_read on public.price_supplements for select to anon, authenticated using (true);
drop policy if exists price_supplements_admin on public.price_supplements;
create policy price_supplements_admin on public.price_supplements for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists price_supplement_services_read on public.price_supplement_services;
create policy price_supplement_services_read on public.price_supplement_services for select to anon, authenticated using (true);
drop policy if exists price_supplement_services_admin on public.price_supplement_services;
create policy price_supplement_services_admin on public.price_supplement_services for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists payment_options_read on public.payment_options;
create policy payment_options_read on public.payment_options for select to anon, authenticated using (true);
drop policy if exists payment_options_admin on public.payment_options;
create policy payment_options_admin on public.payment_options for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Presupuestos: ver = puede ver el caso; crear/editar = puede editar el caso; borrar = admin
drop policy if exists case_quotes_select on public.case_quotes;
create policy case_quotes_select on public.case_quotes for select to authenticated
  using (public._can_access_case(case_id));
drop policy if exists case_quotes_insert on public.case_quotes;
create policy case_quotes_insert on public.case_quotes for insert to authenticated
  with check (public._can_edit_case(case_id));
drop policy if exists case_quotes_update on public.case_quotes;
create policy case_quotes_update on public.case_quotes for update to authenticated
  using (public._can_edit_case(case_id)) with check (public._can_edit_case(case_id));
drop policy if exists case_quotes_delete on public.case_quotes;
create policy case_quotes_delete on public.case_quotes for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists case_quote_items_select on public.case_quote_items;
create policy case_quote_items_select on public.case_quote_items for select to authenticated
  using (exists (select 1 from public.case_quotes q
                  where q.id = case_quote_items.quote_id and public._can_access_case(q.case_id)));
drop policy if exists case_quote_items_write on public.case_quote_items;
create policy case_quote_items_write on public.case_quote_items for all to authenticated
  using (exists (select 1 from public.case_quotes q
                  where q.id = case_quote_items.quote_id and public._can_edit_case(q.case_id)))
  with check (exists (select 1 from public.case_quotes q
                       where q.id = case_quote_items.quote_id and public._can_edit_case(q.case_id)));

grant select on public.service_prices, public.price_supplements,
                public.price_supplement_services, public.payment_options to anon, authenticated;
grant insert, update, delete on public.service_prices, public.price_supplements,
                public.price_supplement_services, public.payment_options to authenticated;
grant select, insert, update, delete on public.case_quotes, public.case_quote_items to authenticated;


-- ---------------------------------------------------------------------
-- 7. Crear el presupuesto inicial de un caso según su tipo
--    Marca como 'superseded' los borradores/propuestas anteriores.
-- ---------------------------------------------------------------------
create or replace function public.create_case_quote(p_case_id uuid, p_payment_option text default 'full')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_case     public.cases%rowtype;
  v_quote_id uuid;
  v_version  int;
begin
  select * into v_case from public.cases where id = p_case_id for update;
  if not found then
    raise exception 'Caso % no encontrado', p_case_id using errcode = 'P0002';
  end if;
  if not public._can_edit_case(p_case_id) then
    raise exception 'No tienes permiso sobre este caso' using errcode = '42501';
  end if;
  if v_case.service_id is null then
    raise exception 'El caso no tiene tipo de servicio: indica el tipo de asunto' using errcode = 'AL002';
  end if;
  if exists (select 1 from public.case_quotes where case_id = p_case_id and status = 'accepted') then
    raise exception 'El caso ya tiene un presupuesto aceptado' using errcode = '22023';
  end if;

  update public.case_quotes set status = 'superseded'
   where case_id = p_case_id and status in ('draft', 'proposed');

  select coalesce(max(version), 0) + 1 into v_version from public.case_quotes where case_id = p_case_id;

  insert into public.case_quotes (case_id, version, status, service_id, payment_option_code, created_by)
  values (p_case_id, v_version, 'draft', v_case.service_id, p_payment_option, auth.uid())
  returning id into v_quote_id;

  -- Precio vigente HOY (no el programado para una fecha futura)
  insert into public.case_quote_items (quote_id, item_kind, service_price_id, description, unit_amount, sort_order)
  select v_quote_id, sp.price_kind, sp.id, sp.name, sp.amount,
         case sp.price_kind when 'base' then 0 else 100 end
    from public.service_prices sp
   where sp.service_id = v_case.service_id
     and sp.valid_from <= current_date
     and (sp.valid_to is null or sp.valid_to >= current_date);

  if not exists (select 1 from public.case_quote_items where quote_id = v_quote_id and item_kind = 'base') then
    raise exception 'No hay precio base vigente para este servicio' using errcode = 'AL003';
  end if;

  return v_quote_id;
end;
$$;

revoke all on function public.create_case_quote(uuid, text) from public, anon;
grant execute on function public.create_case_quote(uuid, text) to authenticated;


-- ---------------------------------------------------------------------
-- 8. Administración de precios (solo admin)
--    Cambiar un precio = cerrar el vigente el día anterior y abrir uno nuevo.
--    Así se conserva el historial y los presupuestos ya hechos no cambian
--    (cada línea guarda una copia del importe).
-- ---------------------------------------------------------------------
create or replace function public.set_service_price(
  p_service_id  uuid,
  p_price_kind  text,
  p_amount      numeric,
  p_valid_from  date default current_date,
  p_name        text default null,
  p_description text default null,
  p_includes    text default null,
  p_conditions  text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_open public.service_prices%rowtype;
  v_id   uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Solo un admin puede cambiar precios' using errcode = '42501';
  end if;
  if p_price_kind not in ('base', 'success_fee') then
    raise exception 'Tipo de precio no válido' using errcode = '22023';
  end if;
  if p_amount is null or p_amount < 0 then
    raise exception 'Importe no válido' using errcode = '23514';
  end if;
  if not exists (select 1 from public.services where id = p_service_id) then
    raise exception 'Servicio no encontrado' using errcode = 'P0002';
  end if;

  -- Precio abierto (sin fecha de fin) de ese servicio y tipo
  select * into v_open from public.service_prices
   where service_id = p_service_id and price_kind = p_price_kind and valid_to is null
   for update;

  if found and v_open.valid_from = p_valid_from then
    -- Corrección el mismo día de inicio: se actualiza en el sitio
    update public.service_prices
       set amount      = round(p_amount, 2),
           name        = coalesce(p_name, name),
           description = coalesce(p_description, description),
           includes    = coalesce(p_includes, includes),
           conditions  = coalesce(p_conditions, conditions),
           updated_at  = now()
     where id = v_open.id;
    return v_open.id;
  end if;

  if found and p_valid_from < v_open.valid_from then
    raise exception 'La fecha de inicio debe ser posterior a la del precio actual (%)', v_open.valid_from
      using errcode = '22023';
  end if;

  if found then
    update public.service_prices set valid_to = p_valid_from - 1, updated_at = now() where id = v_open.id;
  end if;

  insert into public.service_prices
    (service_id, price_kind, name, description, amount, includes, conditions, valid_from, source)
  values
    (p_service_id, p_price_kind,
     coalesce(p_name, v_open.name, case p_price_kind when 'base' then 'Precio base' else 'Bono de éxito' end),
     coalesce(p_description, v_open.description), round(p_amount, 2),
     coalesce(p_includes, v_open.includes), coalesce(p_conditions, v_open.conditions),
     p_valid_from, 'admin')
  returning id into v_id;

  return v_id;
end;
$$;

-- Dejar de ofrecer un precio (p. ej. quitar el bono de éxito) a partir de una fecha
create or replace function public.end_service_price(p_service_id uuid, p_price_kind text, p_last_day date default current_date)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Solo un admin puede cambiar precios' using errcode = '42501';
  end if;
  update public.service_prices
     set valid_to = p_last_day, updated_at = now()
   where service_id = p_service_id and price_kind = p_price_kind and valid_to is null
     and valid_from <= p_last_day;
  if not found then
    raise exception 'No hay un precio abierto que cerrar en esa fecha' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_service_price(uuid, text, numeric, date, text, text, text, text) from public, anon;
revoke all on function public.end_service_price(uuid, text, date) from public, anon;
grant execute on function public.set_service_price(uuid, text, numeric, date, text, text, text, text) to authenticated;
grant execute on function public.end_service_price(uuid, text, date) to authenticated;


-- ---------------------------------------------------------------------
-- 9. Verificar
-- ---------------------------------------------------------------------
-- select s.slug, sp.price_kind, sp.amount from service_prices sp join services s on s.id = sp.service_id order by 1,2;
-- select ps.code, ps.amount, array_agg(s.slug) from price_supplements ps
--   join price_supplement_services pss on pss.supplement_id = ps.id join services s on s.id = pss.service_id group by 1,2;
