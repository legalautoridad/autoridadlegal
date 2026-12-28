'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    AlertTriangle,
    ChevronDown,
    Loader2,
    Save,
    ShieldAlert,
    User,
    Briefcase,
    ClipboardList,
    FileText,
    ExternalLink,
} from 'lucide-react';
import {
    INCIDENT_TYPE_OPTIONS,
    LEAD_CHANNEL_LABELS,
    MANUAL_LEAD_CHANNEL_OPTIONS,
    PHONE_COUNTRY_PREFIXES,
    WORK_STATUS_OPTIONS,
    type IncidentType,
    type ManualLeadChannel,
} from '@/lib/constants/leads';
import { editLeadSchema, manualLeadSchema } from '@/lib/leads/manual-lead-schema';
import { splitE164Phone } from '@/lib/leads/phone';
import { utcIsoToMadridDateTimeLocal } from '@/lib/leads/madrid-datetime';
import {
    checkDuplicateLead,
    createManualLead,
    updateLead,
    type DuplicateLeadMatch,
} from '@/lib/actions/manual-leads';
import { PriceEstimateCard } from '@/components/crm/PriceEstimateCard';
import {
    formatEstimateEur,
    isProfessionalWorkStatus,
    type ActiveLeadSupplement,
    type LinkedSupplementCode,
} from '@/lib/crm/pricing-estimate-helpers';
import type { LeadPriceEstimate } from '@/types/database.types';

export interface CourtOption {
    value: string;
    label: string;
}

export interface EditableLeadData {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    systemin: string | null;
    city: string | null;
    incident_type: string | null;
    incident_date_time: string | null;
    judicial_district: string | null;
    rate: string | null;
    has_citation: boolean | null;
    citation_date_time: string | null;
    jail: boolean | null;
    priors: boolean | null;
    priors_details: string | null;
    work_status: string | null;
    needs_license_for_work: boolean | null;
    dependents: string | null;
    income_data: string | null;
    concerns: string | null;
    internal_notes: string | null;
    contact_date_time: string | null;
    is_taken: boolean | null;
    calculated_price: number | null;
}

interface ManualLeadFormProps {
    courts: CourtOption[];
    mode?: 'create' | 'edit';
    initialLead?: EditableLeadData;
    supplementsCatalog?: ActiveLeadSupplement[];
    priceEstimateReadOnly?: boolean;
    initialPriceEstimate?: LeadPriceEstimate | null;
    initialPriceEstimateStale?: boolean;
    initialPriceEstimateAdd?: string[];
    initialPriceEstimateRemove?: string[];
}

function ToggleRow({
    id,
    label,
    checked,
    onChange,
    description,
}: {
    id: string;
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
    description?: string;
}) {
    return (
        <div className="flex items-center justify-between gap-3 py-2">
            <div>
                <label htmlFor={id} className="text-sm font-medium text-slate-800 cursor-pointer block">
                    {label}
                </label>
                {description && <p className="text-xs text-slate-500">{description}</p>}
            </div>
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                    checked ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
            >
                <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition duration-200 ${
                        checked ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
            </button>
        </div>
    );
}

export function ManualLeadForm({
    courts,
    mode = 'create',
    initialLead,
    supplementsCatalog = [],
    priceEstimateReadOnly = false,
    initialPriceEstimate = null,
    initialPriceEstimateStale = false,
    initialPriceEstimateAdd = [],
    initialPriceEstimateRemove = [],
}: ManualLeadFormProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const isEdit = mode === 'edit' && Boolean(initialLead);
    const isWhatsAppLead = isEdit && initialLead?.systemin === 'whatsapp';

    const initialPhoneParts = splitE164Phone(
        initialLead?.phone,
        PHONE_COUNTRY_PREFIXES.map((p) => p.value)
    );

    // 1. Contacto
    const [name, setName] = useState(initialLead?.name || '');
    const [phonePrefix, setPhonePrefix] = useState(initialPhoneParts.prefix);
    const [customPrefix, setCustomPrefix] = useState(initialPhoneParts.customPrefix);
    const [phone, setPhone] = useState(initialPhoneParts.localNumber);
    const [email, setEmail] = useState(initialLead?.email || '');
    const [systemin, setSystemin] = useState<string>(
        initialLead?.systemin || 'phone'
    );
    const [city, setCity] = useState(initialLead?.city || '');

    // 2. Caso
    const [incidentType, setIncidentType] = useState<IncidentType | ''>(
        (initialLead?.incident_type as IncidentType) || ''
    );
    const [incidentDateTime, setIncidentDateTime] = useState(
        utcIsoToMadridDateTimeLocal(initialLead?.incident_date_time)
    );
    const [judicialDistrict, setJudicialDistrict] = useState(
        initialLead?.judicial_district || ''
    );
    const [rate, setRate] = useState(initialLead?.rate || '');
    const [hasCitation, setHasCitation] = useState(Boolean(initialLead?.has_citation));
    const [citationDateTime, setCitationDateTime] = useState(
        utcIsoToMadridDateTimeLocal(initialLead?.citation_date_time)
    );
    const [jail, setJail] = useState(Boolean(initialLead?.jail));
    const [priors, setPriors] = useState(Boolean(initialLead?.priors));
    const [priorsDetails, setPriorsDetails] = useState(initialLead?.priors_details || '');

    // 3. Situación personal
    const [workStatus, setWorkStatus] = useState(initialLead?.work_status || '');
    const [needsLicenseForWork, setNeedsLicenseForWork] = useState(
        Boolean(initialLead?.needs_license_for_work) ||
            isProfessionalWorkStatus(initialLead?.work_status)
    );
    const [dependents, setDependents] = useState(initialLead?.dependents || '');
    const [incomeData, setIncomeData] = useState(initialLead?.income_data || '');
    const [concerns, setConcerns] = useState(initialLead?.concerns || '');

    // 4. Gestión interna
    const [internalNotes, setInternalNotes] = useState(initialLead?.internal_notes || '');
    const [contactDateTime, setContactDateTime] = useState(
        utcIsoToMadridDateTimeLocal(initialLead?.contact_date_time)
    );
    const [assignToMe, setAssignToMe] = useState(Boolean(initialLead?.is_taken));
    const [priceEstimateAdd, setPriceEstimateAdd] = useState<string[]>(initialPriceEstimateAdd);
    const [priceEstimateRemove, setPriceEstimateRemove] = useState<string[]>(
        initialPriceEstimateRemove
    );

    const clearAdjustmentCode = (code: LinkedSupplementCode) => {
        setPriceEstimateAdd((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : prev));
        setPriceEstimateRemove((prev) =>
            prev.includes(code) ? prev.filter((c) => c !== code) : prev
        );
    };

    const handleJailChange = (next: boolean) => {
        setJail(next);
        clearAdjustmentCode('asistencia_detenido');
    };

    const handlePriorsChange = (next: boolean) => {
        setPriors(next);
        clearAdjustmentCode('reincidencia');
    };

    const handleProfessionalToggle = (next: boolean) => {
        setNeedsLicenseForWork(next);
        if (next && !isProfessionalWorkStatus(workStatus)) {
            setWorkStatus('Conductor profesional');
        } else if (!next && isProfessionalWorkStatus(workStatus)) {
            setWorkStatus('');
        }
        clearAdjustmentCode('conductor_profesional');
    };

    const handleWorkStatusChange = (nextVal: string) => {
        setWorkStatus(nextVal);
        setNeedsLicenseForWork(isProfessionalWorkStatus(nextVal));
        clearAdjustmentCode('conductor_profesional');
    };

    const handleLinkedSupplementToggle = (code: LinkedSupplementCode, checked: boolean) => {
        if (code === 'reincidencia') {
            handlePriorsChange(checked);
        } else if (code === 'asistencia_detenido') {
            handleJailChange(checked);
        } else if (code === 'conductor_profesional') {
            handleProfessionalToggle(checked);
        }
    };

    const hasUnsavedPricingChanges =
        isEdit &&
        Boolean(initialLead) &&
        ((incidentType || null) !== (initialLead?.incident_type || null) ||
            priors !== Boolean(initialLead?.priors) ||
            jail !== Boolean(initialLead?.jail) ||
            (workStatus.trim() || null) !== (initialLead?.work_status?.trim() || null) ||
            needsLicenseForWork !== Boolean(initialLead?.needs_license_for_work));

    // Validation & duplicates
    const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [duplicates, setDuplicates] = useState<DuplicateLeadMatch[]>([]);
    const [duplicateSource, setDuplicateSource] = useState<'phone' | 'email' | null>(null);

    const buildFullPhone = (rawPhone: string): string | null => {
        const trimmed = rawPhone.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
            return trimmed;
        }
        const activePrefix =
            phonePrefix === 'custom'
                ? `+${customPrefix.replace(/\D/g, '')}`
                : phonePrefix;
        const digits = trimmed.replace(/\D/g, '');
        if (!digits) return null;
        return `${activePrefix}${digits}`;
    };

    const handleDuplicateCheck = async (source: 'phone' | 'email') => {
        const fullPhone = buildFullPhone(phone);
        const trimmedEmail = email.trim();

        if (source === 'phone' && !fullPhone) {
            if (duplicateSource === 'phone') {
                setDuplicates([]);
                setDuplicateSource(null);
            }
            return;
        }
        if (source === 'email' && !trimmedEmail) {
            if (duplicateSource === 'email') {
                setDuplicates([]);
                setDuplicateSource(null);
            }
            return;
        }

        try {
            const res = await checkDuplicateLead({
                phone: fullPhone,
                email: trimmedEmail || null,
                excludeId: initialLead?.id || null,
            });
            setDuplicates(res.matches);
            setDuplicateSource(res.matches.length > 0 ? source : null);
        } catch {
            // Non-blocking check
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        setFieldErrors({});

        const fullPhone = buildFullPhone(phone);

        const basePayload = {
            name,
            phone: fullPhone,
            email: email || null,
            city: city || null,
            incident_type: incidentType || null,
            incident_date_time: incidentDateTime || null,
            judicial_district: judicialDistrict || null,
            rate: rate || null,
            has_citation: hasCitation,
            citation_date_time: hasCitation ? citationDateTime || null : null,
            jail,
            priors,
            priors_details: priors ? priorsDetails || null : null,
            work_status: workStatus || null,
            needs_license_for_work: needsLicenseForWork,
            dependents: dependents || null,
            income_data: incomeData || null,
            concerns: concerns || null,
            internal_notes: internalNotes || null,
            contact_date_time: contactDateTime || null,
            assign_to_me: assignToMe,
            calculated_price: initialLead?.calculated_price ?? null,
            price_estimate_add: priceEstimateAdd,
            price_estimate_remove: priceEstimateRemove,
        };

        if (isEdit && initialLead) {
            const editPayload = {
                ...basePayload,
                systemin: (isWhatsAppLead ? 'whatsapp' : systemin) as 'whatsapp' | ManualLeadChannel,
            };

            const clientValidation = editLeadSchema.safeParse(editPayload);
            if (!clientValidation.success) {
                setFieldErrors(clientValidation.error.flatten().fieldErrors);
                setFormError('Revisa los campos marcados antes de guardar.');
                return;
            }

            startTransition(async () => {
                const result = await updateLead(initialLead.id, editPayload);
                if (!result.success) {
                    if (result.fieldErrors) {
                        setFieldErrors(result.fieldErrors);
                    }
                    setFormError(result.error || 'No se pudo actualizar el lead.');
                    return;
                }

                router.push('/admin/leads?updated=1');
                router.refresh();
            });
            return;
        }

        const createPayload = {
            ...basePayload,
            systemin: systemin as ManualLeadChannel,
        };

        const clientValidation = manualLeadSchema.safeParse(createPayload);
        if (!clientValidation.success) {
            setFieldErrors(clientValidation.error.flatten().fieldErrors);
            setFormError('Revisa los campos marcados antes de guardar.');
            return;
        }

        startTransition(async () => {
            const result = await createManualLead(createPayload);
            if (!result.success) {
                if (result.fieldErrors) {
                    setFieldErrors(result.fieldErrors);
                }
                setFormError(result.error || 'No se pudo guardar el lead.');
                return;
            }

            router.push('/admin/leads?created=1');
            router.refresh();
        });
    };

    const inputClass =
        'w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500';

    const labelClass = 'block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5';

    const errorFor = (field: string) =>
        fieldErrors[field]?.[0] ? (
            <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors[field][0]}</p>
        ) : null;

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-16">
            {formError && (
                <div
                    role="alert"
                    className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2.5"
                >
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                </div>
            )}

            {/* Duplicate warning (non-blocking) */}
            {duplicates.length > 0 && (
                <div
                    role="status"
                    className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm space-y-2.5"
                >
                    <div className="flex items-start gap-2.5 font-bold">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                            {duplicateSource === 'email'
                                ? 'Ya existe un lead con este email'
                                : 'Ya existe un lead con este teléfono'}
                        </span>
                    </div>
                    <ul className="space-y-1.5 pl-7 text-xs sm:text-sm">
                        {duplicates.map((dup) => (
                            <li
                                key={dup.id}
                                className="flex flex-wrap items-center justify-between gap-2 bg-white/80 px-3 py-2 rounded-lg border border-amber-200"
                            >
                                <div>
                                    <span className="font-semibold text-slate-900">
                                        {dup.name || 'Sin nombre'}
                                    </span>{' '}
                                    <span className="text-slate-500">
                                        · {LEAD_CHANNEL_LABELS[dup.systemin || 'other'] || dup.systemin || '—'} ·{' '}
                                        {new Date(dup.created_at).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                        })}
                                    </span>
                                </div>
                                <Link
                                    href={`/admin/leads?highlight=${dup.id}`}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
                                >
                                    <span>Ver lead</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-amber-800 pl-7">
                        Puedes continuar si se trata de un nuevo asunto o llamada.
                    </p>
                </div>
            )}

            {/* 1. CONTACTO */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <User className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-base font-bold text-slate-900">1. Contacto</h2>
                    <span className="text-xs text-slate-400 font-medium ml-auto">Obligatorio</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                        <label htmlFor="lead-name" className={labelClass}>
                            Nombre *
                        </label>
                        <input
                            id="lead-name"
                            name="name"
                            type="text"
                            required
                            autoComplete="name"
                            placeholder="Nombre y apellidos"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={inputClass}
                        />
                        {errorFor('name')}
                    </div>

                    <div>
                        <label htmlFor="lead-phone" className={labelClass}>
                            Teléfono *
                        </label>
                        <div className="flex gap-2">
                            <select
                                id="lead-phone-prefix"
                                aria-label="Prefijo internacional"
                                value={phonePrefix}
                                onChange={(e) => setPhonePrefix(e.target.value)}
                                className="min-h-[44px] w-[140px] shrink-0 px-2.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                {PHONE_COUNTRY_PREFIXES.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                            {phonePrefix === 'custom' && (
                                <input
                                    id="lead-phone-custom-prefix"
                                    aria-label="Prefijo personalizado"
                                    type="text"
                                    inputMode="tel"
                                    placeholder="+44"
                                    value={customPrefix}
                                    onChange={(e) => setCustomPrefix(e.target.value)}
                                    className="min-h-[44px] w-[72px] shrink-0 px-2.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            )}
                            <input
                                id="lead-phone"
                                name="phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                placeholder={phonePrefix === '+34' ? '600 11 22 33' : 'Número sin prefijo'}
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                onBlur={() => handleDuplicateCheck('phone')}
                                className={inputClass}
                            />
                        </div>
                        {errorFor('phone')}
                    </div>

                    <div>
                        <label htmlFor="lead-email" className={labelClass}>
                            Email
                        </label>
                        <input
                            id="lead-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            placeholder="cliente@ejemplo.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onBlur={() => handleDuplicateCheck('email')}
                            className={inputClass}
                        />
                        {errorFor('email')}
                    </div>

                    <div>
                        <label htmlFor="lead-channel" className={labelClass}>
                            Canal de entrada *
                        </label>
                        {isWhatsAppLead ? (
                            <input
                                id="lead-channel"
                                type="text"
                                readOnly
                                disabled
                                value="WhatsApp (automático)"
                                className={`${inputClass} bg-slate-100 text-slate-600 cursor-not-allowed`}
                            />
                        ) : (
                            <select
                                id="lead-channel"
                                name="systemin"
                                value={systemin}
                                onChange={(e) => setSystemin(e.target.value)}
                                className={inputClass}
                            >
                                {MANUAL_LEAD_CHANNEL_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        )}
                        {errorFor('systemin')}
                    </div>

                    <div>
                        <label htmlFor="lead-city" className={labelClass}>
                            Ciudad
                        </label>
                        <input
                            id="lead-city"
                            name="city"
                            type="text"
                            placeholder="Ej. L'Hospitalet de Llobregat"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            className={inputClass}
                        />
                        {errorFor('city')}
                    </div>
                </div>
            </section>

            {/* 2. CASO */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <ClipboardList className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-base font-bold text-slate-900">2. Caso</h2>
                </div>

                {jail && (
                    <div
                        role="alert"
                        className="p-3.5 rounded-xl bg-red-600 text-white text-sm font-bold flex items-center gap-2.5 shadow-sm"
                    >
                        <ShieldAlert className="w-5 h-5 shrink-0" />
                        <span>Urgente: guardia 24h</span>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="lead-incident-type" className={labelClass}>
                            Tipo de asunto
                        </label>
                        <select
                            id="lead-incident-type"
                            name="incident_type"
                            value={incidentType}
                            onChange={(e) => setIncidentType(e.target.value as IncidentType | '')}
                            className={inputClass}
                        >
                            <option value="">Sin especificar</option>
                            {INCIDENT_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        {errorFor('incident_type')}
                    </div>

                    <div>
                        <label htmlFor="lead-incident-date" className={labelClass}>
                            Fecha y hora del hecho
                        </label>
                        <input
                            id="lead-incident-date"
                            name="incident_date_time"
                            type="datetime-local"
                            value={incidentDateTime}
                            onChange={(e) => setIncidentDateTime(e.target.value)}
                            className={inputClass}
                        />
                        {errorFor('incident_date_time')}
                    </div>

                    <div>
                        <label htmlFor="lead-district" className={labelClass}>
                            Partido judicial
                        </label>
                        <select
                            id="lead-district"
                            name="judicial_district"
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
                        {errorFor('judicial_district')}
                    </div>

                    <div>
                        <label htmlFor="lead-rate" className={labelClass}>
                            Tasa / velocidad detectada
                        </label>
                        <input
                            id="lead-rate"
                            name="rate"
                            type="text"
                            placeholder="Ej. 0,65 mg/l o 180 km/h"
                            value={rate}
                            onChange={(e) => setRate(e.target.value)}
                            className={inputClass}
                        />
                        {errorFor('rate')}
                    </div>
                </div>

                <div className="divide-y divide-slate-100 pt-2">
                    <ToggleRow
                        id="lead-has-citation"
                        label="¿Tiene citación?"
                        checked={hasCitation}
                        onChange={setHasCitation}
                    />

                    {hasCitation && (
                        <div className="py-3">
                            <label htmlFor="lead-citation-date" className={labelClass}>
                                Fecha de citación
                            </label>
                            <input
                                id="lead-citation-date"
                                name="citation_date_time"
                                type="datetime-local"
                                value={citationDateTime}
                                onChange={(e) => setCitationDateTime(e.target.value)}
                                className={inputClass}
                            />
                            {errorFor('citation_date_time')}
                        </div>
                    )}

                    <ToggleRow
                        id="lead-jail"
                        label="¿Detenido / en calabozo?"
                        checked={jail}
                        onChange={handleJailChange}
                    />

                    <ToggleRow
                        id="lead-priors"
                        label="Antecedentes"
                        checked={priors}
                        onChange={handlePriorsChange}
                    />

                    {priors && (
                        <div className="py-3">
                            <label htmlFor="lead-priors-details" className={labelClass}>
                                Detalle antecedentes
                            </label>
                            <textarea
                                id="lead-priors-details"
                                name="priors_details"
                                rows={3}
                                placeholder="Detalles sobre condenas o antecedentes previos..."
                                value={priorsDetails}
                                onChange={(e) => setPriorsDetails(e.target.value)}
                                className={`${inputClass} min-h-[84px]`}
                            />
                            {errorFor('priors_details')}
                        </div>
                    )}

                    <ToggleRow
                        id="lead-needs-license"
                        label="¿Conductor profesional?"
                        description="Necesita el carnet para trabajar (permisos C, D, E, transporte, taxi, VTC, reparto)"
                        checked={needsLicenseForWork}
                        onChange={handleProfessionalToggle}
                    />
                </div>
            </section>

            {/* 3. SITUACIÓN PERSONAL (collapsible, optional) */}
            <details className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <summary className="flex items-center justify-between cursor-pointer list-none select-none">
                    <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-indigo-600" />
                        <span className="text-base font-bold text-slate-900">
                            3. Situación personal
                        </span>
                        <span className="text-xs text-slate-400 font-medium">(Opcional)</span>
                    </div>
                    <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="lead-work-status" className={labelClass}>
                                Situación laboral
                            </label>
                            <input
                                id="lead-work-status"
                                name="work_status"
                                type="text"
                                list="work-status-options"
                                placeholder="Ej. Camionero (carnet C), Autónomo..."
                                value={workStatus}
                                onChange={(e) => handleWorkStatusChange(e.target.value)}
                                className={inputClass}
                            />
                            <datalist id="work-status-options">
                                {WORK_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </datalist>
                        </div>

                        <div>
                            <label htmlFor="lead-dependents" className={labelClass}>
                                Personas a cargo
                            </label>
                            <input
                                id="lead-dependents"
                                name="dependents"
                                type="text"
                                placeholder="Ej. 2 hijos menores"
                                value={dependents}
                                onChange={(e) => setDependents(e.target.value)}
                                className={inputClass}
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label htmlFor="lead-income" className={labelClass}>
                                Ingresos / situación económica
                            </label>
                            <input
                                id="lead-income"
                                name="income_data"
                                type="text"
                                placeholder="Ej. 1.400 €/mes netos"
                                value={incomeData}
                                onChange={(e) => setIncomeData(e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="lead-concerns" className={labelClass}>
                            Qué le preocupa
                        </label>
                        <textarea
                            id="lead-concerns"
                            name="concerns"
                            rows={3}
                            placeholder="Principales preocupaciones del cliente..."
                            value={concerns}
                            onChange={(e) => setConcerns(e.target.value)}
                            className={`${inputClass} min-h-[84px]`}
                        />
                    </div>
                </div>
            </details>

            {/* 4. GESTIÓN INTERNA */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-base font-bold text-slate-900">4. Gestión interna</h2>
                </div>

                <div>
                    <label htmlFor="lead-internal-notes" className={labelClass}>
                        Notas de la llamada
                    </label>
                    <textarea
                        id="lead-internal-notes"
                        name="internal_notes"
                        rows={3}
                        placeholder="Notas internas (nunca visibles para el cliente)..."
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        className={`${inputClass} min-h-[84px]`}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="lead-contact-date" className={labelClass}>
                            Próximo contacto
                        </label>
                        <input
                            id="lead-contact-date"
                            name="contact_date_time"
                            type="datetime-local"
                            value={contactDateTime}
                            onChange={(e) => setContactDateTime(e.target.value)}
                            className={inputClass}
                        />
                        {errorFor('contact_date_time')}
                    </div>

                    {isEdit && initialLead?.calculated_price != null && (
                        <div className="flex flex-col justify-center p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Precio triaje WhatsApp
                            </span>
                            <span className="text-sm font-semibold text-slate-800 mt-0.5">
                                {formatEstimateEur(Number(initialLead.calculated_price))}
                            </span>
                        </div>
                    )}
                </div>

                {mode === 'create' && (
                    <label
                        htmlFor="lead-assign-to-me"
                        className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors"
                    >
                        <input
                            id="lead-assign-to-me"
                            name="assign_to_me"
                            type="checkbox"
                            checked={assignToMe}
                            onChange={(e) => setAssignToMe(e.target.checked)}
                            className="h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                            <span className="text-sm font-bold text-slate-900 block">Asignármelo</span>
                            <span className="text-xs text-slate-500">
                                Marca este lead como ya reclamado por tu usuario.
                            </span>
                        </div>
                    </label>
                )}
            </section>

            <PriceEstimateCard
                mode={isEdit ? 'edit' : 'create'}
                leadId={initialLead?.id}
                readOnly={priceEstimateReadOnly}
                leadValues={{
                    incident_type: incidentType || null,
                    priors,
                    jail,
                    work_status: workStatus || null,
                    needs_license_for_work: needsLicenseForWork,
                }}
                supplementsCatalog={supplementsCatalog}
                initialEstimate={initialPriceEstimate}
                initialStale={initialPriceEstimateStale}
                initialAdd={initialPriceEstimateAdd}
                initialRemove={initialPriceEstimateRemove}
                add={priceEstimateAdd}
                remove={priceEstimateRemove}
                hasUnsavedFormChanges={hasUnsavedPricingChanges}
                onAdjustmentsChange={(next) => {
                    setPriceEstimateAdd(next.add);
                    setPriceEstimateRemove(next.remove);
                }}
                onLinkedSupplementToggle={handleLinkedSupplementToggle}
            />

            {/* Submit Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <Link
                    href="/admin/leads"
                    className="min-h-[48px] px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm text-center hover:bg-slate-50 transition-colors inline-flex items-center justify-center"
                >
                    Cancelar
                </Link>
                <button
                    type="submit"
                    disabled={isPending}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                    {isPending ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Guardando...</span>
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4" />
                            <span>
                                {duplicates.length > 0
                                    ? 'Crear igualmente'
                                    : isEdit
                                      ? 'Guardar cambios'
                                      : 'Guardar lead'}
                            </span>
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}
