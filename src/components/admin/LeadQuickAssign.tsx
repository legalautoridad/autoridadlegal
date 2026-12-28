'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, UserPlus } from 'lucide-react';
import { assignLead } from '@/lib/crm/actions';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';

interface LeadQuickAssignProps {
    leadId: string;
    isAdmin: boolean;
    currentUserId: string;
    activeLawyers: ActiveLawyerOption[];
}

export function LeadQuickAssign({
    leadId,
    isAdmin,
    currentUserId,
    activeLawyers,
}: LeadQuickAssignProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [selectedId, setSelectedId] = useState('');
    const [errorText, setErrorText] = useState<string | null>(null);

    const handleAssign = (lawyerId: string) => {
        if (!lawyerId) return;
        setErrorText(null);
        setSelectedId(lawyerId);

        startTransition(async () => {
            const res = await assignLead(leadId, lawyerId);
            if (!res.ok) {
                setSelectedId('');
                setErrorText(res.error);
                return;
            }
            router.refresh();
        });
    };

    if (isAdmin) {
        return (
            <div className="inline-flex flex-col items-start gap-1">
                <select
                    aria-label="Asignar lead a abogado"
                    value={selectedId}
                    disabled={isPending}
                    onChange={(e) => handleAssign(e.target.value)}
                    className="min-h-[34px] max-w-[165px] px-2.5 py-1 text-xs bg-white border border-indigo-200 rounded-lg text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 cursor-pointer"
                >
                    <option value="">
                        {isPending ? 'Asignando...' : 'Asignar a...'}
                    </option>
                    {activeLawyers.map((lawyer) => (
                        <option key={lawyer.id} value={lawyer.id}>
                            {lawyer.full_name || lawyer.email}
                        </option>
                    ))}
                </select>
                {errorText && (
                    <span className="text-[11px] text-red-600 font-medium">
                        {errorText}
                    </span>
                )}
            </div>
        );
    }

    return (
        <div className="inline-flex flex-col items-start gap-1">
            <button
                type="button"
                disabled={isPending}
                onClick={() => handleAssign(currentUserId)}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
                {isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                )}
                <span>Asignarme</span>
            </button>
            {errorText && (
                <span className="text-[11px] text-red-600 font-medium">
                    {errorText}
                </span>
            )}
        </div>
    );
}
