import { createClient } from '@/lib/supabase/server';
import {
    mapIncidentTypeToServiceSlug,
    type ActiveLeadSupplement,
} from '@/lib/crm/pricing-estimate-helpers';

export async function getActiveSupplementsCatalog(): Promise<ActiveLeadSupplement[]> {
    const supabase = await createClient();

    const [supplementsRes, linksRes, servicesRes] = await Promise.all([
        supabase
            .from('price_supplements')
            .select('id, code, name, description, pricing_mode, amount, vat_rate, sort_order, is_active')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
        supabase.from('price_supplement_services').select('supplement_id, service_id'),
        supabase.from('services').select('id, slug'),
    ]);

    if (supplementsRes.error || linksRes.error || servicesRes.error) {
        console.error('[CRM] Error loading active supplements catalog:', {
            supplements: supplementsRes.error,
            links: linksRes.error,
            services: servicesRes.error,
        });
        return [];
    }

    const slugByServiceId = new Map<string, string>();
    for (const svc of servicesRes.data || []) {
        const normalized = mapIncidentTypeToServiceSlug(svc.slug) || svc.slug;
        slugByServiceId.set(svc.id, normalized);
    }

    const slugsBySupplementId = new Map<string, string[]>();
    for (const link of linksRes.data || []) {
        const slug = slugByServiceId.get(link.service_id);
        if (!slug) continue;
        const current = slugsBySupplementId.get(link.supplement_id) || [];
        if (!current.includes(slug)) {
            current.push(slug);
        }
        slugsBySupplementId.set(link.supplement_id, current);
    }

    return (supplementsRes.data || []).map((sup) => ({
        code: sup.code,
        name: sup.name,
        description: sup.description,
        pricingMode: sup.pricing_mode,
        amount: sup.amount !== null ? Number(sup.amount) : null,
        vatRate: Number(sup.vat_rate ?? 21),
        sortOrder: Number(sup.sort_order ?? 0),
        serviceSlugs: slugsBySupplementId.get(sup.id) || [],
    }));
}
