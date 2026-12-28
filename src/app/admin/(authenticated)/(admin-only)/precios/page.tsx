import Link from 'next/link';
import { ArrowLeft, Euro } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getTodayMadridDate } from '@/lib/pricing/admin-schemas';
import { PricingAdminClient } from '@/components/admin/pricing/PricingAdminClient';
import type {
    PaymentOptionRow,
    PriceSupplementRow,
    PriceSupplementServiceRow,
    ServicePriceRow,
    ServiceRow,
} from '@/types/database.types';

export const dynamic = 'force-dynamic';

interface AdminPricingPageProps {
    searchParams: Promise<{ tab?: string }>;
}

export default async function AdminPricingPage({
    searchParams,
}: AdminPricingPageProps) {
    const supabase = await createClient();
    const sp = await searchParams;
    const rawTab = sp.tab;
    const initialTab =
        rawTab === 'suplementos' || rawTab === 'pagos' ? rawTab : 'servicios';

    const [
        servicesRes,
        pricesRes,
        supplementsRes,
        linksRes,
        paymentOptionsRes,
        usedSuppRes,
    ] = await Promise.all([
        supabase
            .from('services')
            .select('id, slug, name')
            .order('name', { ascending: true }),
        supabase
            .from('service_prices')
            .select('*')
            .order('valid_from', { ascending: false })
            .order('created_at', { ascending: false }),
        supabase
            .from('price_supplements')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('name', { ascending: true }),
        supabase
            .from('price_supplement_services')
            .select('supplement_id, service_id'),
        supabase
            .from('payment_options')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('name', { ascending: true }),
        supabase
            .from('case_quote_items')
            .select('supplement_id')
            .not('supplement_id', 'is', null),
    ]);

    const usedSupplementIds = Array.from(
        new Set(
            (usedSuppRes.data || [])
                .map((r) => r.supplement_id)
                .filter((id): id is string => Boolean(id))
        )
    );

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-6">
                <header className="space-y-1">
                    <Link
                        href="/admin"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver al panel</span>
                    </Link>
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
                            <Euro className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                                Precios y tarifas
                            </h1>
                            <p className="text-sm text-slate-500">
                                Gestión de tarifas por servicio, suplementos y formas de pago. Los cambios no alteran presupuestos ya creados.
                            </p>
                        </div>
                    </div>
                </header>

                <PricingAdminClient
                    initialTab={initialTab}
                    todayMadrid={getTodayMadridDate()}
                    services={(servicesRes.data || []) as Pick<ServiceRow, 'id' | 'slug' | 'name'>[]}
                    servicePrices={(pricesRes.data || []) as ServicePriceRow[]}
                    supplements={(supplementsRes.data || []) as PriceSupplementRow[]}
                    supplementLinks={(linksRes.data || []) as PriceSupplementServiceRow[]}
                    paymentOptions={(paymentOptionsRes.data || []) as PaymentOptionRow[]}
                    usedSupplementIds={usedSupplementIds}
                />
            </div>
        </div>
    );
}
