import { unstable_cache } from 'next/cache';
import { getTodayMadridDate } from '@/lib/pricing/admin-schemas';
import { PRICING_CACHE_TAG, PRICING_REVALIDATE_SECONDS } from '@/lib/pricing/config';
import {
    buildSnapshotFromRows,
    createUnavailablePricingSnapshot,
    type PublicPricingSnapshot,
    type RawPaymentOptionRow,
    type RawServicePriceRow,
    type RawServiceRow,
    type RawSupplementRow,
    type RawSupplementServiceRow,
} from '@/lib/pricing/public-helpers';
import { createStaticClient } from '@/lib/supabase/server';

export * from '@/lib/pricing/config';
export * from '@/lib/pricing/public-helpers';
export * from '@/lib/pricing/tokens';

let lastValidSnapshot: PublicPricingSnapshot | null = null;

async function fetchPublicPricingFromSupabase(asOfDate: string): Promise<PublicPricingSnapshot> {
    const supabase = createStaticClient();

    const [servicesRes, pricesRes, supplementsRes, linksRes, paymentRes] = await Promise.all([
        supabase.from('services').select('id, slug, name, stats'),
        supabase
            .from('service_prices')
            .select(
                'id, service_id, price_kind, name, description, amount, vat_rate, includes, conditions, valid_from, valid_to'
            )
            .order('valid_from', { ascending: false }),
        supabase
            .from('price_supplements')
            .select('id, code, name, description, pricing_mode, amount, vat_rate, sort_order, is_active')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
        supabase.from('price_supplement_services').select('supplement_id, service_id'),
        supabase
            .from('payment_options')
            .select(
                'code, name, description, kind, first_payment_pct, second_payment_days, max_months, provider, is_active, sort_order'
            )
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
    ]);

    const firstError =
        servicesRes.error ??
        pricesRes.error ??
        supplementsRes.error ??
        linksRes.error ??
        paymentRes.error;

    if (firstError) {
        throw new Error(`Supabase pricing fetch failed: ${firstError.message}`);
    }

    return buildSnapshotFromRows({
        services: (servicesRes.data ?? []) as RawServiceRow[],
        prices: (pricesRes.data ?? []) as RawServicePriceRow[],
        supplements: (supplementsRes.data ?? []) as RawSupplementRow[],
        supplementServices: (linksRes.data ?? []) as RawSupplementServiceRow[],
        paymentOptions: (paymentRes.data ?? []) as RawPaymentOptionRow[],
        asOfDate,
    });
}

const getCachedPricingForDate = unstable_cache(
    async (asOfDate: string): Promise<PublicPricingSnapshot> => {
        return fetchPublicPricingFromSupabase(asOfDate);
    },
    ['public-pricing-catalog'],
    {
        tags: [PRICING_CACHE_TAG],
        revalidate: PRICING_REVALIDATE_SECONDS,
    }
);

/**
 * Returns the current public pricing catalog read from Supabase (anon key)
 * and cached via tag `prices` (revalidates every 3600s or on admin changes).
 * Never falls back to hardcoded fee constants: returns the last cached valid
 * snapshot on transient errors, or an `available: false` snapshot so the UI
 * renders "Consultar honorarios".
 */
export async function getPublicPricing(): Promise<PublicPricingSnapshot> {
    const today = getTodayMadridDate();
    try {
        const snapshot = await getCachedPricingForDate(today);
        if (snapshot.available) {
            lastValidSnapshot = snapshot;
        }
        return snapshot;
    } catch (error) {
        console.error('[pricing:public] Failed to load public pricing catalog:', error);
        if (lastValidSnapshot) {
            return lastValidSnapshot;
        }
        return createUnavailablePricingSnapshot(today);
    }
}
