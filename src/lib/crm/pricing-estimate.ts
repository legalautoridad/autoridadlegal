'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import type { LeadPriceEstimate } from '@/types/database.types';
import {
    mapPricingEstimateError,
    previewLeadPriceSchema,
    recalculateLeadPriceSchema,
    type PreviewLeadPriceInput,
} from '@/lib/crm/pricing-estimate-helpers';

export type PricingEstimateActionResult =
    | { ok: true; data: LeadPriceEstimate }
    | { ok: false; error: string };

export async function previewLeadPrice(
    input: PreviewLeadPriceInput
): Promise<PricingEstimateActionResult> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = previewLeadPriceSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
        };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('estimate_price', {
        p_incident_type: parsed.data.incident_type,
        p_priors: parsed.data.priors,
        p_jail: parsed.data.jail,
        p_work_status: parsed.data.work_status,
        p_needs_license_for_work: parsed.data.needs_license_for_work,
        p_add: parsed.data.add,
        p_remove: parsed.data.remove,
    });

    if (error) {
        console.error('[CRM] estimate_price error:', error);
        return { ok: false, error: mapPricingEstimateError(error) };
    }

    return { ok: true, data: data as LeadPriceEstimate };
}

export async function recalculateLeadPrice(
    leadId: string,
    add?: string[] | null,
    remove?: string[] | null
): Promise<PricingEstimateActionResult> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = recalculateLeadPriceSchema.safeParse({
        leadId,
        add,
        remove,
    });
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
        };
    }

    const rpcArgs: {
        p_lead_id: string;
        p_add?: string[] | null;
        p_remove?: string[] | null;
    } = {
        p_lead_id: parsed.data.leadId,
    };

    if (parsed.data.add !== undefined) {
        rpcArgs.p_add = parsed.data.add;
    }
    if (parsed.data.remove !== undefined) {
        rpcArgs.p_remove = parsed.data.remove;
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('recalculate_lead_price', rpcArgs);

    if (error) {
        console.error('[CRM] recalculate_lead_price error:', error);
        return { ok: false, error: mapPricingEstimateError(error) };
    }

    revalidatePath('/admin/leads');
    revalidatePath(`/admin/leads/${parsed.data.leadId}`);

    return { ok: true, data: data as LeadPriceEstimate };
}
