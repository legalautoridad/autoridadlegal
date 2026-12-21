'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    Calculator,
    CheckCircle2,
    Loader2,
    RefreshCw,
} from 'lucide-react';
import type { LeadPriceEstimate } from '@/types/database.types';
import {
    previewLeadPrice,
    recalculateLeadPrice,
} from '@/lib/crm/pricing-estimate';
import {
    formatEstimateDateEs,
    formatEstimateEur,
    isLinkedSupplementCode,
    isProfessionalWorkStatus,
    isSupplementCheckedSynced,
    mapIncidentTypeToServiceSlug,
    sameStringSet,
    toggleManualSupplement,
    type ActiveLeadSupplement,
    type LeadPriceInputValues,
    type LinkedSupplementCode,
} from '@/lib/crm/pricing-estimate-helpers';

export interface PriceEstimateCardProps {
    mode: 'create' | 'edit';
    leadId?: string;
    readOnly?: boolean;
    leadValues: LeadPriceInputValues;
    supplementsCatalog: ActiveLeadSupplement[];
    initialEstimate?: LeadPriceEstimate | null;
    initialStale?: boolean;
    initialAdd?: string[];
    initialRemove?: string[];
    add?: string[];
    remove?: string[];
    hasUnsavedFormChanges?: boolean;
    onAdjustmentsChange?: (next: { add: string[]; remove: string[] }) => void;
    onLinkedSupplementToggle?: (code: LinkedSupplementCode, checked: boolean) => void;
}

export function PriceEstimateCard({
    mode,
    leadId,
    readOnly = false,
    leadValues,
    supplementsCatalog,
    initialEstimate = null,
    initialStale = false,
    initialAdd = [],
    initialRemove = [],
    add: controlledAdd,
    remove: controlledRemove,
    hasUnsavedFormChanges = false,
    onAdjustmentsChange,
    onLinkedSupplementToggle,
}: PriceEstimateCardProps) {
    const router = useRouter();
    const requestSeqRef = useRef(0);
    const hasMountedRef = useRef(false);
    const skipNextDebounceKeyRef = useRef<string | null>(null);
    const debounceTimerRef = useRef<number | null>(null);

    const isControlledAdjustments = controlledAdd !== undefined && controlledRemove !== undefined;

    const syncKey =
        mode === 'edit'
            ? JSON.stringify([
                  initialEstimate?.computed_at ?? null,
                  initialEstimate?.total ?? null,
                  initialEstimate?.status ?? null,
                  initialStale,
                  initialAdd,
                  initialRemove,
              ])
            : '';

    const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
    const [estimate, setEstimate] = useState<LeadPriceEstimate | null>(initialEstimate);
    const [stale, setStale] = useState<boolean>(initialStale);
    const [internalAdd, setInternalAdd] = useState<string[]>(initialAdd);
    const [internalRemove, setInternalRemove] = useState<string[]>(initialRemove);
    const [isCalculating, setIsCalculating] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

    // Adjust state when refreshed server props change in edit mode (React recommended pattern)
    if (mode === 'edit' && syncKey !== prevSyncKey) {
        setPrevSyncKey(syncKey);
        setEstimate(initialEstimate);
        setStale(initialStale);
        if (!isControlledAdjustments) {
            setInternalAdd(initialAdd);
            setInternalRemove(initialRemove);
        }
    }

    const add = isControlledAdjustments ? controlledAdd : internalAdd;
    const remove = isControlledAdjustments ? controlledRemove : internalRemove;

    const setAdjustments = (next: { add: string[]; remove: string[] }) => {
        if (!isControlledAdjustments) {
            setInternalAdd(next.add);
            setInternalRemove(next.remove);
        }
        onAdjustmentsChange?.(next);
    };

    const addRef = useRef(add);
    const removeRef = useRef(remove);
    useEffect(() => {
        addRef.current = add;
        removeRef.current = remove;
    }, [add, remove]);

    const hasPendingAdjustments =
        mode === 'edit' &&
        (!sameStringSet(add, initialAdd) || !sameStringSet(remove, initialRemove));

    const runPreview = async (
        values: LeadPriceInputValues,
        nextAdd: string[],
        nextRemove: string[]
    ) => {
        const seq = ++requestSeqRef.current;
        setIsCalculating(true);
        setErrorMessage(null);
        setFeedbackMessage(null);

        const res = await previewLeadPrice({
            incident_type: values.incident_type,
            priors: values.priors,
            jail: values.jail,
            work_status: values.work_status,
            needs_license_for_work: values.needs_license_for_work,
            add: nextAdd,
            remove: nextRemove,
        });

        if (seq !== requestSeqRef.current) return;
        setIsCalculating(false);

        if (!res.ok) {
            setErrorMessage(res.error);
            return;
        }
        setEstimate(res.data);
    };

    const {
        incident_type: incidentTypeValue,
        priors: priorsValue,
        jail: jailValue,
        work_status: workStatusValue,
        needs_license_for_work: needsLicenseValue,
    } = leadValues;

    // Debounced auto-preview when relevant case/work fields change
    useEffect(() => {
        if (readOnly) return;

        const currentValuesKey = JSON.stringify([
            incidentTypeValue,
            priorsValue,
            jailValue,
            workStatusValue,
            needsLicenseValue,
        ]);

        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            // Edit mode renders saved estimate with zero RPC calls on initial page load
            if (mode === 'edit' || !incidentTypeValue) return;
        }

        if (skipNextDebounceKeyRef.current === currentValuesKey) {
            skipNextDebounceKeyRef.current = null;
            return;
        }

        const timer = window.setTimeout(() => {
            void runPreview(
                {
                    incident_type: incidentTypeValue,
                    priors: priorsValue,
                    jail: jailValue,
                    work_status: workStatusValue,
                    needs_license_for_work: needsLicenseValue,
                },
                addRef.current,
                removeRef.current
            );
        }, 400);
        debounceTimerRef.current = timer;

        return () => {
            window.clearTimeout(timer);
            if (debounceTimerRef.current === timer) {
                debounceTimerRef.current = null;
            }
        };
    }, [
        mode,
        readOnly,
        incidentTypeValue,
        priorsValue,
        jailValue,
        workStatusValue,
        needsLicenseValue,
    ]);

    const handleToggleSupplement = (code: string, checked: boolean) => {
        if (readOnly) return;

        if (isLinkedSupplementCode(code) && onLinkedSupplementToggle) {
            if (debounceTimerRef.current !== null) {
                window.clearTimeout(debounceTimerRef.current);
                debounceTimerRef.current = null;
            }

            const nextValues: LeadPriceInputValues = { ...leadValues };
            if (code === 'reincidencia') {
                nextValues.priors = checked;
            } else if (code === 'asistencia_detenido') {
                nextValues.jail = checked;
            } else if (code === 'conductor_profesional') {
                nextValues.needs_license_for_work = checked;
                if (checked && !isProfessionalWorkStatus(nextValues.work_status)) {
                    nextValues.work_status = 'Conductor profesional';
                } else if (!checked && isProfessionalWorkStatus(nextValues.work_status)) {
                    nextValues.work_status = null;
                }
            }

            const nextAdjustments = {
                add: add.filter((c) => c !== code),
                remove: remove.filter((c) => c !== code),
            };

            skipNextDebounceKeyRef.current = JSON.stringify([
                nextValues.incident_type,
                nextValues.priors,
                nextValues.jail,
                nextValues.work_status,
                nextValues.needs_license_for_work,
            ]);

            setAdjustments(nextAdjustments);
            onLinkedSupplementToggle(code, checked);
            void runPreview(nextValues, nextAdjustments.add, nextAdjustments.remove);
            return;
        }

        const next = toggleManualSupplement({
            code,
            checked,
            estimate,
            add,
            remove,
        });
        setAdjustments(next);
        void runPreview(leadValues, next.add, next.remove);
    };

    const handleRecalculateClick = async () => {
        if (readOnly) return;
        if (mode === 'create' || !leadId) {
            await runPreview(leadValues, add, remove);
            return;
        }

        if (hasUnsavedFormChanges) {
            await runPreview(leadValues, add, remove);
            setFeedbackMessage(
                'Vista previa actualizada. Pulsa «Guardar cambios» para guardar el lead y consolidar el precio.'
            );
            return;
        }

        const seq = ++requestSeqRef.current;
        setIsCalculating(true);
        setErrorMessage(null);
        setFeedbackMessage(null);

        const res = await recalculateLeadPrice(leadId, add, remove);
        if (seq !== requestSeqRef.current) return;
        setIsCalculating(false);

        if (!res.ok) {
            setErrorMessage(res.error);
            return;
        }

        setEstimate(res.data);
        setStale(false);
        setAdjustments({
            add: Array.isArray(res.data.add) ? res.data.add : add,
            remove: Array.isArray(res.data.remove) ? res.data.remove : remove,
        });
        setFeedbackMessage('Precio recalculado y guardado');
        router.refresh();
    };

    const resolvedServiceSlug = useMemo(() => {
        return (
            mapIncidentTypeToServiceSlug(estimate?.service_slug) ||
            mapIncidentTypeToServiceSlug(leadValues.incident_type)
        );
    }, [estimate?.service_slug, leadValues.incident_type]);

    const applicableSupplements = useMemo(() => {
        if (!resolvedServiceSlug) return [];
        return supplementsCatalog.filter((sup) =>
            sup.serviceSlugs.includes(resolvedServiceSlug)
        );
    }, [supplementsCatalog, resolvedServiceSlug]);

    const lines = Array.isArray(estimate?.lines) ? estimate.lines : [];
    const quoteItems = Array.isArray(estimate?.quote_items) ? estimate.quote_items : [];
    const ignoredItems = Array.isArray(estimate?.ignored) ? estimate.ignored : [];
    const status = estimate?.status || (!leadValues.incident_type ? 'sin_servicio' : null);
    const showTotals =
        (status === 'ok' || status === 'requiere_presupuesto') &&
        estimate?.net !== null &&
        estimate?.net !== undefined &&
        estimate?.total !== null &&
        estimate?.total !== undefined;
    const validFromLabel = formatEstimateDateEs(estimate?.valid_from);
    const vatRateLabel = lines[0]?.vat_rate ? `${Number(lines[0].vat_rate)} %` : '21 %';
    const highlightRecalculate = stale || hasPendingAdjustments;

    return (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <Calculator className="w-4 h-4 text-indigo-600 shrink-0" />
                        <h2 className="text-base font-bold text-slate-900">
                            Precio orientativo
                        </h2>
                        {estimate?.service_name && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {estimate.service_name}
                            </span>
                        )}
                        {readOnly && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                Solo lectura
                            </span>
                        )}
                    </div>
                    {validFromLabel && (
                        <p className="text-xs text-slate-500">
                            Tarifas vigentes desde {validFromLabel}
                        </p>
                    )}
                </div>

                {!readOnly && (
                    <button
                        type="button"
                        onClick={() => void handleRecalculateClick()}
                        disabled={isCalculating}
                        className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                            highlightRecalculate
                                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm ring-2 ring-amber-200'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                    >
                        {isCalculating ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>Recalcular precio</span>
                    </button>
                )}
            </div>

            {/* Stale banner */}
            {!readOnly && stale && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                        Los datos del lead han cambiado: el precio puede estar desactualizado
                    </span>
                </div>
            )}

            {/* Pending manual changes notice (edit mode) */}
            {!readOnly && !stale && hasPendingAdjustments && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                    <AlertTriangle className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>
                        Vista previa con ajustes manuales sin guardar. Pulsa{' '}
                        <strong>Recalcular precio</strong> para guardarlos en el lead.
                    </span>
                </div>
            )}

            {/* Error & feedback */}
            {errorMessage && (
                <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800"
                >
                    {errorMessage}
                </div>
            )}
            {feedbackMessage && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{feedbackMessage}</span>
                </div>
            )}

            {/* Body */}
            {status === 'sin_servicio' || !estimate ? (
                <div className="py-6 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-sm text-slate-600">
                    Indica el tipo de asunto para calcular el precio
                </div>
            ) : status === 'sin_precio' ? (
                <div className="py-5 px-4 rounded-xl bg-amber-50/70 border border-amber-200 text-sm text-amber-900">
                    {estimate.message || 'Sin tarifa configurada para este servicio.'}
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Breakdown lines */}
                    {lines.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                                        <th className="py-2.5 px-3 font-semibold">Concepto</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">
                                            Sin IVA
                                        </th>
                                        <th className="py-2.5 px-3 font-semibold text-right">
                                            Con IVA
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {lines.map((line, idx) => (
                                        <tr key={`${line.kind}-${line.code || idx}`}>
                                            <td className="py-2.5 px-3">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="font-medium text-slate-900">
                                                        {line.name}
                                                    </span>
                                                    <span
                                                        title={line.reason || undefined}
                                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                                                            line.auto
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-help'
                                                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                                        }`}
                                                    >
                                                        {line.auto ? 'Automático' : 'Manual'}
                                                    </span>
                                                </div>
                                                {line.reason && (
                                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                                        {line.reason}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                                                {formatEstimateEur(line.amount)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right text-xs font-medium text-slate-500 whitespace-nowrap">
                                                {formatEstimateEur(line.total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Quote warning */}
                    {estimate.requires_quote && quoteItems.length > 0 && (
                        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>
                                Incluye{' '}
                                <strong>{quoteItems.map((q) => q.name).join(', ')}</strong>:
                                requiere presupuesto específico por escrito; el total no lo incluye.
                            </span>
                        </div>
                    )}

                    {/* Totals */}
                    {showTotals && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                            <div className="flex items-center justify-between text-base sm:text-lg font-extrabold text-slate-900">
                                <span>Total sin IVA:</span>
                                <span className="text-indigo-700">
                                    {formatEstimateEur(estimate.net)}
                                </span>
                            </div>
                            <div className="pt-2 border-t border-slate-200 space-y-1 text-xs text-slate-600">
                                <div className="flex items-center justify-between">
                                    <span>IVA ({vatRateLabel}):</span>
                                    <span className="font-medium">
                                        {formatEstimateEur(estimate.vat)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span>Total con IVA:</span>
                                    <span className="font-semibold text-slate-700">
                                        {formatEstimateEur(estimate.total)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Success fee (separate, never summed) */}
                    {estimate.success_fee && (
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 text-xs sm:text-sm text-emerald-950">
                            <p>
                                Bono de éxito (solo si conserva el carnet):{' '}
                                <span className="font-bold">
                                    {formatEstimateEur(estimate.success_fee.amount)} + IVA
                                </span>{' '}
                                <span className="text-xs font-normal text-emerald-800">
                                    (con IVA: {formatEstimateEur(estimate.success_fee.total)})
                                </span>
                            </p>
                            {estimate.success_fee.conditions && (
                                <p className="text-xs text-emerald-800 mt-0.5">
                                    {estimate.success_fee.conditions} (No se suma al total.)
                                </p>
                            )}
                        </div>
                    )}

                    {/* Ignored supplements */}
                    {ignoredItems.length > 0 && (
                        <div className="space-y-1 text-xs text-slate-500">
                            {ignoredItems.map((item) => (
                                <p key={item.code}>
                                    No aplica: {item.name} ({item.reason})
                                </p>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Manual adjustments checkboxes */}
            {!readOnly && applicableSupplements.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Ajustes manuales de suplementos
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {applicableSupplements.map((sup) => {
                            const checked = isSupplementCheckedSynced({
                                code: sup.code,
                                estimate,
                                leadValues,
                                add,
                                remove,
                                readOnly,
                            });
                            const isManualAdd = add.includes(sup.code);
                            const isManualRemove = remove.includes(sup.code);
                            return (
                                <label
                                    key={sup.code}
                                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                                        checked
                                            ? 'bg-indigo-50/60 border-indigo-200 text-slate-900'
                                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        disabled={isCalculating}
                                        onChange={(e) =>
                                            handleToggleSupplement(sup.code, e.target.checked)
                                        }
                                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="flex-1 min-w-0">
                                        <span className="font-semibold block leading-snug">
                                            {sup.name}
                                        </span>
                                        <span className="text-[11px] text-slate-500">
                                            {sup.pricingMode === 'quote' || sup.amount === null
                                                ? 'Presupuesto a medida'
                                                : `+${formatEstimateEur(sup.amount)} + IVA`}
                                            {isManualAdd ? ' · Manual' : ''}
                                            {isManualRemove ? ' · Excluido' : ''}
                                        </span>
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Fixed disclaimer */}
            <p className="text-[11px] leading-relaxed text-slate-500 pt-2 border-t border-slate-100">
                Precio orientativo. Honorarios sin IVA; se añade el 21 % de IVA. El precio final,
                su alcance y los suplementos se fijan en la hoja de encargo.
            </p>
        </section>
    );
}
