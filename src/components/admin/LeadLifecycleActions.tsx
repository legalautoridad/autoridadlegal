'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    Ban,
    CheckCircle2,
    FolderOpen,
    Loader2,
    RotateCcw,
    UserCheck,
    X,
} from 'lucide-react';
import {
    DISCARD_REASON_LABELS,
    DISCARD_REASON_OPTIONS,
    LEAD_STATUS_BADGE_CLASSES,
    LEAD_STATUS_LABELS,
    type DiscardReason,
    type LeadStatus,
} from '@/lib/constants/leads';
import {
    discardLeadAction,
    openCaseFromLeadAction,
    reopenLeadAction,
} from '@/lib/actions/crm-lifecycle';

export interface ActiveLawyerOption {
    id: string;
    full_name: string | null;
    email: string;
}

interface LeadLifecycleActionsProps {
    leadId: string;
    status: LeadStatus;
    isAdmin: boolean;
    currentUserId: string;
    claimedBy: string | null;
    convertedCaseId: string | null;
    convertedClientId: string | null;
    convertedAt: string | null;
    discardReason: DiscardReason | null;
    discardNotes: string | null;
    discardedAt: string | null;
    discardedByLabel: string | null;
    activeLawyers: ActiveLawyerOption[];
}

export function LeadLifecycleActions({
    leadId,
    status,
    isAdmin,
    currentUserId,
    claimedBy,
    convertedCaseId,
    convertedClientId,
    convertedAt,
    discardReason,
    discardNotes,
    discardedAt,
    discardedByLabel,
    activeLawyers,
}: LeadLifecycleActionsProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [selectedLawyerId, setSelectedLawyerId] = useState<string>(
        claimedBy || currentUserId
    );

    // Discard dialog state
    const [showDiscardModal, setShowDiscardModal] = useState(false);
    const [reason, setReason] = useState<DiscardReason | ''>('');
    const [notes, setNotes] = useState('');

    const handleOpenCase = () => {
        setErrorMessage(null);
        setSuccessMessage(null);

        startTransition(async () => {
            const res = await openCaseFromLeadAction(
                leadId,
                isAdmin ? selectedLawyerId || null : null
            );
            if (!res.success || !res.data) {
                setErrorMessage(res.error || 'No se pudo abrir el caso.');
                return;
            }
            router.push(`/admin/cases/${res.data.case_id}?opened=1`);
            router.refresh();
        });
    };

    const handleDiscardSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!reason) {
            setErrorMessage('Selecciona un motivo de descarte.');
            return;
        }

        startTransition(async () => {
            const res = await discardLeadAction({
                lead_id: leadId,
                reason,
                notes: notes || null,
            });
            if (!res.success) {
                setErrorMessage(res.error || 'No se pudo descartar el lead.');
                return;
            }
            setShowDiscardModal(false);
            setReason('');
            setNotes('');
            setSuccessMessage('Lead descartado');
            router.refresh();
        });
    };

    const handleReopen = () => {
        setErrorMessage(null);
        setSuccessMessage(null);

        startTransition(async () => {
            const res = await reopenLeadAction(leadId);
            if (!res.success) {
                setErrorMessage(res.error || 'No se pudo reabrir el lead.');
                return;
            }
            setSuccessMessage('Lead reabierto');
            router.refresh();
        });
    };

    return (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Estado del lead:
                    </span>
                    <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg ${LEAD_STATUS_BADGE_CLASSES[status]}`}
                    >
                        {LEAD_STATUS_LABELS[status]}
                    </span>
                </div>

                {(status === 'new' || status === 'contacted') && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        {isAdmin && activeLawyers.length > 0 && (
                            <select
                                aria-label="Asignar caso a abogado"
                                value={selectedLawyerId}
                                onChange={(e) => setSelectedLawyerId(e.target.value)}
                                disabled={isPending}
                                className="min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value={currentUserId}>Asignarme a mí</option>
                                {activeLawyers
                                    .filter((l) => l.id !== currentUserId)
                                    .map((lawyer) => (
                                        <option key={lawyer.id} value={lawyer.id}>
                                            {lawyer.full_name || lawyer.email}
                                        </option>
                                    ))}
                            </select>
                        )}

                        <button
                            type="button"
                            disabled={isPending}
                            onClick={handleOpenCase}
                            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
                        >
                            {isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <FolderOpen className="w-4 h-4" />
                            )}
                            <span>Abrir caso</span>
                        </button>

                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                                setErrorMessage(null);
                                setShowDiscardModal(true);
                            }}
                            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 disabled:opacity-60 text-slate-700 text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
                        >
                            <Ban className="w-4 h-4" />
                            <span>Descartar</span>
                        </button>
                    </div>
                )}

                {status === 'converted' && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        {convertedCaseId && (
                            <Link
                                href={`/admin/cases/${convertedCaseId}`}
                                className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors inline-flex items-center gap-2"
                            >
                                <FolderOpen className="w-4 h-4" />
                                <span>Ver caso</span>
                            </Link>
                        )}
                        {convertedClientId && (
                            <Link
                                href={`/admin/clients/${convertedClientId}`}
                                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2"
                            >
                                <UserCheck className="w-4 h-4" />
                                <span>Ver cliente</span>
                            </Link>
                        )}
                    </div>
                )}

                {status === 'discarded' && (
                    <button
                        type="button"
                        disabled={isPending}
                        onClick={handleReopen}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
                    >
                        {isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <RotateCcw className="w-4 h-4" />
                        )}
                        <span>Reabrir</span>
                    </button>
                )}
            </div>

            {status === 'converted' && convertedAt && (
                <p className="text-xs text-slate-500">
                    Convertido el{' '}
                    {new Date(convertedAt).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                    .
                </p>
            )}

            {status === 'discarded' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-1.5 text-slate-700">
                    <p>
                        <span className="font-bold text-slate-900">Motivo:</span>{' '}
                        {discardReason
                            ? DISCARD_REASON_LABELS[discardReason] || discardReason
                            : 'No especificado'}
                    </p>
                    {discardNotes && (
                        <p>
                            <span className="font-bold text-slate-900">Notas:</span> {discardNotes}
                        </p>
                    )}
                    <p className="text-xs text-slate-500">
                        Descartado{discardedByLabel ? ` por ${discardedByLabel}` : ''}
                        {discardedAt
                            ? ` el ${new Date(discardedAt).toLocaleString('es-ES', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                              })}`
                            : ''}
                        .
                    </p>
                </div>
            )}

            {errorMessage && (
                <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium flex items-center gap-2"
                >
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{errorMessage}</span>
                </div>
            )}

            {successMessage && (
                <div
                    role="status"
                    className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-semibold flex items-center gap-2"
                >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{successMessage}</span>
                </div>
            )}

            {/* Discard Modal */}
            {showDiscardModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="discard-lead-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3
                                id="discard-lead-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Descartar lead
                            </h3>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setShowDiscardModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleDiscardSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="discard-reason"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Motivo del descarte *
                                </label>
                                <select
                                    id="discard-reason"
                                    required
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value as DiscardReason)}
                                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="">Selecciona un motivo...</option>
                                    {DISCARD_REASON_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="discard-notes"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Notas adicionales (opcional)
                                </label>
                                <textarea
                                    id="discard-notes"
                                    rows={3}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Detalles sobre por qué no continúa..."
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowDiscardModal(false)}
                                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending}
                                    className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                                >
                                    {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <span>Confirmar descarte</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}
