-- MIGRATION: 20261214_manual_leads.sql
-- OBJECTIVE: Support manual lead creation from /admin/leads/new without weakening existing RLS policies

alter table public.leads
  add column if not exists created_by uuid references auth.users(id),
  add column if not exists internal_notes text;

comment on column public.leads.created_by is 'Admin/lawyer who created the lead manually. NULL for automated channels (WhatsApp).';
comment on column public.leads.internal_notes is 'Internal notes from the person who took the call. Never shown to the client.';

-- Allow channel values beyond whatsapp (no enum, but constrain to known values)
alter table public.leads drop constraint if exists leads_systemin_check;
alter table public.leads add constraint leads_systemin_check
  check (systemin is null or systemin in ('whatsapp','phone','email','web','referral','walk_in','other'));

create index if not exists leads_phone_idx on public.leads (phone);

-- Explicit RLS policies so admins (public.users with ADMIN or SUPERADMIN) can INSERT and SELECT leads
-- Existing policies (e.g. anonymous inserts for web forms / authenticated reads) remain untouched.
drop policy if exists "Admins can insert leads" on public.leads;
create policy "Admins can insert leads" on public.leads
  for insert
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role in ('ADMIN', 'SUPERADMIN')
    )
  );

drop policy if exists "Admins can select leads" on public.leads;
create policy "Admins can select leads" on public.leads
  for select
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role in ('ADMIN', 'SUPERADMIN')
    )
  );

drop policy if exists "Admins can update leads" on public.leads;
create policy "Admins can update leads" on public.leads
  for update
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role in ('ADMIN', 'SUPERADMIN')
    )
  )
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role in ('ADMIN', 'SUPERADMIN')
    )
  );
