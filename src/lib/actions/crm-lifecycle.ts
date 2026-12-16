'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { madridDateTimeLocalToUtcIso } from '@/lib/leads/madrid-datetime';
import {
    discardLeadSchema,
    openCaseForClientSchema,
    type DiscardLeadInput,
    type OpenCaseForClientInput,
} from '@/lib/leads/new-case-schema';
import { mapPostgresError } from '@/lib/leads/pg-errors';
import type { OpenCaseFromLeadResult } from '@/types/database.types';

export interface CrmActor {
    userId: string;
    isAdmin: boolean;
    isActiveLawyer: boolean;
}

export async function getCrmActor(): Promise<CrmActor | null> {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return null;
    }

    const [{ data: adminRow }, { data: lawyerRow }] = await Promise.all([
        supabase.from('users').select('role').eq('id', user.id).maybeSingle(),
        supabase.from('lawyer_members').select('is_active').eq('id', user.id).maybeSingle(),
    ]);

    const isAdmin = adminRow?.role === 'ADMIN' || adminRow?.role === 'SUPERADMIN';
    const isActiveLawyer = Boolean(lawyerRow?.is_active);

    if (!isAdmin && !isActiveLawyer) {
        return null;
    }

    return {
        userId: user.id,
        isAdmin,
        isActiveLawyer,
    };
}

export async function openCaseFromLeadAction(
    leadId: string,
    assignedLawyerId?: string | null
): Promise<{
    success: boolean;
    data?: OpenCaseFromLeadResult;
    error?: string;
    errorCode?: string;
}> {
    const actor = await getCrmActor();
    if (!actor) {
        return { success: false, error: 'No tienes permiso', errorCode: '42501' };
    }

    if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) {
        return { success: false, error: 'No encontrado', errorCode: 'P0002' };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('open_case_from_lead', {
        p_lead_id: leadId,
        p_assigned_lawyer_id: assignedLawyerId?.trim() || null,
    });

    if (error) {
        console.error('[CRM] open_case_from_lead error:', error);
        return {
            success: false,
            error: mapPostgresError(error),
            errorCode: error.code ? String(error.code) : undefined,
        };
    }

    const result = data as OpenCaseFromLeadResult;

    revalidatePath('/admin/leads');
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath('/admin/clients');
    if (result?.client_id) {
        revalidatePath(`/admin/clients/${result.client_id}`);
    }
    if (result?.case_id) {
        revalidatePath(`/admin/cases/${result.case_id}`);
    }
    revalidatePath('/lawyer/dashboard');

    return { success: true, data: result };
}

export async function discardLeadAction(
    input: DiscardLeadInput
): Promise<{ success: boolean; error?: string }> {
    const actor = await getCrmActor();
    if (!actor) {
        return { success: false, error: 'No tienes permiso' };
    }

    const parsed = discardLeadSchema.safeParse(input);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message || 'Faltan datos obligatorios';
        return { success: false, error: firstIssue };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('discard_lead', {
        p_lead_id: parsed.data.lead_id,
        p_reason: parsed.data.reason,
        p_notes: parsed.data.notes,
    });

    if (error) {
        console.error('[CRM] discard_lead error:', error);
        return { success: false, error: mapPostgresError(error) };
    }

    revalidatePath('/admin/leads');
    revalidatePath(`/admin/leads/${parsed.data.lead_id}`);
    revalidatePath('/lawyer/dashboard');

    return { success: true };
}

export async function reopenLeadAction(
    leadId: string
): Promise<{ success: boolean; error?: string }> {
    const actor = await getCrmActor();
    if (!actor) {
        return { success: false, error: 'No tienes permiso' };
    }

    if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) {
        return { success: false, error: 'No encontrado' };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('reopen_lead', {
        p_lead_id: leadId,
    });

    if (error) {
        console.error('[CRM] reopen_lead error:', error);
        return { success: false, error: mapPostgresError(error) };
    }

    revalidatePath('/admin/leads');
    revalidatePath(`/admin/leads/${leadId}`);
    revalidatePath('/lawyer/dashboard');

    return { success: true };
}

export async function openCaseForClientAction(
    input: OpenCaseForClientInput
): Promise<{
    success: boolean;
    caseId?: string;
    error?: string;
    fieldErrors?: Record<string, string[]>;
}> {
    const actor = await getCrmActor();
    if (!actor) {
        return { success: false, error: 'No tienes permiso' };
    }

    const validation = openCaseForClientSchema.safeParse(input);
    if (!validation.success) {
        return {
            success: false,
            error: 'Faltan datos obligatorios',
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    const parsed = validation.data;
    const supabase = await createClient();

    const { data: caseId, error } = await supabase.rpc('open_case_for_client', {
        p_client_id: parsed.client_id,
        p_incident_type: parsed.incident_type,
        p_incident_date_time: madridDateTimeLocalToUtcIso(parsed.incident_date_time),
        p_judicial_district: parsed.judicial_district,
        p_rate: parsed.rate,
        p_has_citation: parsed.has_citation,
        p_citation_date_time: parsed.has_citation
            ? madridDateTimeLocalToUtcIso(parsed.citation_date_time)
            : null,
        p_jail: parsed.jail,
        p_concerns: parsed.concerns,
        p_notes: parsed.notes,
        p_assigned_lawyer_id: actor.isAdmin ? parsed.assigned_lawyer_id : null,
    });

    if (error) {
        console.error('[CRM] open_case_for_client error:', error);
        return { success: false, error: mapPostgresError(error) };
    }

    const createdCaseId = String(caseId);
    revalidatePath('/admin/clients');
    revalidatePath(`/admin/clients/${parsed.client_id}`);
    revalidatePath(`/admin/cases/${createdCaseId}`);
    revalidatePath('/lawyer/dashboard');

    return { success: true, caseId: createdCaseId };
}
