'use client';

import React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';

interface LeadLawyerFilterProps {
    value: string;
    isAdmin: boolean;
    activeLawyers: ActiveLawyerOption[];
}

export function LeadLawyerFilter({
    value,
    isAdmin,
    activeLawyers,
}: LeadLawyerFilterProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const handleChange = (nextVal: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (!nextVal) {
            params.delete('lawyer');
        } else {
            params.set('lawyer', nextVal);
        }
        const qs = params.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
    };

    return (
        <div className="flex items-center gap-2">
            <label
                htmlFor="lead-lawyer-filter"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
            >
                Abogado
            </label>
            <select
                id="lead-lawyer-filter"
                value={value}
                onChange={(e) => handleChange(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
                <option value="">Todos</option>
                <option value="unassigned">Sin asignar</option>
                <option value="mine">Míos</option>
                {isAdmin &&
                    activeLawyers.map((lawyer) => (
                        <option key={lawyer.id} value={lawyer.id}>
                            {lawyer.full_name || lawyer.email}
                        </option>
                    ))}
            </select>
        </div>
    );
}
