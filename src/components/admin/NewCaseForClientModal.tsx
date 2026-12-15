'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2, Plus, ShieldAlert, X } from 'lucide-react';
import {
    INCIDENT_TYPE_OPTIONS,
    type IncidentType,
} from '@/lib/constants/leads';
import { openCaseForClientSchema } from '@/lib/leads/new-case-schema';
import { openCaseForClientAction } from '@/lib/actions/crm-lifecycle';
import type { CourtOption } from '@/components/admin/ManualLeadForm';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';

interface NewCaseForClientModalProps {
    clientId: string;
    clientName: string;
    courts: CourtOption[];
    isAdmin: boolean;
    currentUserId: string;
    activeLawyers: ActiveLawyerOption[];
}

export function NewCaseForClientModal({
    clientId,
    clientName,
    courts,
    isAdmin,
    currentUserId,
    activeLawyers,
}: NewCaseForClientModalProps) {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    const [incidentType, setIncidentType] = useState<IncidentType | ''>('');
    const [incidentDateTime, setIncidentDateTime] = useState('');
    const [judicialDistrict, setJudicialDistrict] = useState('');
    const [rate, setRate] = useState('');
    const [hasCitation, setHasCitation] = useState(false);
    const [citationDateTime, setCitationDateTime] = useState('');
    const [jail, setJail] = useState(false);
    const [concerns, setConcerns] = useState('');
    const [notes, setNotes] = useState('');
    const [assignedLawyerId, setAssignedLawyerId] = useState(currentUserId);

    const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setFieldErrors({});

        const payload = {
            client_id: clientId,
            incident_type: incidentType as IncidentType,
            incident_date_time: incidentDateTime || null,
            judicial_district: judicialDistrict || null,
            rate: rate || null,
            has_citation: hasCitation,
            citation_date_time: hasCitation ? citationDateTime || null : null,
            jail,
            concerns: concerns || null,
            notes: notes || null,
            assigned_lawyer_id: isAdmin ? assignedLawyerId || null : null,
        };

        const validation = openCaseForClientSchema.safeParse(payload);
        if (!validation.success) {
            setFieldErrors(validation.error.flatten().fieldErrors);
            setFormError('Revisa los campos marcados antes de guardar.');
            return;
        }

        startTransition(async () => {
            const res = await openCaseForClientAction(payload);
            if (!res.success || !res.caseId) {
                if (res.fieldErrors) setFieldErrors(res.fieldErrors);
                setFormError(res.error || 'No se pudo crear el caso.');
                return;
            }
            setIsOpen(false);
            router.push(
                `/admin/cases/${res.caseId}?createdFor=${encodeURIComponent(clientName)}`
            );
            router.refresh();
        });
    };

    const inputClass =
        'w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500';
    const labelClass =
        'block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5';

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setFormError(null);
                    setFieldErrors({});
                    setIsOpen(true);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
                <Plus className="w-4 h-4" />
                <span>Nuevo caso</span>
            </button>

            {isOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="new-case-client-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
                >
                    <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 my-8 space-y-5 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h2
                                    id="new-case-client-title"
                                    className="text-lg font-bold text-slate-900"
                                >
                                    Nuevo caso para {clientName}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Este caso quedará vinculado directamente a la ficha del cliente.
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setIsOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {formError && (
                            <div
                                role="alert"
                                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center gap-2"
                            >
                                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                                <span>{formError}</span>
                            </div>
                        )}

                        {jail && (
                            <div
                                role="alert"
                                className="p-3 rounded-xl bg-red-600 text-white text-sm font-bold flex items-center gap-2"
                            >
                                <ShieldAlert className="w-4 h-4 shrink-0" />
                                <span>Urgente: guardia 24h</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} noValidate className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="case-incident-type" className={labelClass}>
                                        Tipo de asunto *
                                    </label>
                                    <select
                                        id="case-incident-type"
                                        required
                                        value={incidentType}
                                        onChange={(e) =>
                                            setIncidentType(e.target.value as IncidentType | '')
                                        }
                                        className={inputClass}
                                    >
                                        <option value="">Selecciona un asunto...</option>
                                        {INCIDENT_TYPE_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    {fieldErrors.incident_type?.[0] && (
                                        <p className="mt-1 text-xs font-medium text-red-600">
                                            {fieldErrors.incident_type[0]}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="case-incident-date" className={labelClass}>
                                        Fecha y hora del hecho (Madrid)
                                    </label>
                                    <input
                                        id="case-incident-date"
                                        type="datetime-local"
                                        value={incidentDateTime}
                                        onChange={(e) => setIncidentDateTime(e.target.value)}
                                        className={inputClass}
                                    />
                                    {fieldErrors.incident_date_time?.[0] && (
                                        <p className="mt-1 text-xs font-medium text-red-600">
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
                                        onChange={(e) => setJudicialDistrict(e.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="">No lo sé</option>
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
                                        placeholder="Ej. 0,65 mg/l o 180 km/h"
                                        value={rate}
                                        onChange={(e) => setRate(e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={hasCitation}
                                        onChange={(e) => setHasCitation(e.target.checked)}
                                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                                    />
                                    <span className="text-sm font-medium text-slate-800">
                                        ¿Tiene citación?
                                    </span>
                                </label>

                                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={jail}
                                        onChange={(e) => setJail(e.target.checked)}
                                        className="h-4 w-4 rounded border-slate-300 text-red-600"
                                    />
                                    <span className="text-sm font-medium text-slate-800">
                                        ¿Detenido?
                                    </span>
                                </label>
                            </div>

                            {hasCitation && (
                                <div>
                                    <label htmlFor="case-citation-date" className={labelClass}>
                                        Fecha de citación (Madrid)
                                    </label>
                                    <input
                                        id="case-citation-date"
                                        type="datetime-local"
                                        value={citationDateTime}
                                        onChange={(e) => setCitationDateTime(e.target.value)}
                                        className={inputClass}
                                    />
                                    {fieldErrors.citation_date_time?.[0] && (
                                        <p className="mt-1 text-xs font-medium text-red-600">
                                            {fieldErrors.citation_date_time[0]}
                                        </p>
                                    )}
                                </div>
                            )}

                            {isAdmin && activeLawyers.length > 0 && (
                                <div>
                                    <label htmlFor="case-assigned-lawyer" className={labelClass}>
                                        Asignar a
                                    </label>
                                    <select
                                        id="case-assigned-lawyer"
                                        value={assignedLawyerId}
                                        onChange={(e) => setAssignedLawyerId(e.target.value)}
                                        className={inputClass}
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
                                </div>
                            )}

                            <div>
                                <label htmlFor="case-concerns" className={labelClass}>
                                    Qué le preocupa
                                </label>
                                <textarea
                                    id="case-concerns"
                                    rows={2}
                                    value={concerns}
                                    onChange={(e) => setConcerns(e.target.value)}
                                    placeholder="Principales preocupaciones del cliente..."
                                    className={`${inputClass} min-h-[70px]`}
                                />
                            </div>

                            <div>
                                <label htmlFor="case-notes" className={labelClass}>
                                    Notas
                                </label>
                                <textarea
                                    id="case-notes"
                                    rows={3}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Notas internas del asunto..."
                                    className={`${inputClass} min-h-[84px]`}
                                />
                            </div>

                            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setIsOpen(false)}
                                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending}
                                    className="min-h-[44px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <span>Crear caso</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
