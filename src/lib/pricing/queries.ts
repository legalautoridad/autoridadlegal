import type { SupabaseClient } from '@supabase/supabase-js';
import type { PriceSupplementRow } from '@/types/database.types';

/**
 * Reusable hook for the upcoming case quote builder:
 * returns only active supplements (`is_active = true`) linked to `serviceId`,
 * ordered by `sort_order ASC`.
 */
export async function getActiveSupplementsForService(
    supabase: SupabaseClient,
    serviceId: string
): Promise<PriceSupplementRow[]> {
    const { data: links, error: linkError } = await supabase
        .from('price_supplement_services')
        .select('supplement_id')
        .eq('service_id', serviceId);

    if (linkError || !links || links.length === 0) {
        return [];
    }

    const supplementIds = (links as { supplement_id: string }[]).map(
        (l) => l.supplement_id
    );
    const { data: supplements, error: suppError } = await supabase
        .from('price_supplements')
        .select('*')
        .in('id', supplementIds)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

    if (suppError || !supplements) {
        return [];
    }

    return supplements as PriceSupplementRow[];
}
