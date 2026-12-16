'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import { mapLeadAssignmentError } from '@/lib/crm/constants';
import { assignLeadSchema } from '@/lib/crm/lead-assignment-schema';
import type { AssignLeadResult } from '@/types/database.types';

export type AssignLeadActionResult =
    | { ok: true; data: AssignLeadResult }
    | { ok: false; error: string };

export async function assignLead(
    leadId: string,
    lawyerId: string | null
): Promise<AssignLeadActionResult> {
    const actor = await getCrmActor();
    if (!actor) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = assignLeadSchema.safeParse({ leadId, lawyerId });
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
        };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('assign_lead', {
        p_lead_id: parsed.data.leadId,
        p_lawyer_id: parsed.data.lawyerId,
    });

    if (error) {
        console.error('[CRM] assign_lead error:', error);
        return { ok: false, error: mapLeadAssignmentError(error) };
    }

    revalidatePath('/admin/leads');
    revalidatePath(`/admin/leads/${parsed.data.leadId}`);
    revalidatePath('/admin');
    revalidatePath('/lawyer/dashboard');

    return { ok: true, data: data as AssignLeadResult };
}
