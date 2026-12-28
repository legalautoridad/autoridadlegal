import type { PostgresLikeError } from '@/lib/leads/pg-errors';

export {
    DISCARD_REASON_LABELS,
    DISCARD_REASON_OPTIONS,
    DISCARD_REASON_VALUES,
    INCIDENT_TYPE_LABELS,
    INCIDENT_TYPE_OPTIONS,
    LEAD_CHANNEL_LABELS,
    LEAD_STATUS_BADGE_CLASSES,
    LEAD_STATUS_LABELS,
    LEAD_STATUS_VALUES,
    type DiscardReason,
    type LeadStatus,
} from '@/lib/constants/leads';

export const LEAD_ASSIGNMENT_ERROR_MESSAGES: Record<string, string> = {
    '42501': 'No tienes permiso',
    '22023': 'El lead ya tiene caso o está descartado',
    P0002: 'No encontrado',
    '23502': 'Faltan datos obligatorios',
    '23514': 'Datos no válidos',
    AL001: 'Asigna un abogado al lead antes de abrir el caso',
};

export function mapLeadAssignmentError(
    error: PostgresLikeError | null | undefined,
    fallback = 'Error inesperado al asignar el lead'
): string {
    if (!error) return fallback;
    const code = error.code ? String(error.code) : '';
    if (code && LEAD_ASSIGNMENT_ERROR_MESSAGES[code]) {
        return LEAD_ASSIGNMENT_ERROR_MESSAGES[code];
    }
    return error.message?.trim() || fallback;
}
