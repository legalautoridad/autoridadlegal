-- =====================================================================
-- Autoridad Legal — CRM lead lifecycle
--   * leads.status: new -> contacted -> converted | discarded
--   * every case MUST have a client (cases.client_id NOT NULL)
--   * open a case from a lead        -> open_case_from_lead()
--   * open a case for existing client -> open_case_for_client()
--   * discard / reopen a lead         -> discard_lead() / reopen_lead()
--
-- Idempotent. Safe to run whether or not open_case_from_lead.sql was
-- applied before (this file supersedes it).
-- Requires (already applied): clients, normalize_es_phone(),
--   is_platform_admin(), convert_lead_to_client().
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. New columns on leads
-- ---------------------------------------------------------------------
alter table public.leads
  add column if not exists status            text not null default 'new',
  add column if not exists converted_at      timestamptz,
  add column if not exists converted_case_id uuid references public.cases (id) on delete set null,
  add column if not exists discard_reason    text,
  add column if not exists discard_notes     text,
  add column if not exists discarded_at      timestamptz,
  add column if not exists discarded_by      uuid references auth.users (id);

comment on column public.leads.status         is 'new | contacted | converted | discarded';
comment on column public.leads.discard_reason is 'Why the lead did not hire us (reason code, see check constraint).';

create index if not exists leads_status_idx on public.leads (status, created_at desc);

-- One case per lead
create unique index if not exists cases_lead_id_key
  on public.cases (lead_id) where lead_id is not null;


-- ---------------------------------------------------------------------
-- 2. Internal helper: create or reuse a client from a lead's data.
--    No permission check -> NOT callable by API users.
-- ---------------------------------------------------------------------
create or replace function public._client_from_lead(p_lead_id uuid, p_actor uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead      public.leads%rowtype;
  v_phone     text;
  v_email     text;
  v_client_id uuid;
begin
  select * into v_lead from public.leads where id = p_lead_id;
  if not found then
    raise exception 'Lead % not found', p_lead_id using errcode = 'P0002';
  end if;

  v_phone := public.normalize_es_phone(v_lead.phone);
  v_email := nullif(lower(btrim(v_lead.email)), '');

  if v_phone is null and v_email is null then
    raise exception 'Lead % has no phone or email, cannot create a client', p_lead_id
      using errcode = '23502';
  end if;

  if v_phone is not null then
    insert into public.clients (source_lead_id, full_name, email, phone, city, work_status, converted_by)
    values (p_lead_id, coalesce(nullif(btrim(v_lead.name), ''), 'Sin nombre'),
            v_email, v_phone, v_lead.city, v_lead.work_status, p_actor)
    on conflict (phone) where phone is not null
    do update set
      email       = coalesce(public.clients.email, excluded.email),
      city        = coalesce(public.clients.city,  excluded.city),
      work_status = coalesce(excluded.work_status, public.clients.work_status)
    returning id into v_client_id;
  else
    select id into v_client_id from public.clients where lower(email) = v_email limit 1;
    if v_client_id is null then
      insert into public.clients (source_lead_id, full_name, email, city, work_status, converted_by)
      values (p_lead_id, coalesce(nullif(btrim(v_lead.name), ''), 'Sin nombre'),
              v_email, v_lead.city, v_lead.work_status, p_actor)
      returning id into v_client_id;
    end if;
  end if;

  return v_client_id;
end;
$$;

revoke all on function public._client_from_lead(uuid, uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 3. convert_lead_to_client (already exists) now reuses the helper
-- ---------------------------------------------------------------------
create or replace function public.convert_lead_to_client(p_lead_id uuid, p_case_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed_by uuid;
  v_client_id  uuid;
begin
  select claimed_by into v_claimed_by from public.leads where id = p_lead_id;
  if not found then
    raise exception 'Lead % not found', p_lead_id using errcode = 'P0002';
  end if;
  if not (public.is_platform_admin() or v_claimed_by = auth.uid()) then
    raise exception 'Not allowed to convert lead %', p_lead_id using errcode = '42501';
  end if;

  v_client_id := public._client_from_lead(p_lead_id, auth.uid());

  update public.cases
     set client_id = v_client_id
   where lead_id = p_lead_id
     and (p_case_id is null or id = p_case_id)
     and client_id is null;

  return v_client_id;
end;
$$;

revoke all on function public.convert_lead_to_client(uuid, uuid) from public, anon;
grant execute on function public.convert_lead_to_client(uuid, uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 4. Triggers on cases
--    BEFORE INSERT: a case without client_id but with lead_id gets its
--                   client automatically (covers the WhatsApp flow too).
--    AFTER INSERT : the originating lead is marked converted.
-- ---------------------------------------------------------------------
create or replace function public.cases_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.client_id is null and new.lead_id is not null then
    new.client_id := public._client_from_lead(new.lead_id, coalesce(auth.uid(), new.assigned_lawyer_id));
  end if;
  if new.client_id is null then
    raise exception 'Every case needs a client: set client_id or lead_id' using errcode = '23502';
  end if;
  return new;
end;
$$;

drop trigger if exists cases_before_insert on public.cases;
create trigger cases_before_insert
before insert on public.cases
for each row execute function public.cases_before_insert();

create or replace function public.cases_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.lead_id is not null then
    update public.leads
       set status            = 'converted',
           converted_case_id = new.id,
           converted_at      = coalesce(converted_at, now()),
           "lastUpdate"      = now()
     where id = new.lead_id
       and converted_case_id is null;
  end if;
  return null;
end;
$$;

drop trigger if exists cases_after_insert on public.cases;
create trigger cases_after_insert
after insert on public.cases
for each row execute function public.cases_after_insert();


-- ---------------------------------------------------------------------
-- 5. Backfill existing data
-- ---------------------------------------------------------------------
update public.leads l
   set status            = 'converted',
       converted_case_id = c.id,
       converted_at      = coalesce(l.converted_at, c.created_at)
  from public.cases c
 where c.lead_id = l.id
   and l.converted_case_id is null;

update public.leads
   set status = 'contacted'
 where status = 'new'
   and claimed_by is not null;


-- ---------------------------------------------------------------------
-- 6. Constraints (after backfill)
-- ---------------------------------------------------------------------
alter table public.cases alter column client_id set not null;

alter table public.leads drop constraint if exists leads_status_check;
alter table public.leads add constraint leads_status_check
  check (status in ('new', 'contacted', 'converted', 'discarded'));

alter table public.leads drop constraint if exists leads_discard_reason_check;
alter table public.leads add constraint leads_discard_reason_check
  check (discard_reason is null or discard_reason in (
    'no_contesta',          -- never answered
    'precio',               -- price too high
    'contrata_otro',        -- hired another lawyer
    'solo_informacion',     -- only wanted information
    'fuera_de_ambito',      -- not a traffic matter we handle
    'fuera_de_zona',        -- outside our territory
    'sin_caso',             -- no real case (e.g. no citation, prescribed)
    'duplicado',            -- duplicate of another lead
    'spam',
    'otro'
  ));

alter table public.leads drop constraint if exists leads_status_consistency;
alter table public.leads add constraint leads_status_consistency check (
  (status <> 'converted' or converted_case_id is not null)
  and (status <> 'discarded' or discard_reason is not null)
);


-- ---------------------------------------------------------------------
-- 7. Lead auto-status: new -> contacted when someone claims it
-- ---------------------------------------------------------------------
create or replace function public.leads_before_write()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'new' and new.claimed_by is not null then
    new.status := 'contacted';
  end if;
  return new;
end;
$$;

drop trigger if exists leads_before_write on public.leads;
create trigger leads_before_write
before insert or update on public.leads
for each row execute function public.leads_before_write();


-- ---------------------------------------------------------------------
-- 8. Permission helper for lead actions
-- ---------------------------------------------------------------------
create or replace function public._can_act_on_lead(p_claimed_by uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin()
      or p_claimed_by = auth.uid()
      or (p_claimed_by is null and exists (
            select 1 from public.lawyer_members m
             where m.id = auth.uid() and m.is_active));
$$;

revoke all on function public._can_act_on_lead(uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 9. ACTION: open a case from a lead (button "Abrir caso")
--    Supersedes the version in open_case_from_lead.sql.
-- ---------------------------------------------------------------------
create or replace function public.open_case_from_lead(
  p_lead_id            uuid,
  p_assigned_lawyer_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead            public.leads%rowtype;
  v_uid             uuid := auth.uid();
  v_lawyer          uuid;
  v_phone           text;
  v_email           text;
  v_existing_client uuid;
  v_case_id         uuid;
  v_client_id       uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'Lead % not found', p_lead_id using errcode = 'P0002';
  end if;

  if v_lead.converted_case_id is not null then
    select client_id into v_client_id from public.cases where id = v_lead.converted_case_id;
    return jsonb_build_object('case_id', v_lead.converted_case_id, 'client_id', v_client_id,
                              'client_was_existing', true, 'already_converted', true);
  end if;

  if not public._can_act_on_lead(v_lead.claimed_by) then
    raise exception 'Not allowed to open a case from lead %', p_lead_id using errcode = '42501';
  end if;
  if p_assigned_lawyer_id is not null and p_assigned_lawyer_id <> v_uid and not public.is_platform_admin() then
    raise exception 'Only admins can assign the case to another lawyer' using errcode = '42501';
  end if;

  v_lawyer := coalesce(p_assigned_lawyer_id, v_lead.claimed_by, v_uid);

  if v_lead.claimed_by is null then
    update public.leads set is_taken = true, claimed_by = v_uid, claimed_at = now()
     where id = p_lead_id;
  end if;

  v_phone := public.normalize_es_phone(v_lead.phone);
  v_email := nullif(lower(btrim(v_lead.email)), '');
  select id into v_existing_client from public.clients
   where (v_phone is not null and phone = v_phone)
      or (v_phone is null and v_email is not null and lower(email) = v_email)
   limit 1;

  -- client_id is filled by the cases_before_insert trigger from lead_id;
  -- the lead is marked converted by cases_after_insert.
  insert into public.cases (
    lead_id, status, assigned_lawyer_id,
    client_name, client_phone, client_email, client_city,
    work_status, incident_type, incident_date_time, judicial_district,
    rate, has_citation, citation_date_time, jail,
    priors, priors_details, concerns, dependents, income_data,
    needs_license_for_work, calculated_price, chosen_quota,
    contact_date_time, systemin, notes
  )
  values (
    p_lead_id, 'OPEN', v_lawyer,
    v_lead.name, v_phone, v_email, v_lead.city,
    v_lead.work_status, v_lead.incident_type, v_lead.incident_date_time, v_lead.judicial_district,
    v_lead.rate, v_lead.has_citation, v_lead.citation_date_time::text, v_lead.jail,
    v_lead.priors, v_lead.priors_details, v_lead.concerns, v_lead.dependents, v_lead.income_data,
    v_lead.needs_license_for_work, v_lead.calculated_price, v_lead.chosen_quota,
    v_lead.contact_date_time, v_lead.systemin, v_lead.internal_notes
  )
  returning id, client_id into v_case_id, v_client_id;

  return jsonb_build_object('case_id', v_case_id, 'client_id', v_client_id,
                            'client_was_existing', v_existing_client is not null,
                            'already_converted', false);
end;
$$;

revoke all on function public.open_case_from_lead(uuid, uuid) from public, anon;
grant execute on function public.open_case_from_lead(uuid, uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 10. ACTION: open a new case for an existing client (no lead)
--     Allowed: admins, or active lawyers already assigned to one of
--     this client's cases. Only admins can assign to someone else.
-- ---------------------------------------------------------------------
create or replace function public.open_case_for_client(
  p_client_id          uuid,
  p_incident_type      text,
  p_incident_date_time timestamptz default null,
  p_judicial_district  text        default null,
  p_rate               text        default null,
  p_has_citation       boolean     default false,
  p_citation_date_time timestamptz default null,
  p_jail               boolean     default false,
  p_concerns           text        default null,
  p_notes              text        default null,
  p_assigned_lawyer_id uuid        default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_is_admin boolean := public.is_platform_admin();
  v_client   public.clients%rowtype;
  v_case_id  uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select * into v_client from public.clients where id = p_client_id;
  if not found then
    raise exception 'Client % not found', p_client_id using errcode = 'P0002';
  end if;

  if not (v_is_admin or (
            exists (select 1 from public.lawyer_members m where m.id = v_uid and m.is_active)
        and exists (select 1 from public.cases c
                     where c.client_id = p_client_id and c.assigned_lawyer_id = v_uid))) then
    raise exception 'Not allowed to open a case for client %', p_client_id using errcode = '42501';
  end if;

  if p_assigned_lawyer_id is not null and p_assigned_lawyer_id <> v_uid and not v_is_admin then
    raise exception 'Only admins can assign the case to another lawyer' using errcode = '42501';
  end if;

  if nullif(btrim(p_incident_type), '') is null then
    raise exception 'incident_type is required' using errcode = '23502';
  end if;

  insert into public.cases (
    client_id, lead_id, status, assigned_lawyer_id,
    client_name, client_phone, client_email, client_city,          -- deprecated, dual write
    work_status, incident_type, incident_date_time, judicial_district,
    rate, has_citation, citation_date_time, jail, concerns, notes, systemin
  )
  values (
    p_client_id, null, 'OPEN', coalesce(p_assigned_lawyer_id, v_uid),
    v_client.full_name, v_client.phone, v_client.email, v_client.city,
    v_client.work_status, p_incident_type, p_incident_date_time, p_judicial_district,
    p_rate, coalesce(p_has_citation, false), p_citation_date_time::text, coalesce(p_jail, false),
    p_concerns, p_notes, 'client_record'
  )
  returning id into v_case_id;

  return v_case_id;
end;
$$;

revoke all on function public.open_case_for_client(uuid, text, timestamptz, text, text, boolean, timestamptz, boolean, text, text, uuid) from public, anon;
grant execute on function public.open_case_for_client(uuid, text, timestamptz, text, text, boolean, timestamptz, boolean, text, text, uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 11. ACTIONS: discard a lead / reopen it
-- ---------------------------------------------------------------------
create or replace function public.discard_lead(p_lead_id uuid, p_reason text, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead public.leads%rowtype;
begin
  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'Lead % not found', p_lead_id using errcode = 'P0002';
  end if;
  if not public._can_act_on_lead(v_lead.claimed_by) then
    raise exception 'Not allowed to discard lead %', p_lead_id using errcode = '42501';
  end if;
  if v_lead.status = 'converted' then
    raise exception 'Lead % already has a case; close the case instead', p_lead_id using errcode = '22023';
  end if;

  update public.leads
     set status         = 'discarded',
         discard_reason = p_reason,          -- validated by leads_discard_reason_check
         discard_notes  = nullif(btrim(p_notes), ''),
         discarded_at   = now(),
         discarded_by   = auth.uid(),
         "lastUpdate"   = now()
   where id = p_lead_id;
end;
$$;

create or replace function public.reopen_lead(p_lead_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead public.leads%rowtype;
begin
  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'Lead % not found', p_lead_id using errcode = 'P0002';
  end if;
  if not public._can_act_on_lead(v_lead.claimed_by) then
    raise exception 'Not allowed to reopen lead %', p_lead_id using errcode = '42501';
  end if;
  if v_lead.status <> 'discarded' then
    raise exception 'Only discarded leads can be reopened' using errcode = '22023';
  end if;

  update public.leads
     set status         = case when claimed_by is not null then 'contacted' else 'new' end,
         discard_reason = null,
         discard_notes  = null,
         discarded_at   = null,
         discarded_by   = null,
         "lastUpdate"   = now()
   where id = p_lead_id;
end;
$$;

revoke all on function public.discard_lead(uuid, text, text) from public, anon;
revoke all on function public.reopen_lead(uuid)              from public, anon;
grant execute on function public.discard_lead(uuid, text, text) to authenticated;
grant execute on function public.reopen_lead(uuid)              to authenticated;


-- ---------------------------------------------------------------------
-- 12. Cases per client (for the client record page)
-- ---------------------------------------------------------------------
create or replace view public.client_case_summary
with (security_invoker = true) as
select cl.id                                        as client_id,
       count(c.id)                                  as total_cases,
       count(c.id) filter (where c.status = 'OPEN') as open_cases,
       max(c.created_at)                            as last_case_at
  from public.clients cl
  left join public.cases c on c.client_id = cl.id
 group by cl.id;


-- ---------------------------------------------------------------------
-- 13. Verify
-- ---------------------------------------------------------------------
-- select status, count(*) from public.leads group by 1;               -- expect 3 converted
-- select count(*) from public.cases where client_id is null;          -- expect 0
-- select l.id, l.status, l.converted_case_id, c.client_id
--   from public.leads l left join public.cases c on c.id = l.converted_case_id
--  where l.status = 'converted';
