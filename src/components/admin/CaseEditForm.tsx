'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    CheckCircle2,
    FileText,
    Loader2,
    Lock,
    Save,
    ShieldAlert,
} from 'lucide-react';
import type { CaseRow } from '@/types/database.types';
import {
    INCIDENT_TYPE_OPTIONS,
    WORK_STATUS_OPTIONS,
    type IncidentType,
} from '@/lib/constants/leads';
import { isTerminalCaseStatus } from '@/lib/crm/case-constants';
import { updateCaseSchema } from '@/lib/crm/case-schemas';
import { updateCase } from '@/lib/crm/case-actions';
import { utcIsoToMadridDateTimeLocal } from '@/lib/leads/madrid-datetime';
import type { CourtOption } from '@/components/admin/ManualLeadForm';

interface CaseEditFormProps {
    caseRow: CaseRow;
    courts: CourtOption[];
}

export function CaseEditForm({ caseRow, courts }: CaseEditFormProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const isLocked = isTerminalCaseStatus(caseRow.status);

    const [incidentType, setIncidentType] = useState(
        caseRow.incident_type || 'alcoholemia'
    );
    const [incidentDateTime, setIncidentDateTime] = useState(
        utcIsoToMadridDateTimeLocal(caseRow.incident_date_time)
    );
    const [judicialDistrict, setJudicialDistrict] = useState(
        caseRow.judicial_district || ''
    );
    const [rate, setRate] = useState(caseRow.rate || '');
    const [hasCitation, setHasCitation] = useState(Boolean(caseRow.has_citation));
    const [citationDateTime, setCitationDateTime] = useState(
        utcIsoToMadridDateTimeLocal(caseRow.citation_date_time)
    );
    const [jail, setJail] = useState(Boolean(caseRow.jail));
    const [priors, setPriors] = useState(Boolean(caseRow.priors));
    const [priorsDetails, setPriorsDetails] = useState(
        caseRow.priors_details || ''
    );
    const [concerns, setConcerns] = useState(caseRow.concerns || '');
    const [workStatus, setWorkStatus] = useState(caseRow.work_status || '');
    const [needsLicenseForWork, setNeedsLicenseForWork] = useState(
        Boolean(caseRow.needs_license_for_work)
    );
    const [dependents, setDependents] = useState(caseRow.dependents || '');
    const [incomeData, setIncomeData] = useState(caseRow.income_data || '');
    const [notes, setNotes] = useState(caseRow.notes || '');
    const [observations, setObservations] = useState(caseRow.observations || '');

    const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
    const [toast, setToast] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked) return;

        setToast(null);
        setFieldErrors({});

        const payload = {
            incident_type: incidentType as IncidentType,
            incident_date_time: incidentDateTime || null,
            judicial_district: judicialDistrict || null,
            rate: rate || null,
            has_citation: hasCitation,
            citation_date_time: hasCitation ? citationDateTime || null : null,
            jail,
            priors,
            priors_details: priors ? priorsDetails || null : null,
            concerns: concerns || null,
            work_status: workStatus || null,
            needs_license_for_work: needsLicenseForWork,
            dependents: dependents || null,
            income_data: incomeData || null,
            notes: notes || null,
            observations: observations || null,
        };

        const parsed = updateCaseSchema.safeParse(payload);
        if (!parsed.success) {
            setFieldErrors(parsed.error.flatten().fieldErrors);
            setToast({
                type: 'error',
                text: 'Revisa los campos marcados antes de guardar.',
            });
            return;
        }

        startTransition(async () => {
            const res = await updateCase(caseRow.id, payload);
            if (!res.ok) {
                if (res.fieldErrors) setFieldErrors(res.fieldErrors);
                setToast({ type: 'error', text: res.error });
                return;
            }
            setToast({
                type: 'success',
                text: 'Cambios del caso guardados correctamente.',
            });
            router.refresh();
        });
    };

    const hasKnownDistrict =
        !judicialDistrict || courts.some((c) => c.value === judicialDistrict);
    const hasKnownWorkStatus =
        !workStatus || WORK_STATUS_OPTIONS.some((w) => w.value === workStatus);

    const inputClass =
        'w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed';
    const labelClass =
        'block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5';

    return (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-base font-bold text-slate-900">
                        Datos del caso
                    </h2>
                </div>
                {isLocked && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
                        <Lock className="w-3.5 h-3.5" />
                        Solo lectura
                    </span>
                )}
            </div>

            {isLocked && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm flex items-start gap-2">
                    <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>
                        Este caso está cerrado o cancelado y no se puede editar hasta que
                        un administrador lo reabra.
                    </span>
                </div>
            )}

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

            <form onSubmit={handleSubmit} className="space-y-5">
                {jail && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm font-bold flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                        <span>Urgente: guardia 24h (persona detenida / calabozo)</span>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="case-incident-type" className={labelClass}>
                            Tipo de asunto *
                        </label>
                        <select
                            id="case-incident-type"
                            value={incidentType}
                            disabled={isLocked || isPending}
                            onChange={(e) => setIncidentType(e.target.value)}
                            className={inputClass}
                        >
                            {INCIDENT_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        {fieldErrors.incident_type?.[0] && (
                            <p className="mt-1 text-xs text-red-600">
                                {fieldErrors.incident_type[0]}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="case-incident-dt" className={labelClass}>
                            Fecha y hora del hecho (Madrid)
                        </label>
                        <input
                            id="case-incident-dt"
                            type="datetime-local"
                            value={incidentDateTime}
                            disabled={isLocked || isPending}
                            onChange={(e) => setIncidentDateTime(e.target.value)}
                            className={inputClass}
                        />
                        {fieldErrors.incident_date_time?.[0] && (
                            <p className="mt-1 text-xs text-red-600">
                                {fieldErrors.incident_date_time[0]}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="case-district" className={labelClass}>
                            Partido judicial
                        </label>
                        <select
                            id="case-district"
                            value={judicialDistrict}
                            disabled={isLocked || isPending}
                            onChange={(e) => setJudicialDistrict(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">No especificado</option>
                            {!hasKnownDistrict && (
                                <option value={judicialDistrict}>{judicialDistrict}</option>
                            )}
                            {courts.map((c) => (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="case-rate" className={labelClass}>
                            Tasa / velocidad
                        </label>
                        <input
                            id="case-rate"
                            type="text"
                            value={rate}
                            disabled={isLocked || isPending}
                            onChange={(e) => setRate(e.target.value)}
                            placeholder="Ej. 0,65 mg/l o 185 km/h"
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Boolean toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={hasCitation}
                            disabled={isLocked || isPending}
                            onChange={(e) => setHasCitation(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>¿Tiene citación?</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={jail}
                            disabled={isLocked || isPending}
                            onChange={(e) => setJail(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                        />
                        <span>¿Detenido / calabozo?</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={priors}
                            disabled={isLocked || isPending}
                            onChange={(e) => setPriors(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>¿Antecedentes?</span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={needsLicenseForWork}
                            disabled={isLocked || isPending}
                            onChange={(e) => setNeedsLicenseForWork(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>¿Carné para trabajar?</span>
                    </label>
                </div>

                {hasCitation && (
                    <div className="sm:w-1/2">
                        <label htmlFor="case-citation-dt" className={labelClass}>
                            Fecha y hora de citación (Madrid)
                        </label>
                        <input
                            id="case-citation-dt"
                            type="datetime-local"
                            value={citationDateTime}
                            disabled={isLocked || isPending}
                            onChange={(e) => setCitationDateTime(e.target.value)}
                            className={inputClass}
                        />
                        {fieldErrors.citation_date_time?.[0] && (
                            <p className="mt-1 text-xs text-red-600">
                                {fieldErrors.citation_date_time[0]}
                            </p>
                        )}
                    </div>
                )}

                {priors && (
                    <div>
                        <label htmlFor="case-priors-details" className={labelClass}>
                            Detalle de antecedentes
                        </label>
                        <textarea
                            id="case-priors-details"
                            rows={2}
                            value={priorsDetails}
                            disabled={isLocked || isPending}
                            onChange={(e) => setPriorsDetails(e.target.value)}
                            placeholder="Condenas previas, fechas, juzgado..."
                            className={inputClass}
                        />
                    </div>
                )}

                {/* Personal situation */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                    <div>
                        <label htmlFor="case-work-status" className={labelClass}>
                            Situación laboral
                        </label>
                        <select
                            id="case-work-status"
                            value={workStatus}
                            disabled={isLocked || isPending}
                            onChange={(e) => setWorkStatus(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">Sin especificar</option>
                            {!hasKnownWorkStatus && (
                                <option value={workStatus}>{workStatus}</option>
                            )}
                            {WORK_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="case-dependents" className={labelClass}>
                            Personas a cargo
                        </label>
                        <input
                            id="case-dependents"
                            type="text"
                            value={dependents}
                            disabled={isLocked || isPending}
                            onChange={(e) => setDependents(e.target.value)}
                            placeholder="Ej. 2 hijos menores"
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label htmlFor="case-income" className={labelClass}>
                            Ingresos
                        </label>
                        <input
                            id="case-income"
                            type="text"
                            value={incomeData}
                            disabled={isLocked || isPending}
                            onChange={(e) => setIncomeData(e.target.value)}
                            placeholder="Ej. 1.400 €/mes"
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Textareas */}
                <div className="space-y-4">
                    <div>
                        <label htmlFor="case-concerns" className={labelClass}>
                            Qué le preocupa
                        </label>
                        <textarea
                            id="case-concerns"
                            rows={2}
                            value={concerns}
                            disabled={isLocked || isPending}
                            onChange={(e) => setConcerns(e.target.value)}
                            className={inputClass}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="case-notes" className={labelClass}>
                                Notas internas
                            </label>
                            <textarea
                                id="case-notes"
                                rows={3}
                                value={notes}
                                disabled={isLocked || isPending}
                                onChange={(e) => setNotes(e.target.value)}
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label htmlFor="case-observations" className={labelClass}>
                                Observaciones procesales
                            </label>
                            <textarea
                                id="case-observations"
                                rows={3}
                                value={observations}
                                disabled={isLocked || isPending}
                                onChange={(e) => setObservations(e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {!isLocked && (
                    <div className="flex justify-end pt-2 border-t border-slate-100">
                        <button
                            type="submit"
                            disabled={isPending}
                            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            {isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )}
                            <span>Guardar cambios</span>
                        </button>
                    </div>
                )}
            </form>
        </section>
    );
}
