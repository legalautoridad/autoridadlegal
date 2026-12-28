import { z } from 'zod';
import type { LeadPriceEstimate } from '@/types/database.types';
import type { PostgresLikeError } from '@/lib/leads/pg-errors';

export interface ActiveLeadSupplement {
    code: string;
    name: string;
    description: string | null;
    pricingMode: 'fixed' | 'quote';
    amount: number | null;
    vatRate: number;
    sortOrder: number;
    serviceSlugs: string[];
}

export interface LeadPriceInputValues {
    incident_type: string | null;
    priors: boolean;
    jail: boolean;
    work_status: string | null;
    needs_license_for_work: boolean;
}

export const previewLeadPriceSchema = z.object({
    incident_type: z
        .string()
        .trim()
        .nullable()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : null)),
    priors: z.boolean().default(false),
    jail: z.boolean().default(false),
    work_status: z
        .string()
        .trim()
        .nullable()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : null)),
    needs_license_for_work: z.boolean().default(false),
    add: z.array(z.string().trim().min(1)).default([]),
    remove: z.array(z.string().trim().min(1)).default([]),
});

export type PreviewLeadPriceInput = z.input<typeof previewLeadPriceSchema>;

export const recalculateLeadPriceSchema = z.object({
    leadId: z.string().uuid('ID de lead no válido'),
    add: z.array(z.string().trim().min(1)).nullable().optional(),
    remove: z.array(z.string().trim().min(1)).nullable().optional(),
});

const ESTIMATE_EUR_FORMATTER = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
});

export function formatEstimateEur(amount: number | null | undefined): string {
    if (amount === null || amount === undefined || !Number.isFinite(amount)) {
        return '—';
    }
    return ESTIMATE_EUR_FORMATTER.format(amount);
}

export function formatEstimateDateEs(isoDate: string | null | undefined): string {
    if (!isoDate) return '';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
    if (!match) return isoDate;
    return `${match[3]}/${match[2]}/${match[1]}`;
}

export function mapPricingEstimateError(error: PostgresLikeError | null | undefined): string {
    const code = error?.code || '';
    if (code === '42501') return 'No tienes permiso';
    if (code === 'P0002') return 'No encontrado';
    return 'No se pudo calcular el precio orientativo.';
}

export function mapIncidentTypeToServiceSlug(incidentType: string | null | undefined): string | null {
    if (!incidentType) return null;
    const lower = incidentType.trim().toLowerCase();
    const underscore = lower.replace(/-/g, '_');

    if (
        underscore === 'multa_puntos' ||
        underscore === 'multas' ||
        underscore === 'multa' ||
        underscore === 'puntos' ||
        underscore === 'defensa_puntos_carnet'
    ) {
        return 'defensa-puntos-carnet';
    }
    if (underscore === 'sin_carnet' || underscore === 'sin_carne') {
        return 'sin-carnet';
    }
    if (lower === 'profesional' || lower === 'profesionales') {
        return 'profesionales';
    }
    if (lower === 'alcoholemia' || lower === 'drogas' || lower === 'velocidad') {
        return lower;
    }
    return null;
}

export function isSupplementCheckedInEstimate(
    code: string,
    estimate: LeadPriceEstimate | null | undefined
): boolean {
    if (!estimate) return false;
    const inLines =
        Array.isArray(estimate.lines) &&
        estimate.lines.some((line) => line.kind === 'supplement' && line.code === code);
    const inQuotes =
        Array.isArray(estimate.quote_items) &&
        estimate.quote_items.some((item) => item.code === code);
    return inLines || inQuotes;
}

function isSupplementAutoApplied(
    code: string,
    estimate: LeadPriceEstimate | null | undefined
): boolean {
    if (!estimate) return false;
    const autoLine =
        Array.isArray(estimate.lines) &&
        estimate.lines.some(
            (line) => line.kind === 'supplement' && line.code === code && line.auto
        );
    const autoQuote =
        Array.isArray(estimate.quote_items) &&
        estimate.quote_items.some((item) => item.code === code && item.auto);
    return autoLine || autoQuote;
}

export function toggleManualSupplement(params: {
    code: string;
    checked: boolean;
    estimate: LeadPriceEstimate | null | undefined;
    add: string[];
    remove: string[];
}): { add: string[]; remove: string[] } {
    const { code, checked, estimate } = params;
    const addSet = new Set(params.add);
    const removeSet = new Set(params.remove);

    if (checked) {
        if (removeSet.has(code)) {
            removeSet.delete(code);
        } else {
            addSet.add(code);
            removeSet.delete(code);
        }
    } else if (addSet.has(code)) {
        addSet.delete(code);
    } else if (isSupplementAutoApplied(code, estimate)) {
        removeSet.add(code);
        addSet.delete(code);
    } else {
        removeSet.add(code);
        addSet.delete(code);
    }

    return {
        add: Array.from(addSet),
        remove: Array.from(removeSet),
    };
}

export const LINKED_SUPPLEMENT_CODES = [
    'reincidencia',
    'asistencia_detenido',
    'conductor_profesional',
] as const;

export type LinkedSupplementCode = (typeof LINKED_SUPPLEMENT_CODES)[number];

export function isLinkedSupplementCode(code: string): code is LinkedSupplementCode {
    return (LINKED_SUPPLEMENT_CODES as readonly string[]).includes(code);
}

export function isProfessionalWorkStatus(workStatus: string | null | undefined): boolean {
    if (!workStatus) return false;
    const normalized = workStatus
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
    if (!normalized) return false;

    return /(profesional|camion|transport|taxi|vtc|autobus|chofer|repartid|tacografo|\bcap\b|(?:permiso|carnet?)\s*[cde]\b)/.test(
        normalized
    );
}

export function isSupplementCheckedSynced(params: {
    code: string;
    estimate: LeadPriceEstimate | null | undefined;
    leadValues: LeadPriceInputValues;
    add: string[];
    remove: string[];
    readOnly?: boolean;
}): boolean {
    const { code, estimate, leadValues, add, remove, readOnly } = params;
    if (readOnly) {
        return isSupplementCheckedInEstimate(code, estimate);
    }

    if (code === 'reincidencia') {
        return add.includes('reincidencia') || (leadValues.priors && !remove.includes('reincidencia'));
    }
    if (code === 'asistencia_detenido') {
        return (
            add.includes('asistencia_detenido') ||
            (leadValues.jail && !remove.includes('asistencia_detenido'))
        );
    }
    if (code === 'conductor_profesional') {
        const isPro =
            leadValues.needs_license_for_work || isProfessionalWorkStatus(leadValues.work_status);
        return (
            add.includes('conductor_profesional') ||
            (isPro && !remove.includes('conductor_profesional'))
        );
    }

    return add.includes(code) || isSupplementCheckedInEstimate(code, estimate);
}

export function normalizeStringArray(arr: string[] | null | undefined): string[] {
    if (!Array.isArray(arr)) return [];
    return Array.from(new Set(arr.filter((v): v is string => typeof v === 'string' && v.trim().length > 0))).sort();
}

export function sameStringSet(a: string[], b: string[]): boolean {
    const na = normalizeStringArray(a);
    const nb = normalizeStringArray(b);
    if (na.length !== nb.length) return false;
    return na.every((val, idx) => val === nb[idx]);
}
