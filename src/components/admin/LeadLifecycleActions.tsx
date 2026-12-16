'use client';

import React, { useRef, useState, useTransition } from 'react';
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
    UserMinus,
    UserPlus,
    X,
} from 'lucide-react';
import {
    DISCARD_REASON_LABELS,
    DISCARD_REASON_OPTIONS,
    LEAD_STATUS_BADGE_CLASSES,
    LEAD_STATUS_LABELS,
    type DiscardReason,
    type LeadStatus,
} from '@/lib/crm/constants';
import {
    discardLeadAction,
    openCaseFromLeadAction,
    reopenLeadAction,
} from '@/lib/actions/crm-lifecycle';
import { assignLead } from '@/lib/crm/actions';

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
    claimedAt?: string | null;
    claimedByLabel?: string | null;
    convertedCaseId: string | null;
    convertedClientId: string | null;
    convertedAt: string | null;
    discardReason: DiscardReason | null;
    discardNotes: string | null;
    discardedAt: string | null;
    discardedByLabel: string | null;
    activeLawyers: ActiveLawyerOption[];
}

function formatRelativeSpanish(iso: string | null | undefined): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return 'hace un momento';
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) {
        return diffMin === 1 ? 'hace 1 minuto' : `hace ${diffMin} minutos`;
    }
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) {
        return diffHours === 1 ? 'hace 1 hora' : `hace ${diffHours} horas`;
    }
    const diffDays = Math.round(diffHours / 24);
    if (diffDays < 30) {
        return diffDays === 1 ? 'hace 1 día' : `hace ${diffDays} días`;
    }
    return `el ${d.toLocaleDateString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })}`;
}

export function LeadLifecycleActions({
    leadId,
    status,
    isAdmin,
    currentUserId,
    claimedBy,
    claimedAt,
    claimedByLabel,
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

    // Unassign confirmation dialog state (admin)
    const [showUnassignConfirm, setShowUnassignConfirm] = useState(false);

    // Open case confirmation dialog state
    const [showOpenCaseModal, setShowOpenCaseModal] = useState(false);
    const [overrideLawyerId, setOverrideLawyerId] = useState('');
    const lawyerSelectRef = useRef<HTMLSelectElement | null>(null);

    // Discard dialog state
    const [showDiscardModal, setShowDiscardModal] = useState(false);
    const [reason, setReason] = useState<DiscardReason | ''>('');
    const [notes, setNotes] = useState('');

    const canManageOpenOrDiscard = status === 'new' || status === 'contacted';
    const hasLawyer = Boolean(claimedBy);
    const canOpenCase =
        canManageOpenOrDiscard &&
        hasLawyer &&
        (isAdmin || claimedBy === currentUserId);
    const isAssignedToOther =
        canManageOpenOrDiscard &&
        hasLawyer &&
        !isAdmin &&
        claimedBy !== currentUserId;
    const relativeClaimed = formatRelativeSpanish(claimedAt);
    const resolvedLawyerName =
        claimedByLabel ||
        (claimedBy
            ? activeLawyers.find((l) => l.id === claimedBy)?.full_name ||
              activeLawyers.find((l) => l.id === claimedBy)?.email ||
              'Abogado asignado'
            : null);

    const hasClaimedInActiveList =
        !claimedBy || activeLawyers.some((l) => l.id === claimedBy);

    const runAssignment = (targetLawyerId: string | null, successText: string) => {
        setErrorMessage(null);
        setSuccessMessage(null);

        startTransition(async () => {
            const res = await assignLead(leadId, targetLawyerId);
            if (!res.ok) {
                setErrorMessage(res.error);
                return;
            }
            setShowUnassignConfirm(false);
            setSuccessMessage(successText);
            router.refresh();
        });
    };

    const handleAdminSelectChange = (value: string) => {
        if (!value) {
            if (!claimedBy) return;
            setErrorMessage(null);
            setShowUnassignConfirm(true);
            return;
        }
        if (value === claimedBy) return;

        const targetLawyer = activeLawyers.find((l) => l.id === value);
        const label =
            targetLawyer?.full_name || targetLawyer?.email || 'el abogado';
        runAssignment(value, `Lead asignado a ${label}`);
    };

    const handleConfirmOpenCase = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        startTransition(async () => {
            const res = await openCaseFromLeadAction(
                leadId,
                isAdmin && overrideLawyerId ? overrideLawyerId : null
            );
            if (!res.success || !res.data) {
                setShowOpenCaseModal(false);
                setErrorMessage(res.error || 'No se pudo abrir el caso.');
                if (res.errorCode === 'AL001') {
                    router.refresh();
                }
                return;
            }
            setShowOpenCaseModal(false);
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

                {canManageOpenOrDiscard && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={isPending || !canOpenCase}
                                title={
                                    !hasLawyer
                                        ? 'Asigna primero un abogado'
                                        : isAssignedToOther
                                          ? `Asignado a ${resolvedLawyerName}`
                                          : 'Abrir caso'
                                }
                                onClick={() => {
                                    setErrorMessage(null);
                                    setSuccessMessage(null);
                                    setOverrideLawyerId('');
                                    setShowOpenCaseModal(true);
                                }}
                                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
                            >
                                {isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <FolderOpen className="w-4 h-4" />
                                )}
                                <span>Abrir caso</span>
                            </button>

                            {!hasLawyer && (
                                <div className="inline-flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-medium text-amber-700">
                                        Asigna primero un abogado
                                    </span>
                                    {isAdmin ? (
                                        <button
                                            type="button"
                                            disabled={isPending}
                                            onClick={() => {
                                                lawyerSelectRef.current?.focus();
                                                lawyerSelectRef.current?.scrollIntoView({
                                                    behavior: 'smooth',
                                                    block: 'center',
                                                });
                                            }}
                                            className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                                        >
                                            Asignar abogado
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={isPending}
                                            onClick={() =>
                                                runAssignment(
                                                    currentUserId,
                                                    'Lead asignado a ti'
                                                )
                                            }
                                            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <UserPlus className="w-3.5 h-3.5" />
                                            <span>Asignarme</span>
                                        </button>
                                    )}
                                </div>
                            )}

                            {isAssignedToOther && (
                                <span className="text-xs font-medium text-slate-500">
                                    Asignado a {resolvedLawyerName}
                                </span>
                            )}
                        </div>

                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                                setErrorMessage(null);
                                setShowDiscardModal(true);
                            }}
                            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 disabled:opacity-60 text-slate-700 text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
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

            {/* Dedicated Assigned Lawyer Block (hidden for converted or discarded leads) */}
            {canManageOpenOrDiscard && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Abogado asignado
                        </p>
                        {claimedBy ? (
                            <p className="text-sm font-semibold text-slate-900">
                                {!isAdmin && claimedBy === currentUserId
                                    ? 'Asignado a ti'
                                    : `Asignado a ${resolvedLawyerName}`}
                                {relativeClaimed ? (
                                    <span className="font-normal text-slate-500">
                                        {' '}
                                        · {relativeClaimed}
                                    </span>
                                ) : null}
                            </p>
                        ) : (
                            <p className="text-sm text-slate-600">
                                Sin abogado asignado
                            </p>
                        )}
                    </div>

                    {isAdmin ? (
                        <div className="sm:w-64 shrink-0">
                            <select
                                ref={lawyerSelectRef}
                                aria-label="Abogado asignado"
                                value={claimedBy || ''}
                                disabled={isPending}
                                onChange={(e) =>
                                    handleAdminSelectChange(e.target.value)
                                }
                                className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                            >
                                <option value="">Sin asignar</option>
                                {!hasClaimedInActiveList && claimedBy && (
                                    <option value={claimedBy}>
                                        {resolvedLawyerName}
                                    </option>
                                )}
                                {activeLawyers.map((lawyer) => (
                                    <option key={lawyer.id} value={lawyer.id}>
                                        {lawyer.full_name || lawyer.email}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : !claimedBy ? (
                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                                runAssignment(currentUserId, 'Lead asignado a ti')
                            }
                            className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            {isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <UserPlus className="w-4 h-4" />
                            )}
                            <span>Asignarme</span>
                        </button>
                    ) : claimedBy === currentUserId ? (
                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => runAssignment(null, 'Lead liberado')}
                            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            {isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <UserMinus className="w-4 h-4" />
                            )}
                            <span>Liberar</span>
                        </button>
                    ) : null}
                </div>
            )}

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
                            <span className="font-bold text-slate-900">Notas:</span>{' '}
                            {discardNotes}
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

            {/* Open Case Confirmation Modal */}
            {showOpenCaseModal && canOpenCase && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="open-case-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3
                                id="open-case-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Abrir caso
                            </h3>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setShowOpenCaseModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleConfirmOpenCase} className="space-y-4">
                            <p className="text-sm text-slate-700">
                                El caso se asignará a{' '}
                                <strong className="text-slate-900">
                                    {resolvedLawyerName}
                                </strong>
                                .
                            </p>

                            {isAdmin && activeLawyers.length > 0 && (
                                <div>
                                    <label
                                        htmlFor="open-case-other-lawyer"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Abrir para otro abogado (opcional)
                                    </label>
                                    <select
                                        id="open-case-other-lawyer"
                                        value={overrideLawyerId}
                                        disabled={isPending}
                                        onChange={(e) =>
                                            setOverrideLawyerId(e.target.value)
                                        }
                                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    >
                                        <option value="">
                                            Mantener a {resolvedLawyerName}
                                        </option>
                                        {activeLawyers
                                            .filter((l) => l.id !== claimedBy)
                                            .map((lawyer) => (
                                                <option key={lawyer.id} value={lawyer.id}>
                                                    {lawyer.full_name || lawyer.email}
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            )}

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowOpenCaseModal(false)}
                                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending}
                                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                                >
                                    {isPending && (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    )}
                                    <span>Confirmar y abrir caso</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirm Unassign Modal (Admin) */}
            {showUnassignConfirm && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="unassign-lead-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3
                                id="unassign-lead-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Quitar asignación
                            </h3>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setShowUnassignConfirm(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <p className="text-sm text-slate-700">
                            El lead volverá a Nuevo y quedará libre.
                        </p>

                        <div className="flex justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                disabled={isPending}
                                onClick={() => setShowUnassignConfirm(false)}
                                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={isPending}
                                onClick={() => runAssignment(null, 'Lead liberado')}
                                className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                            >
                                {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                <span>Confirmar</span>
                            </button>
                        </div>
                    </div>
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
