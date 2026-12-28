'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
    editLeadSchema,
    manualLeadSchema,
    type EditLeadInput,
    type ManualLeadInput,
} from '@/lib/leads/manual-lead-schema';
import { normalizePhoneToE164 } from '@/lib/leads/phone';
import { madridDateTimeLocalToUtcIso } from '@/lib/leads/madrid-datetime';

export interface DuplicateLeadMatch {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    systemin: string | null;
    created_at: string;
}

export interface CreateManualLeadResult {
    success: boolean;
    leadId?: string;
    error?: string;
    fieldErrors?: Record<string, string[]>;
}

async function requireAdminSession() {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return { error: 'No autorizado. Inicia sesión como administrador.', supabase: null, user: null };
    }

    const { data: admin, error: adminError } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

    if (adminError || !admin || (admin.role !== 'ADMIN' && admin.role !== 'SUPERADMIN')) {
        return { error: 'Acceso denegado. Solo los administradores pueden crear leads manuales.', supabase: null, user: null };
    }

    return { error: null, supabase, user };
}

export async function checkDuplicateLead(params: {
    phone?: string | null;
    email?: string | null;
    excludeId?: string | null;
}): Promise<{ matches: DuplicateLeadMatch[]; error?: string }> {
    const auth = await requireAdminSession();
    if (auth.error || !auth.supabase) {
        return { matches: [], error: auth.error || 'No autorizado.' };
    }

    const normalizedPhone = normalizePhoneToE164(params.phone);
    const normalizedEmail = params.email?.trim().toLowerCase() || null;

    if (!normalizedPhone && !normalizedEmail) {
        return { matches: [] };
    }

    const filters: string[] = [];
    if (normalizedPhone) {
        filters.push(`phone.eq.${normalizedPhone}`);
    }
    if (normalizedEmail) {
        filters.push(`email.ilike.${normalizedEmail}`);
    }

    let query = auth.supabase
        .from('leads')
        .select('id, name, phone, email, systemin, created_at')
        .or(filters.join(','))
        .order('created_at', { ascending: false })
        .limit(5);

    if (params.excludeId) {
        query = query.neq('id', params.excludeId);
    }

    const { data, error } = await query;

    if (error) {
        console.error('[MANUAL_LEAD] Error checking duplicates:', error);
        return { matches: [] };
    }

    return { matches: (data || []) as DuplicateLeadMatch[] };
}

export async function createManualLead(input: ManualLeadInput): Promise<CreateManualLeadResult> {
    const auth = await requireAdminSession();
    if (auth.error || !auth.supabase || !auth.user) {
        return {
            success: false,
            error: auth.error || 'No autorizado.',
        };
    }

    const validation = manualLeadSchema.safeParse(input);
    if (!validation.success) {
        return {
            success: false,
            error: 'Revisa los campos marcados antes de guardar.',
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    const parsed = validation.data;
    const normalizedPhone = normalizePhoneToE164(parsed.phone);
    const nowIso = new Date().toISOString();

    const insertPayload: Record<string, unknown> = {
        name: parsed.name,
        phone: normalizedPhone,
        email: parsed.email,
        systemin: parsed.systemin,
        city: parsed.city,
        incident_type: parsed.incident_type,
        incident_date_time: madridDateTimeLocalToUtcIso(parsed.incident_date_time),
        judicial_district: parsed.judicial_district,
        rate: parsed.rate,
        has_citation: parsed.has_citation,
        citation_date_time: parsed.has_citation
            ? madridDateTimeLocalToUtcIso(parsed.citation_date_time)
            : null,
        jail: parsed.jail,
        priors: parsed.priors,
        priors_details: parsed.priors ? parsed.priors_details : null,
        work_status: parsed.work_status,
        needs_license_for_work: parsed.needs_license_for_work,
        dependents: parsed.dependents,
        income_data: parsed.income_data,
        concerns: parsed.concerns,
        internal_notes: parsed.internal_notes,
        contact_date_time: madridDateTimeLocalToUtcIso(parsed.contact_date_time),
        calculated_price: parsed.calculated_price,
        price_estimate_add: parsed.price_estimate_add,
        price_estimate_remove: parsed.price_estimate_remove,
        is_taken: parsed.assign_to_me,
        claimed_by: parsed.assign_to_me ? auth.user.id : null,
        claimed_at: parsed.assign_to_me ? nowIso : null,
        created_by: auth.user.id,
        alerted_at: nowIso,
        lastUpdate: nowIso,
    };

    const { data: inserted, error: insertError } = await auth.supabase
        .from('leads')
        .insert(insertPayload)
        .select('id')
        .single();

    if (insertError) {
        console.error('[MANUAL_LEAD] Error inserting manual lead:', insertError);
        const detail = insertError.code
            ? `${insertError.message} (${insertError.code})`
            : insertError.message;
        return {
            success: false,
            error: `No se pudo guardar el lead en la base de datos: ${detail}`,
        };
    }

    revalidatePath('/admin/leads');
    revalidatePath('/admin/dashboard');
    revalidatePath('/lawyer/dashboard');

    return {
        success: true,
        leadId: inserted.id,
    };
}

export async function updateLead(
    leadId: string,
    input: EditLeadInput
): Promise<CreateManualLeadResult> {
    const auth = await requireAdminSession();
    if (auth.error || !auth.supabase || !auth.user) {
        return {
            success: false,
            error: auth.error || 'No autorizado.',
        };
    }

    if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) {
        return {
            success: false,
            error: 'ID de lead no válido.',
        };
    }

    const validation = editLeadSchema.safeParse(input);
    if (!validation.success) {
        return {
            success: false,
            error: 'Revisa los campos marcados antes de guardar.',
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    const { data: existing, error: fetchError } = await auth.supabase
        .from('leads')
        .select('id, systemin, calculated_price')
        .eq('id', leadId)
        .single();

    if (fetchError || !existing) {
        return {
            success: false,
            error: 'No se encontró el lead especificado.',
        };
    }

    const parsed = validation.data;
    const normalizedPhone = normalizePhoneToE164(parsed.phone);
    const nowIso = new Date().toISOString();

    const updatePayload: Record<string, unknown> = {
        name: parsed.name,
        phone: normalizedPhone,
        email: parsed.email,
        // Preserve 'whatsapp' channel for automated leads; allow updating manual channels
        systemin: existing.systemin === 'whatsapp' ? 'whatsapp' : parsed.systemin,
        city: parsed.city,
        incident_type: parsed.incident_type,
        incident_date_time: madridDateTimeLocalToUtcIso(parsed.incident_date_time),
        judicial_district: parsed.judicial_district,
        rate: parsed.rate,
        has_citation: parsed.has_citation,
        citation_date_time: parsed.has_citation
            ? madridDateTimeLocalToUtcIso(parsed.citation_date_time)
            : null,
        jail: parsed.jail,
        priors: parsed.priors,
        priors_details: parsed.priors ? parsed.priors_details : null,
        work_status: parsed.work_status,
        needs_license_for_work: parsed.needs_license_for_work,
        dependents: parsed.dependents,
        income_data: parsed.income_data,
        concerns: parsed.concerns,
        internal_notes: parsed.internal_notes,
        contact_date_time: madridDateTimeLocalToUtcIso(parsed.contact_date_time),
        // Preserve WhatsApp triage calculated_price without overwriting it from manual edits
        calculated_price: existing.calculated_price,
        price_estimate_add: parsed.price_estimate_add,
        price_estimate_remove: parsed.price_estimate_remove,
        lastUpdate: nowIso,
    };

    const { error: updateError } = await auth.supabase
        .from('leads')
        .update(updatePayload)
        .eq('id', leadId);

    if (updateError) {
        console.error('[MANUAL_LEAD] Error updating lead:', updateError);
        const detail = updateError.code
            ? `${updateError.message} (${updateError.code})`
            : updateError.message;
        return {
            success: false,
            error: `No se pudo actualizar el lead en la base de datos: ${detail}`,
        };
    }

    revalidatePath('/admin/leads');
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath('/admin/dashboard');
    revalidatePath('/lawyer/dashboard');

    return {
        success: true,
        leadId,
    };
}
