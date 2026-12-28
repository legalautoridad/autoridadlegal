'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    AlertTriangle,
    CheckCircle2,
    CreditCard,
    Euro,
    Layers,
} from 'lucide-react';
import type {
    PaymentOptionRow,
    PriceSupplementRow,
    PriceSupplementServiceRow,
    ServicePriceRow,
    ServiceRow,
} from '@/types/database.types';
import { ServicesPricingTab } from '@/components/admin/pricing/ServicesPricingTab';
import { SupplementsTab } from '@/components/admin/pricing/SupplementsTab';
import { PaymentOptionsTab } from '@/components/admin/pricing/PaymentOptionsTab';

export type PricingTabKey = 'servicios' | 'suplementos' | 'pagos';

interface PricingAdminClientProps {
    initialTab: PricingTabKey;
    todayMadrid: string;
    services: Pick<ServiceRow, 'id' | 'slug' | 'name'>[];
    servicePrices: ServicePriceRow[];
    supplements: PriceSupplementRow[];
    supplementLinks: PriceSupplementServiceRow[];
    paymentOptions: PaymentOptionRow[];
    usedSupplementIds: string[];
}

export function PricingAdminClient({
    initialTab,
    todayMadrid,
    services,
    servicePrices,
    supplements,
    supplementLinks,
    paymentOptions,
    usedSupplementIds,
}: PricingAdminClientProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [activeTab, setActiveTab] = useState<PricingTabKey>(initialTab);
    const [toast, setToast] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    const handleTabChange = (tab: PricingTabKey) => {
        setActiveTab(tab);
        setToast(null);
        const url = tab === 'servicios' ? pathname : `${pathname}?tab=${tab}`;
        router.replace(url, { scroll: false });
    };

    const currentBasePrices = servicePrices.filter(
        (p) =>
            p.price_kind === 'base' &&
            p.valid_from <= todayMadrid &&
            (p.valid_to === null || p.valid_to >= todayMadrid)
    );
    const cheapestBaseAmount =
        currentBasePrices.length > 0
            ? Math.min(...currentBasePrices.map((p) => Number(p.amount)))
            : 680;

    return (
        <div className="space-y-5">
            {/* Tabs */}
            <nav
                aria-label="Secciones de precios"
                className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm"
            >
                <Link
                    href="/admin/precios"
                    onClick={(e) => {
                        e.preventDefault();
                        handleTabChange('servicios');
                    }}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                        activeTab === 'servicios'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <Euro className="w-4 h-4" />
                    <span>Servicios y precios ({services.length})</span>
                </Link>

                <Link
                    href="/admin/precios?tab=suplementos"
                    onClick={(e) => {
                        e.preventDefault();
                        handleTabChange('suplementos');
                    }}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                        activeTab === 'suplementos'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <Layers className="w-4 h-4" />
                    <span>Suplementos ({supplements.length})</span>
                </Link>

                <Link
                    href="/admin/precios?tab=pagos"
                    onClick={(e) => {
                        e.preventDefault();
                        handleTabChange('pagos');
                    }}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                        activeTab === 'pagos'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <CreditCard className="w-4 h-4" />
                    <span>Formas de pago ({paymentOptions.length})</span>
                </Link>
            </nav>

            {toast && (
                <div
                    role="status"
                    className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-2.5 ${
                        toast.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                >
                    {toast.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                        <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                    )}
                    <span>{toast.text}</span>
                </div>
            )}

            {activeTab === 'servicios' && (
                <ServicesPricingTab
                    services={services}
                    servicePrices={servicePrices}
                    todayMadrid={todayMadrid}
                    onNotify={setToast}
                />
            )}

            {activeTab === 'suplementos' && (
                <SupplementsTab
                    services={services}
                    supplements={supplements}
                    supplementLinks={supplementLinks}
                    usedSupplementIds={usedSupplementIds}
                    onNotify={setToast}
                />
            )}

            {activeTab === 'pagos' && (
                <PaymentOptionsTab
                    paymentOptions={paymentOptions}
                    cheapestBaseAmount={cheapestBaseAmount}
                    onNotify={setToast}
                />
            )}
        </div>
    );
}
