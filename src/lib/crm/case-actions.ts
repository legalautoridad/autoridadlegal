'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import { madridDateTimeLocalToUtcIso } from '@/lib/leads/madrid-datetime';
import { mapCasePostgresError } from '@/lib/crm/case-constants';
import {
    assignCaseSchema,
    cancelCaseSchema,
    closeCaseSchema,
    reopenCaseSchema,
    setCaseStatusSchema,
    updateCaseSchema,
    type AssignCaseInput,
    type CancelCaseInput,
    type CloseCaseInput,
    type ReopenCaseInput,
    type SetCaseStatusInput,
    type UpdateCaseInput,
} from '@/lib/crm/case-schemas';

export type CaseActionResult<T = { caseId: string }> =
    | { ok: true; data: T }
    | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

function revalidateCaseRoutes(caseId: string, clientId?: string | null) {
    revalidatePath('/admin/cases');
    revalidatePath(`/admin/cases/${caseId}`);
    revalidatePath('/admin/clients');
    if (clientId) {
        revalidatePath(`/admin/clients/${clientId}`);
    }
    revalidatePath('/lawyer/dashboard');
}

export async function setCaseStatus(
    input: SetCaseStatusInput
): Promise<CaseActionResult> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = setCaseStatusSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('set_case_status', {
        p_case_id: parsed.data.caseId,
        p_status: parsed.data.status,
        p_note: parsed.data.note,
    });

    if (error) {
        console.error('[CRM] set_case_status error:', error);
        return { ok: false, error: mapCasePostgresError(error) };
    }

    revalidateCaseRoutes(parsed.data.caseId);
    return { ok: true, data: { caseId: parsed.data.caseId } };
}

export async function closeCase(
    input: CloseCaseInput
): Promise<CaseActionResult> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = closeCaseSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Faltan datos obligatorios',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('close_case', {
        p_case_id: parsed.data.caseId,
        p_outcome: parsed.data.outcome,
        p_notes: parsed.data.notes,
    });

    if (error) {
        console.error('[CRM] close_case error:', error);
        return { ok: false, error: mapCasePostgresError(error) };
    }

    revalidateCaseRoutes(parsed.data.caseId);
    return { ok: true, data: { caseId: parsed.data.caseId } };
}

export async function cancelCase(
    input: CancelCaseInput
): Promise<CaseActionResult> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = cancelCaseSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Faltan datos obligatorios',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('cancel_case', {
        p_case_id: parsed.data.caseId,
        p_reason: parsed.data.reason,
        p_notes: parsed.data.notes,
    });

    if (error) {
        console.error('[CRM] cancel_case error:', error);
        return { ok: false, error: mapCasePostgresError(error) };
    }

    revalidateCaseRoutes(parsed.data.caseId);
    return { ok: true, data: { caseId: parsed.data.caseId } };
}

export async function reopenCase(
    input: ReopenCaseInput
): Promise<CaseActionResult> {
    const actor = await getCrmActor();
    if (!actor || !actor.isAdmin) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = reopenCaseSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('reopen_case', {
        p_case_id: parsed.data.caseId,
        p_note: parsed.data.note,
    });

    if (error) {
        console.error('[CRM] reopen_case error:', error);
        return { ok: false, error: mapCasePostgresError(error) };
    }

    revalidateCaseRoutes(parsed.data.caseId);
    return { ok: true, data: { caseId: parsed.data.caseId } };
}

export async function assignCase(
    input: AssignCaseInput
): Promise<CaseActionResult> {
    const actor = await getCrmActor();
    if (!actor || !actor.isAdmin) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = assignCaseSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const supabase = await createClient();
    const { error } = await supabase.rpc('assign_case', {
        p_case_id: parsed.data.caseId,
        p_lawyer_id: parsed.data.lawyerId,
        p_note: parsed.data.note,
    });

    if (error) {
        console.error('[CRM] assign_case error:', error);
        return { ok: false, error: mapCasePostgresError(error) };
    }

    revalidateCaseRoutes(parsed.data.caseId);
    return { ok: true, data: { caseId: parsed.data.caseId } };
}

export async function updateCase(
    caseId: string,
    fields: UpdateCaseInput
): Promise<CaseActionResult<{ caseId: string; updatedAt: string }>> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    if (!caseId || !/^[0-9a-f-]{36}$/i.test(caseId)) {
        return { ok: false, error: 'No encontrado' };
    }

    const parsed = updateCaseSchema.safeParse(fields);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const d = parsed.data;
    const payload = {
        incident_type: d.incident_type,
        incident_date_time: madridDateTimeLocalToUtcIso(d.incident_date_time),
        judicial_district: d.judicial_district,
        rate: d.rate,
        has_citation: d.has_citation,
        citation_date_time: d.has_citation
            ? madridDateTimeLocalToUtcIso(d.citation_date_time)
            : null,
        jail: d.jail,
        priors: d.priors,
        priors_details: d.priors ? d.priors_details : null,
        concerns: d.concerns,
        work_status: d.work_status,
        needs_license_for_work: d.needs_license_for_work,
        dependents: d.dependents,
        income_data: d.income_data,
        notes: d.notes,
        observations: d.observations,
    };

    const supabase = await createClient();
    const { data: updated, error } = await supabase
        .from('cases')
        .update(payload)
        .eq('id', caseId)
        .select('id, client_id, updated_at')
        .maybeSingle();

    if (error) {
        console.error('[CRM] updateCase error:', error);
        return { ok: false, error: mapCasePostgresError(error) };
    }

    if (!updated) {
        return { ok: false, error: 'No encontrado o sin permiso para editar' };
    }

    revalidateCaseRoutes(caseId, updated.client_id);
    return {
        ok: true,
        data: {
            caseId: updated.id,
            updatedAt: updated.updated_at || new Date().toISOString(),
        },
    };
}
