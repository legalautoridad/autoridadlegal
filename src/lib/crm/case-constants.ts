import type {
    CancelReasonCode,
    CaseEventType,
    CaseStatusCode,
    CloseOutcomeCode,
} from '@/types/database.types';
import {
    mapPostgresError,
    type PostgresLikeError,
} from '@/lib/leads/pg-errors';

export const CASE_STATUS_VALUES = [
    'PENDING',
    'OPEN',
    'IN_PROGRESS',
    'CLOSED',
    'CANCELLED',
] as const;

export const ACTIVE_CASE_STATUS_VALUES = [
    'PENDING',
    'OPEN',
    'IN_PROGRESS',
] as const;

export const TERMINAL_CASE_STATUS_VALUES = ['CLOSED', 'CANCELLED'] as const;

export type ActiveCaseStatus = (typeof ACTIVE_CASE_STATUS_VALUES)[number];

export interface CaseStatusMeta {
    value: CaseStatusCode;
    label: string;
    badgeClass: string;
    dotClass: string;
    isTerminal: boolean;
}

export const CASE_STATUS: Record<CaseStatusCode, CaseStatusMeta> = {
    PENDING: {
        value: 'PENDING',
        label: 'Pendiente',
        badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
        dotClass: 'bg-amber-500',
        isTerminal: false,
    },
    OPEN: {
        value: 'OPEN',
        label: 'Abierto',
        badgeClass: 'bg-sky-50 text-sky-700 border border-sky-200',
        dotClass: 'bg-sky-500',
        isTerminal: false,
    },
    IN_PROGRESS: {
        value: 'IN_PROGRESS',
        label: 'En curso',
        badgeClass: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
        dotClass: 'bg-indigo-500',
        isTerminal: false,
    },
    CLOSED: {
        value: 'CLOSED',
        label: 'Cerrado',
        badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        dotClass: 'bg-emerald-500',
        isTerminal: true,
    },
    CANCELLED: {
        value: 'CANCELLED',
        label: 'Cancelado',
        badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200',
        dotClass: 'bg-slate-400',
        isTerminal: true,
    },
};

export const CASE_STATUS_OPTIONS = CASE_STATUS_VALUES.map(
    (value) => CASE_STATUS[value]
);

export const ACTIVE_CASE_STATUS_OPTIONS = ACTIVE_CASE_STATUS_VALUES.map(
    (value) => CASE_STATUS[value]
);

export function isTerminalCaseStatus(
    status: string | null | undefined
): boolean {
    return status === 'CLOSED' || status === 'CANCELLED';
}

export function getCaseStatusMeta(
    status: string | null | undefined
): CaseStatusMeta {
    if (status && status in CASE_STATUS) {
        return CASE_STATUS[status as CaseStatusCode];
    }
    return {
        value: 'OPEN',
        label: status || 'Abierto',
        badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
        dotClass: 'bg-slate-400',
        isTerminal: false,
    };
}

export const CLOSE_OUTCOME_VALUES = [
    'absolucion',
    'archivo',
    'conformidad',
    'condena_reducida',
    'condena',
    'multa_anulada',
    'multa_reducida',
    'multa_confirmada',
    'otro',
] as const;

export const CLOSE_OUTCOMES: Record<CloseOutcomeCode, string> = {
    absolucion: 'Absolución',
    archivo: 'Archivo/sobreseimiento',
    conformidad: 'Conformidad',
    condena_reducida: 'Condena reducida',
    condena: 'Condena',
    multa_anulada: 'Multa anulada',
    multa_reducida: 'Multa reducida',
    multa_confirmada: 'Multa confirmada',
    otro: 'Otro',
};

export const CLOSE_OUTCOME_OPTIONS: { value: CloseOutcomeCode; label: string }[] =
    CLOSE_OUTCOME_VALUES.map((value) => ({
        value,
        label: CLOSE_OUTCOMES[value],
    }));

export const CANCEL_REASON_VALUES = [
    'cliente_desiste',
    'impago',
    'ilocalizable',
    'otro_abogado',
    'conflicto_interes',
    'duplicado',
    'error',
    'otro',
] as const;

export const CANCEL_REASONS: Record<CancelReasonCode, string> = {
    cliente_desiste: 'El cliente desiste',
    impago: 'Impago',
    ilocalizable: 'Ilocalizable',
    otro_abogado: 'Se va con otro abogado',
    conflicto_interes: 'Conflicto de interés',
    duplicado: 'Duplicado',
    error: 'Creado por error',
    otro: 'Otro',
};

export const CANCEL_REASON_OPTIONS: { value: CancelReasonCode; label: string }[] =
    CANCEL_REASON_VALUES.map((value) => ({
        value,
        label: CANCEL_REASONS[value],
    }));

export const CASE_EVENT_LABELS: Record<CaseEventType, string> = {
    created: 'Caso creado',
    status_changed: 'Cambio de estado',
    closed: 'Caso cerrado',
    cancelled: 'Caso cancelado',
    reopened: 'Caso reabierto',
    assigned: 'Abogado asignado',
    edited: 'Datos editados',
};

export const CASE_FIELD_LABELS: Record<string, string> = {
    incident_type: 'Tipo de asunto',
    incident_date_time: 'Fecha del hecho',
    judicial_district: 'Partido judicial',
    rate: 'Tasa / velocidad',
    rate_detected: 'Tasa detectada',
    has_citation: 'Citación',
    citation_date_time: 'Fecha de citación',
    jail: 'Detenido / calabozo',
    priors: 'Antecedentes',
    priors_details: 'Detalle de antecedentes',
    concerns: 'Qué le preocupa',
    work_status: 'Situación laboral',
    needs_license_for_work: 'Necesita carné para trabajar',
    dependents: 'Personas a cargo',
    income_data: 'Ingresos',
    notes: 'Notas',
    observations: 'Observaciones',
};

export const CASE_PG_ERROR_MESSAGES: Record<string, string> = {
    '42501': 'No tienes permiso',
    P0002: 'No encontrado',
    '23502': 'Faltan datos obligatorios',
    '22023': 'Acción no válida en este estado',
    '23514': 'Datos no válidos',
};

export function mapCasePostgresError(
    error: PostgresLikeError | null | undefined,
    fallback = 'Error inesperado en la base de datos'
): string {
    return mapPostgresError(error, fallback);
}
