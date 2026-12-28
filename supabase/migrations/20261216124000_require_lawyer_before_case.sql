-- =====================================================================
-- Autoridad Legal — No se puede crear cliente ni caso desde un lead
-- que no tenga abogado asignado (leads.claimed_by).
--   * open_case_from_lead: ya NO se auto-asigna; exige claimed_by.
--     Pueden abrir: admin o el abogado asignado al lead.
--   * cases_before_insert: cualquier INSERT de caso con lead_id
--     (incluido el flujo de WhatsApp) exige lead con abogado, y si el
--     caso no trae assigned_lawyer_id, toma el del lead.
--   * convert_lead_to_client: exige lead con abogado.
-- Error para la UI: SQLSTATE 'AL001'
--   "Asigna un abogado al lead antes de abrir el caso".
-- Idempotente. Requiere crm_lead_lifecycle.sql y lead_assignment.sql.
-- =====================================================================

-- 1. Trigger de cases: exigir lead asignado y heredar el abogado
create or replace function public.cases_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed_by uuid;
begin
  if new.lead_id is not null then
    select claimed_by into v_claimed_by from public.leads where id = new.lead_id;
    if not found then
      raise exception 'Lead % no encontrado', new.lead_id using errcode = 'P0002';
    end if;
    if v_claimed_by is null then
      raise exception 'Asigna un abogado al lead antes de abrir el caso' using errcode = 'AL001';
    end if;
    new.assigned_lawyer_id := coalesce(new.assigned_lawyer_id, v_claimed_by);

    if new.client_id is null then
      new.client_id := public._client_from_lead(new.lead_id, coalesce(auth.uid(), new.assigned_lawyer_id));
    end if;
  end if;

  if new.client_id is null then
    raise exception 'Every case needs a client: set client_id or lead_id' using errcode = '23502';
  end if;
  return new;
end;
$$;

-- 2. convert_lead_to_client: exige abogado asignado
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
    raise exception 'Lead % no encontrado', p_lead_id using errcode = 'P0002';
  end if;
  if v_claimed_by is null then
    raise exception 'Asigna un abogado al lead antes de crear el cliente' using errcode = 'AL001';
  end if;
  if not (public.is_platform_admin() or v_claimed_by = auth.uid()) then
    raise exception 'No tienes permiso sobre este lead' using errcode = '42501';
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

-- 3. open_case_from_lead: sin auto-asignación
create or replace function public.open_case_from_lead(
  p_lead_id            uuid,
  p_assigned_lawyer_id uuid default null     -- solo admin: abrir el caso para otro abogado
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead            public.leads%rowtype;
  v_uid             uuid := auth.uid();
  v_admin           boolean := public.is_platform_admin();
  v_lawyer          uuid;
  v_phone           text;
  v_email           text;
  v_existing_client uuid;
  v_case_id         uuid;
  v_client_id       uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'Lead % no encontrado', p_lead_id using errcode = 'P0002';
  end if;

  -- Idempotente: ya convertido -> devolver lo que existe
  if v_lead.converted_case_id is not null then
    select client_id into v_client_id from public.cases where id = v_lead.converted_case_id;
    return jsonb_build_object('case_id', v_lead.converted_case_id, 'client_id', v_client_id,
                              'client_was_existing', true, 'already_converted', true);
  end if;

  if v_lead.status = 'discarded' then
    raise exception 'El lead está descartado; reábrelo primero' using errcode = '22023';
  end if;

  -- NUEVO: obligatorio tener abogado asignado
  if v_lead.claimed_by is null then
    raise exception 'Asigna un abogado al lead antes de abrir el caso' using errcode = 'AL001';
  end if;

  -- Solo admin o el abogado asignado al lead
  if not (v_admin or v_lead.claimed_by = v_uid) then
    raise exception 'Solo el abogado asignado o un admin pueden abrir este caso' using errcode = '42501';
  end if;
  if p_assigned_lawyer_id is not null and p_assigned_lawyer_id <> v_lead.claimed_by and not v_admin then
    raise exception 'Solo un admin puede abrir el caso para otro abogado' using errcode = '42501';
  end if;
  if p_assigned_lawyer_id is not null
     and not exists (select 1 from public.lawyer_members m where m.id = p_assigned_lawyer_id and m.is_active) then
    raise exception 'El abogado no existe o no está activo' using errcode = 'P0002';
  end if;

  v_lawyer := coalesce(p_assigned_lawyer_id, v_lead.claimed_by);

  v_phone := public.normalize_es_phone(v_lead.phone);
  v_email := nullif(lower(btrim(v_lead.email)), '');
  select id into v_existing_client from public.clients
   where (v_phone is not null and phone = v_phone)
      or (v_phone is null and v_email is not null and lower(email) = v_email)
   limit 1;

  -- client_id lo rellena cases_before_insert; el lead pasa a converted en cases_after_insert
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

revoke all on function public.open_case_from_lead(uuid, uuid)    from public, anon;
revoke all on function public.convert_lead_to_client(uuid, uuid) from public, anon;
grant execute on function public.open_case_from_lead(uuid, uuid)    to authenticated;
grant execute on function public.convert_lead_to_client(uuid, uuid) to authenticated;
