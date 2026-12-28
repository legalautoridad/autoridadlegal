import type { McpServer } from 'npm:@modelcontextprotocol/server@2.0.0'
import { z } from 'npm:zod@4.6.2'
import type { ToolContext } from './types.ts'

const LEAD_STATUS = ['new', 'contacted', 'converted', 'discarded'] as const
const CASE_STATUS = ['PENDING', 'OPEN', 'IN_PROGRESS', 'CLOSED', 'CANCELLED'] as const
const ACTIVE_CASE_STATUS = ['PENDING', 'OPEN', 'IN_PROGRESS'] as const
const CHANNELS = ['whatsapp', 'phone', 'email', 'web', 'referral', 'walk_in', 'other'] as const
const INCIDENT_TYPES = [
  'alcoholemia', 'drogas', 'velocidad', 'sin-carnet', 'profesionales', 'multa_puntos',
] as const
const OUTCOMES = [
  'absolucion', 'archivo', 'conformidad', 'condena_reducida', 'condena',
  'multa_anulada', 'multa_reducida', 'multa_confirmada', 'otro',
] as const
const CANCEL_REASONS = [
  'cliente_desiste', 'impago', 'ilocalizable', 'otro_abogado',
  'conflicto_interes', 'duplicado', 'error', 'otro',
] as const

const LIMIT = 25
const LEAD_COLS =
  'id,status,name,phone,email,city,systemin,incident_type,incident_date_time,judicial_district,has_citation,citation_date_time,claimed_by,converted_case_id,created_at,concerns'
const CASE_COLS =
  'id,status,client_name,client_phone,incident_type,incident_date_time,judicial_district,has_citation,citation_date_time,lawyer_name,close_outcome,cancel_reason,created_at'

class UserError extends Error {}

const ERRORS: Record<string, string> = {
  '42501': 'No tienes permiso para esta acción',
  P0002: 'No encontrado',
  '23502': 'Faltan datos obligatorios',
  '23505': 'Ya existe un registro con esos datos',
  '23514': 'Datos no válidos',
  '22023': 'Acción no válida en el estado actual',
  AL001: 'Asigna un abogado al lead antes de abrir el caso',
}

const ok = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data) }],
})

function fail(error: unknown) {
  let message = 'Error interno. La acción no se ha confirmado.'
  if (error instanceof UserError) {
    message = error.message
  } else {
    const code = (error as { code?: string } | null)?.code ?? 'unknown'
    if (ERRORS[code]) message = ERRORS[code]
    // Only the code: messages can contain personal data.
    console.error('crm tool error', code)
  }
  return { content: [{ type: 'text' as const, text: message }], isError: true }
}

const uuid = z.uuid()
const isoDate = z.iso
  .datetime({ offset: true })
  .describe('ISO 8601 with offset, Europe/Madrid, e.g. 2026-12-27T23:30:00+01:00')
const lawyerFilter = z.string().trim().min(1).describe('Lawyer name, or "me"')

// Characters with a meaning in PostgREST filters become spaces. "_" stays: it also matches itself.
const cleanText = (text: string) => text.replace(/[,()"'\\%*:]/g, ' ').replace(/\s+/g, ' ').trim()
const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`)

export function registerCrmTools(server: McpServer, { supabase, jwtClaims }: ToolContext) {
  const userId = String(jwtClaims?.sub ?? '')

  // RLS lets any logged-in user read leads, so every tool checks the role first.
  async function requireStaff() {
    if (!userId) throw new UserError('No autenticado')
    const [admin, lawyer] = await Promise.all([
      supabase.rpc('is_platform_admin'),
      supabase.from('lawyer_members').select('id').eq('id', userId).eq('is_active', true).maybeSingle(),
    ])
    if (admin.error) throw admin.error
    if (lawyer.error) throw lawyer.error
    if (admin.data !== true && !lawyer.data) throw new UserError('No tienes acceso al CRM')
  }

  async function activeLawyers(): Promise<{ id: string; full_name: string }[]> {
    const { data, error } = await supabase
      .from('lawyer_members').select('id,full_name').eq('is_active', true)
    if (error) throw error
    return data ?? []
  }

  async function resolveLawyer(value: string): Promise<string> {
    const lawyers = await activeLawyers()
    if (value.toLowerCase() === 'me') {
      if (!lawyers.some((l) => l.id === userId)) {
        throw new UserError('Tu usuario no figura como abogado activo; indica el nombre del abogado')
      }
      return userId
    }
    const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const matches = lawyers.filter((l) => norm(l.full_name ?? '').includes(norm(value)))
    if (matches.length === 1) return matches[0].id
    const names = (matches.length ? matches : lawyers).map((l) => l.full_name).join(', ')
    throw new UserError(
      matches.length ? `Hay varios abogados que coinciden: ${names}` : `Abogado no encontrado. Activos: ${names}`,
    )
  }

  // admin_case_list has no concerns column, so it is read from cases (same RLS).
  async function withConcerns<T extends { id: string }>(rows: T[]) {
    if (!rows.length) return []
    const { data, error } = await supabase.from('cases').select('id,concerns').in('id', rows.map((r) => r.id))
    if (error) throw error
    const concerns = new Map((data ?? []).map((c) => [c.id, c.concerns]))
    return rows.map((r) => ({ ...r, concerns: concerns.get(r.id) ?? null }))
  }

  async function readCase(id: string) {
    const { data, error } = await supabase.from('admin_case_list').select(CASE_COLS).eq('id', id).maybeSingle()
    if (error) throw error
    return data ? (await withConcerns([data]))[0] : null
  }

  // Runs a case RPC and returns the case as stored afterwards.
  async function caseAction(fn: string, args: Record<string, unknown>) {
    const { error } = await supabase.rpc(fn, args)
    if (error) throw error
    return { done: true, case: await readCase(String(args.p_case_id)) }
  }

  // Wraps a handler with the role check and the error format.
  const run = <A>(handler: (args: A) => Promise<unknown>) => async (args: A) => {
    try {
      await requireStaff()
      return ok(await handler(args))
    } catch (error) {
      return fail(error)
    }
  }

  const read = { readOnlyHint: true, openWorldHint: false }
  const write = { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  const final = { readOnlyHint: false, destructiveHint: true, openWorldHint: false }

  server.registerTool('search_leads', {
    description:
      'List or find leads. Without text or status, returns active leads (new, contacted). With text, searches every status.',
    inputSchema: z.object({
      text: z.string().trim().min(2).optional().describe('Name, phone, email or city'),
      status: z.array(z.enum(LEAD_STATUS)).min(1).optional(),
      unassigned: z.boolean().optional().describe('Only leads without a lawyer'),
      mine: z.boolean().optional().describe('Only leads assigned to the current user'),
      lawyer: lawyerFilter.optional(),
    }),
    annotations: read,
  }, run(async (a) => {
    if ([a.unassigned, a.mine, a.lawyer].filter(Boolean).length > 1) {
      throw new UserError('Usa solo uno de estos filtros: unassigned, mine o lawyer')
    }
    let q = supabase.from('leads').select(LEAD_COLS, { count: 'exact' })
    if (a.status) q = q.in('status', a.status)
    else if (!a.text) q = q.in('status', ['new', 'contacted'])
    if (a.unassigned) q = q.is('claimed_by', null)
    if (a.mine) q = q.eq('claimed_by', userId)
    if (a.lawyer) q = q.eq('claimed_by', await resolveLawyer(a.lawyer))
    if (a.text) {
      const t = cleanText(a.text)
      if (t.length < 2) throw new UserError('El texto de búsqueda es demasiado corto')
      const digits = a.text.replace(/\D/g, '')
      const isPhone = digits.length >= 6 && /^[\d\s+().-]+$/.test(a.text)
      q = isPhone
        ? q.ilike('phone', `%${digits.slice(-9)}%`)
        : q.or(['name', 'email', 'city'].map((c) => `${c}.ilike."%${t}%"`).join(','))
    }
    const { data, count, error } = await q.order('created_at', { ascending: false }).limit(LIMIT)
    if (error) throw error
    const names = new Map((await activeLawyers()).map((l) => [l.id, l.full_name]))
    const leads = (data ?? []).map(({ claimed_by, ...lead }) => ({
      ...lead,
      lawyer: claimed_by ? names.get(claimed_by) ?? 'Abogado no activo' : null,
    }))
    return { total: count, shown: leads.length, leads }
  }))

  server.registerTool('create_lead', {
    description:
      'Create a lead after the user confirms the summary. If the phone or email already exists, nothing is created and the matches are returned; retry with allow_duplicate only if the user explicitly asks.',
    inputSchema: z.object({
      name: z.string().trim().min(2),
      phone: z.string().trim().min(6).optional(),
      email: z.email().optional(),
      channel: z.enum(CHANNELS),
      incident_type: z.enum(INCIDENT_TYPES).optional(),
      judicial_district: z.string().trim().optional().describe('Partido judicial, e.g. Granollers'),
      incident_date_time: isoDate.optional(),
      has_citation: z.boolean().optional(),
      citation_date_time: isoDate.optional(),
      rate: z.string().trim().optional().describe('Alcohol rate or speed, as stated'),
      jail: z.boolean().optional().describe('The person was detained'),
      priors: z.boolean().optional(),
      concerns: z.string().trim().max(4000).optional().describe('The problem as the person explains it'),
      notes: z.string().trim().max(4000).optional().describe('Internal team notes'),
      allow_duplicate: z.boolean().optional(),
    }),
    annotations: write,
  }, run(async (a) => {
    if (!a.phone && !a.email) throw new UserError('Hace falta un teléfono o un email')
    let phone: string | null = null
    if (a.phone) {
      const { data, error } = await supabase.rpc('normalize_es_phone', { p: a.phone })
      if (error) throw error
      phone = data
      if (!phone || !/^\+\d{8,15}$/.test(phone)) throw new UserError('El teléfono no es válido')
    }
    const email = a.email?.toLowerCase() ?? null

    if (!a.allow_duplicate) {
      const found = new Map<string, unknown>()
      const checks = []
      const base = () => supabase.from('leads').select('id,name,phone,email,status,created_at').limit(5)
      if (phone) checks.push(base().ilike('phone', `%${phone.replace('+34', '').replace('+', '')}%`))
      if (email) checks.push(base().ilike('email', escapeLike(email)))
      for (const { data, error } of await Promise.all(checks)) {
        if (error) throw error
        for (const lead of data ?? []) found.set(lead.id, lead)
      }
      if (found.size) return { created: false, reason: 'duplicate', matches: [...found.values()] }
    }

    const { data, error } = await supabase.from('leads').insert({
      name: a.name,
      phone,
      email,
      systemin: a.channel,
      incident_type: a.incident_type ?? null,
      judicial_district: a.judicial_district || null,
      incident_date_time: a.incident_date_time ?? null,
      has_citation: a.has_citation ?? Boolean(a.citation_date_time),
      citation_date_time: a.citation_date_time ?? null,
      rate: a.rate || null,
      jail: a.jail ?? false,
      priors: a.priors ?? false,
      concerns: a.concerns || null,
      internal_notes: a.notes || null,
      created_by: userId,
    }).select(LEAD_COLS).single()
    if (error) throw error
    return { created: true, lead: data }
  }))

  server.registerTool('assign_lead', {
    description: 'Assign, reassign or release a lead after the user confirms. Does not open a case.',
    inputSchema: z.object({
      lead_id: uuid,
      lawyer: z.string().trim().min(1).describe('Lawyer name, "me", or "none" to release the lead'),
    }),
    annotations: write,
  }, run(async (a) => {
    const lawyerId = a.lawyer.toLowerCase() === 'none' ? null : await resolveLawyer(a.lawyer)
    const { data, error } = await supabase.rpc('assign_lead', { p_lead_id: a.lead_id, p_lawyer_id: lawyerId })
    if (error) throw error
    return data
  }))

  server.registerTool('open_case', {
    description:
      'Turn a lead into a client and a case after the user confirms. The lead must have a lawyer. Reuses an existing client.',
    inputSchema: z.object({ lead_id: uuid }),
    annotations: write,
  }, run(async (a) => {
    const { data, error } = await supabase.rpc('open_case_from_lead', { p_lead_id: a.lead_id })
    if (error) throw error
    return { ...data, case: await readCase(data.case_id) }
  }))

  server.registerTool('search_cases', {
    description:
      'List or find cases. Without text or status, returns active cases (PENDING, OPEN, IN_PROGRESS). With text, searches every status.',
    inputSchema: z.object({
      text: z.string().trim().min(2).optional().describe('Client name, phone, email, NIF or district'),
      status: z.array(z.enum(CASE_STATUS)).min(1).optional(),
      mine: z.boolean().optional().describe('Only cases assigned to the current user'),
      lawyer: lawyerFilter.optional(),
    }),
    annotations: read,
  }, run(async (a) => {
    if (a.mine && a.lawyer) throw new UserError('Usa solo uno de estos filtros: mine o lawyer')
    let q = supabase.from('admin_case_list').select(CASE_COLS, { count: 'exact' })
    if (a.status) q = q.in('status', a.status)
    else if (!a.text) q = q.in('status', [...ACTIVE_CASE_STATUS])
    if (a.mine) q = q.eq('assigned_lawyer_id', userId)
    if (a.lawyer) q = q.eq('assigned_lawyer_id', await resolveLawyer(a.lawyer))
    if (a.text) {
      const digits = a.text.replace(/\D/g, '')
      const isPhone = digits.length >= 6 && /^[\d\s+().-]+$/.test(a.text)
      const t = isPhone ? digits.slice(-9) : a.text.toLowerCase()
      q = q.ilike('search_text', `%${escapeLike(t)}%`)
    }
    const { data, count, error } = await q.order('created_at', { ascending: false }).limit(LIMIT)
    if (error) throw error
    return { total: count, shown: data?.length ?? 0, cases: await withConcerns(data ?? []) }
  }))

  server.registerTool('set_case_status', {
    description: 'Move an active case between PENDING, OPEN and IN_PROGRESS after the user confirms.',
    inputSchema: z.object({
      case_id: uuid,
      status: z.enum(ACTIVE_CASE_STATUS),
      note: z.string().trim().max(2000).optional(),
    }),
    annotations: write,
  }, run((a) =>
    caseAction('set_case_status', { p_case_id: a.case_id, p_status: a.status, p_note: a.note ?? null })))

  server.registerTool('close_case', {
    description: 'Close a case with the outcome chosen by the user, after they confirm. Only an admin can reopen it.',
    inputSchema: z.object({
      case_id: uuid,
      outcome: z.enum(OUTCOMES),
      notes: z.string().trim().max(4000).optional(),
    }),
    annotations: final,
  }, run((a) =>
    caseAction('close_case', { p_case_id: a.case_id, p_outcome: a.outcome, p_notes: a.notes ?? null })))

  server.registerTool('cancel_case', {
    description: 'Cancel a case with the reason chosen by the user, after they confirm. Only an admin can reopen it.',
    inputSchema: z.object({
      case_id: uuid,
      reason: z.enum(CANCEL_REASONS),
      notes: z.string().trim().max(4000).optional(),
    }),
    annotations: final,
  }, run((a) =>
    caseAction('cancel_case', { p_case_id: a.case_id, p_reason: a.reason, p_notes: a.notes ?? null })))
}
