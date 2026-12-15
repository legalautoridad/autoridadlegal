/**
 * Shared lead vocabulary used by both the WhatsApp triage classifier
 * and the manual admin lead creation form.
 */

export const INCIDENT_TYPE_VALUES = [
    'alcoholemia',
    'drogas',
    'velocidad',
    'multa_puntos',
    'sin-carnet',
    'accidente',
] as const;

export type IncidentType = (typeof INCIDENT_TYPE_VALUES)[number];

export const INCIDENT_TYPE_OPTIONS: { value: IncidentType; label: string }[] = [
    { value: 'alcoholemia', label: 'Alcoholemia' },
    { value: 'drogas', label: 'Drogas al volante' },
    { value: 'velocidad', label: 'Exceso de velocidad' },
    { value: 'sin-carnet', label: 'Conducción sin carnet' },
    { value: 'multa_puntos', label: 'Multa / Puntos del carnet' },
    { value: 'accidente', label: 'Accidente de tráfico' },
];

export const MANUAL_LEAD_CHANNEL_VALUES = [
    'phone',
    'email',
    'web',
    'referral',
    'walk_in',
    'other',
] as const;

export type ManualLeadChannel = (typeof MANUAL_LEAD_CHANNEL_VALUES)[number];

export const MANUAL_LEAD_CHANNEL_OPTIONS: { value: ManualLeadChannel; label: string }[] = [
    { value: 'phone', label: 'Teléfono' },
    { value: 'email', label: 'Email' },
    { value: 'web', label: 'Web' },
    { value: 'referral', label: 'Recomendación' },
    { value: 'walk_in', label: 'Presencial' },
    { value: 'other', label: 'Otro' },
];

export const LEAD_CHANNEL_LABELS: Record<string, string> = {
    whatsapp: 'WhatsApp',
    phone: 'Teléfono',
    email: 'Email',
    web: 'Web',
    referral: 'Recomendación',
    walk_in: 'Presencial',
    other: 'Otro',
};

export const WORK_STATUS_OPTIONS: { value: string; label: string }[] = [
    { value: 'Cuenta ajena', label: 'Empleado por cuenta ajena' },
    { value: 'Autónomo', label: 'Autónomo' },
    { value: 'Conductor profesional', label: 'Conductor profesional' },
    { value: 'Desempleado', label: 'Desempleado / ERTE' },
    { value: 'Estudiante', label: 'Estudiante' },
    { value: 'Jubilado', label: 'Jubilado / Pensionista' },
    { value: 'Otro', label: 'Otro' },
];

export const PHONE_COUNTRY_PREFIXES: { value: string; label: string }[] = [
    { value: '+34', label: '+34 (España)' },
    { value: '+44', label: '+44 (Reino Unido)' },
    { value: '+33', label: '+33 (Francia)' },
    { value: '+49', label: '+49 (Alemania)' },
    { value: '+39', label: '+39 (Italia)' },
    { value: '+351', label: '+351 (Portugal)' },
    { value: '+1', label: '+1 (EE. UU. / Canadá)' },
    { value: '+31', label: '+31 (Países Bajos)' },
    { value: '+32', label: '+32 (Bélgica)' },
    { value: '+41', label: '+41 (Suiza)' },
    { value: '+353', label: '+353 (Irlanda)' },
    { value: '+46', label: '+46 (Suecia)' },
    { value: '+47', label: '+47 (Noruega)' },
    { value: '+45', label: '+45 (Dinamarca)' },
    { value: '+48', label: '+48 (Polonia)' },
    { value: '+40', label: '+40 (Rumanía)' },
    { value: '+212', label: '+212 (Marruecos)' },
    { value: '+54', label: '+54 (Argentina)' },
    { value: '+57', label: '+57 (Colombia)' },
    { value: 'custom', label: 'Otro prefijo (+...)' },
];
