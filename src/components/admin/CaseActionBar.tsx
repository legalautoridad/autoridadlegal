'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    Ban,
    CheckCircle2,
    Loader2,
    Lock,
    RotateCcw,
    UserCog,
    X,
    XCircle,
} from 'lucide-react';
import type {
    CancelReasonCode,
    CaseStatusCode,
    CloseOutcomeCode,
} from '@/types/database.types';
import {
    ACTIVE_CASE_STATUS_OPTIONS,
    CANCEL_REASONS,
    CANCEL_REASON_OPTIONS,
    CLOSE_OUTCOMES,
    CLOSE_OUTCOME_OPTIONS,
    getCaseStatusMeta,
    isTerminalCaseStatus,
    type ActiveCaseStatus,
} from '@/lib/crm/case-constants';
import {
    assignCase,
    cancelCase,
    closeCase,
    reopenCase,
    setCaseStatus,
} from '@/lib/crm/case-actions';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';

interface CaseActionBarProps {
    caseId: string;
    status: CaseStatusCode;
    isAdmin: boolean;
    assignedLawyerId: string | null;
    activeLawyers: ActiveLawyerOption[];
    closeOutcome: CloseOutcomeCode | null;
    closeReason: string | null;
    closedAt: string | null;
    closedByLabel: string | null;
    cancelReason: CancelReasonCode | null;
    cancelNotes: string | null;
    cancelledAt: string | null;
    cancelledByLabel: string | null;
}

function formatMadridDateTime(value: string | null | undefined): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function CaseActionBar({
    caseId,
    status,
    isAdmin,
    assignedLawyerId,
    activeLawyers,
    closeOutcome,
    closeReason,
    closedAt,
    closedByLabel,
    cancelReason,
    cancelNotes,
    cancelledAt,
    cancelledByLabel,
}: CaseActionBarProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const [toast, setToast] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    const terminal = isTerminalCaseStatus(status);
    const statusMeta = getCaseStatusMeta(status);

    // Inline status selector
    const [nextStatus, setNextStatus] = useState<ActiveCaseStatus>(
        terminal ? 'OPEN' : (status as ActiveCaseStatus)
    );
    const [statusNote, setStatusNote] = useState('');

    // Close modal state
    const [showCloseModal, setShowCloseModal] = useState(false);
    const [outcome, setOutcome] = useState<CloseOutcomeCode | ''>('');
    const [closeNotes, setCloseNotes] = useState('');

    // Cancel modal state
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [reason, setReason] = useState<CancelReasonCode | ''>('');
    const [cancelModalNotes, setCancelModalNotes] = useState('');

    // Reopen modal state (admin only)
    const [showReopenModal, setShowReopenModal] = useState(false);
    const [reopenNote, setReopenNote] = useState('');

    // Reassign modal state (admin only)
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [targetLawyerId, setTargetLawyerId] = useState(assignedLawyerId || '');
    const [assignNote, setAssignNote] = useState('');

    const handleStatusUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        setToast(null);
        if (nextStatus === status) return;

        startTransition(async () => {
            const res = await setCaseStatus({
                caseId,
                status: nextStatus,
                note: statusNote || null,
            });
            if (!res.ok) {
                setToast({ type: 'error', text: res.error });
                return;
            }
            setStatusNote('');
            setToast({
                type: 'success',
                text: `Estado actualizado a ${getCaseStatusMeta(nextStatus).label}.`,
            });
            router.refresh();
        });
    };

    const handleCloseSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setToast(null);
        if (!outcome) {
            setToast({
                type: 'error',
                text: 'Selecciona el resultado del cierre.',
            });
            return;
        }

        startTransition(async () => {
            const res = await closeCase({
                caseId,
                outcome,
                notes: closeNotes || null,
            });
            if (!res.ok) {
                setToast({ type: 'error', text: res.error });
                return;
            }
            setShowCloseModal(false);
            setOutcome('');
            setCloseNotes('');
            setToast({ type: 'success', text: 'Caso cerrado correctamente.' });
            router.refresh();
        });
    };

    const handleCancelSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setToast(null);
        if (!reason) {
            setToast({
                type: 'error',
                text: 'Selecciona un motivo de cancelación.',
            });
            return;
        }

        startTransition(async () => {
            const res = await cancelCase({
                caseId,
                reason,
                notes: cancelModalNotes || null,
            });
            if (!res.ok) {
                setToast({ type: 'error', text: res.error });
                return;
            }
            setShowCancelModal(false);
            setReason('');
            setCancelModalNotes('');
            setToast({ type: 'success', text: 'Caso cancelado correctamente.' });
            router.refresh();
        });
    };

    const handleReopenSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setToast(null);

        startTransition(async () => {
            const res = await reopenCase({
                caseId,
                note: reopenNote || null,
            });
            if (!res.ok) {
                setToast({ type: 'error', text: res.error });
                return;
            }
            setShowReopenModal(false);
            setReopenNote('');
            setNextStatus('OPEN');
            setToast({ type: 'success', text: 'Caso reabierto correctamente.' });
            router.refresh();
        });
    };

    const handleAssignSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setToast(null);
        if (!targetLawyerId) {
            setToast({
                type: 'error',
                text: 'Selecciona un abogado para reasignar el caso.',
            });
            return;
        }

        startTransition(async () => {
            const res = await assignCase({
                caseId,
                lawyerId: targetLawyerId,
                note: assignNote || null,
            });
            if (!res.ok) {
                setToast({ type: 'error', text: res.error });
                return;
            }
            setShowAssignModal(false);
            setAssignNote('');
            setToast({ type: 'success', text: 'Caso reasignado correctamente.' });
            router.refresh();
        });
    };

    return (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-bold text-slate-900">
                        Estado y acciones del caso
                    </h2>
                    <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${statusMeta.badgeClass}`}
                    >
                        <span
                            className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`}
                        />
                        {statusMeta.label}
                    </span>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                            setToast(null);
                            setTargetLawyerId(assignedLawyerId || '');
                            setShowAssignModal(true);
                        }}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                        <UserCog className="w-4 h-4 text-indigo-600" />
                        <span>Reasignar</span>
                    </button>
                )}
            </div>

            {toast && (
                <div
                    role="status"
                    className={`p-3.5 rounded-xl border text-sm font-medium flex items-center gap-2.5 ${
                        toast.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                >
                    {toast.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                    <span>{toast.text}</span>
                </div>
            )}

            {!terminal ? (
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
                    {/* Status selector (only PENDING, OPEN, IN_PROGRESS) */}
                    <form
                        onSubmit={handleStatusUpdate}
                        className="flex flex-col sm:flex-row sm:items-end gap-2.5 flex-1"
                    >
                        <div className="sm:w-48">
                            <label
                                htmlFor="case-status-select"
                                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
                            >
                                Cambiar estado
                            </label>
                            <select
                                id="case-status-select"
                                value={nextStatus}
                                disabled={isPending}
                                onChange={(e) =>
                                    setNextStatus(e.target.value as ActiveCaseStatus)
                                }
                                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                            >
                                {ACTIVE_CASE_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex-1 min-w-0">
                            <label
                                htmlFor="case-status-note"
                                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
                            >
                                Nota de cambio (opcional)
                            </label>
                            <input
                                id="case-status-note"
                                type="text"
                                value={statusNote}
                                disabled={isPending}
                                onChange={(e) => setStatusNote(e.target.value)}
                                placeholder="Motivo o comentario breve..."
                                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isPending || nextStatus === status}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                            <span>Aplicar estado</span>
                        </button>
                    </form>

                    {/* Close & Cancel buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                                setToast(null);
                                setShowCloseModal(true);
                            }}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Cerrar caso</span>
                        </button>

                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                                setToast(null);
                                setShowCancelModal(true);
                            }}
                            className="min-h-[42px] px-4 py-2 rounded-xl border border-red-300 bg-white hover:bg-red-50 text-red-700 font-bold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                            <Ban className="w-4 h-4" />
                            <span>Cancelar caso</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2 font-bold text-slate-900">
                            <Lock className="w-4 h-4 text-slate-500" />
                            <span>
                                {status === 'CLOSED'
                                    ? `Resultado: ${
                                          closeOutcome
                                              ? CLOSE_OUTCOMES[closeOutcome] || closeOutcome
                                              : 'Cerrado'
                                      }`
                                    : `Motivo de cancelación: ${
                                          cancelReason
                                              ? CANCEL_REASONS[cancelReason] || cancelReason
                                              : 'Cancelado'
                                      }`}
                            </span>
                        </div>

                        {(status === 'CLOSED' ? closeReason : cancelNotes) && (
                            <p className="text-slate-700 whitespace-pre-wrap">
                                {status === 'CLOSED' ? closeReason : cancelNotes}
                            </p>
                        )}

                        <p className="text-xs text-slate-500">
                            {status === 'CLOSED'
                                ? `Cerrado el ${formatMadridDateTime(closedAt)}${
                                      closedByLabel ? ` por ${closedByLabel}` : ''
                                  }`
                                : `Cancelado el ${formatMadridDateTime(cancelledAt)}${
                                      cancelledByLabel ? ` por ${cancelledByLabel}` : ''
                                  }`}
                        </p>
                    </div>

                    {isAdmin && (
                        <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                                setToast(null);
                                setShowReopenModal(true);
                            }}
                            className="min-h-[42px] px-4 py-2 rounded-xl border border-indigo-300 bg-white hover:bg-indigo-50 text-indigo-700 font-bold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span>Reabrir</span>
                        </button>
                    )}
                </div>
            )}

            {/* Close Case Modal */}
            {showCloseModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="close-case-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="close-case-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Cerrar caso
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowCloseModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                                aria-label="Cerrar diálogo"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>El caso quedará cerrado y no se podrá editar.</span>
                        </div>

                        <form onSubmit={handleCloseSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="close-outcome-select"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Resultado *
                                </label>
                                <select
                                    id="close-outcome-select"
                                    required
                                    value={outcome}
                                    disabled={isPending}
                                    onChange={(e) =>
                                        setOutcome(e.target.value as CloseOutcomeCode | '')
                                    }
                                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                >
                                    <option value="">Selecciona un resultado...</option>
                                    {CLOSE_OUTCOME_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="close-notes-textarea"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Observaciones del cierre (opcional)
                                </label>
                                <textarea
                                    id="close-notes-textarea"
                                    rows={3}
                                    value={closeNotes}
                                    disabled={isPending}
                                    onChange={(e) => setCloseNotes(e.target.value)}
                                    placeholder="Detalle de la sentencia, acuerdo o resolución..."
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowCloseModal(false)}
                                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Volver
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending || !outcome}
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <span>Confirmar cierre</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Cancel Case Modal */}
            {showCancelModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cancel-case-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="cancel-case-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Cancelar caso
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowCancelModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                                aria-label="Cerrar diálogo"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleCancelSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="cancel-reason-select"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Motivo de cancelación *
                                </label>
                                <select
                                    id="cancel-reason-select"
                                    required
                                    value={reason}
                                    disabled={isPending}
                                    onChange={(e) =>
                                        setReason(e.target.value as CancelReasonCode | '')
                                    }
                                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                >
                                    <option value="">Selecciona un motivo...</option>
                                    {CANCEL_REASON_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="cancel-notes-textarea"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Notas (opcional)
                                </label>
                                <textarea
                                    id="cancel-notes-textarea"
                                    rows={3}
                                    value={cancelModalNotes}
                                    disabled={isPending}
                                    onChange={(e) => setCancelModalNotes(e.target.value)}
                                    placeholder="Contexto adicional de la cancelación..."
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowCancelModal(false)}
                                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Volver
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending || !reason}
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <XCircle className="w-4 h-4" />
                                    <span>Confirmar cancelación</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Reopen Case Modal (Admin only) */}
            {showReopenModal && isAdmin && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reopen-case-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="reopen-case-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Reabrir caso
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowReopenModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                                aria-label="Cerrar diálogo"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <p className="text-xs text-slate-600">
                            El caso volverá a estado editable y se registrará la reapertura
                            en el historial.
                        </p>

                        <form onSubmit={handleReopenSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="reopen-note-textarea"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Nota (opcional)
                                </label>
                                <textarea
                                    id="reopen-note-textarea"
                                    rows={3}
                                    value={reopenNote}
                                    disabled={isPending}
                                    onChange={(e) => setReopenNote(e.target.value)}
                                    placeholder="Motivo de reapertura..."
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowReopenModal(false)}
                                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending}
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <span>Confirmar reapertura</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Reassign Case Modal (Admin only) */}
            {showAssignModal && isAdmin && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="assign-case-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="assign-case-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Reasignar caso
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowAssignModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                                aria-label="Cerrar diálogo"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleAssignSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="assign-lawyer-select"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Abogado asignado *
                                </label>
                                <select
                                    id="assign-lawyer-select"
                                    required
                                    value={targetLawyerId}
                                    disabled={isPending}
                                    onChange={(e) => setTargetLawyerId(e.target.value)}
                                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="">Selecciona un abogado...</option>
                                    {activeLawyers.map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.full_name || l.email}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="assign-note-textarea"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Nota (opcional)
                                </label>
                                <textarea
                                    id="assign-note-textarea"
                                    rows={3}
                                    value={assignNote}
                                    disabled={isPending}
                                    onChange={(e) => setAssignNote(e.target.value)}
                                    placeholder="Motivo de la reasignación..."
                                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowAssignModal(false)}
                                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending || !targetLawyerId}
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <span>Confirmar reasignación</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}
