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
    'profesionales',
    'accidente',
] as const;

export type IncidentType = (typeof INCIDENT_TYPE_VALUES)[number];

export const INCIDENT_TYPE_OPTIONS: { value: IncidentType; label: string }[] = [
    { value: 'alcoholemia', label: 'Alcoholemia' },
    { value: 'drogas', label: 'Drogas al volante' },
    { value: 'velocidad', label: 'Exceso de velocidad' },
    { value: 'sin-carnet', label: 'Conducción sin carnet' },
    { value: 'profesionales', label: 'Conductores profesionales' },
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
    client_record: 'Ficha de cliente',
};

export const INCIDENT_TYPE_LABELS: Record<string, string> = Object.fromEntries(
    INCIDENT_TYPE_OPTIONS.map((opt) => [opt.value, opt.label])
);

export const LEAD_STATUS_VALUES = ['new', 'contacted', 'converted', 'discarded'] as const;

export type LeadStatus = (typeof LEAD_STATUS_VALUES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
    new: 'Nuevo',
    contacted: 'Asignado',
    converted: 'Convertido',
    discarded: 'Descartado',
};

export const LEAD_STATUS_BADGE_CLASSES: Record<LeadStatus, string> = {
    new: 'bg-sky-50 text-sky-700 border border-sky-200',
    contacted: 'bg-amber-50 text-amber-800 border border-amber-200',
    converted: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    discarded: 'bg-slate-100 text-slate-600 border border-slate-200',
};

export const DISCARD_REASON_VALUES = [
    'no_contesta',
    'precio',
    'contrata_otro',
    'solo_informacion',
    'fuera_de_ambito',
    'fuera_de_zona',
    'sin_caso',
    'duplicado',
    'spam',
    'otro',
] as const;

export type DiscardReason = (typeof DISCARD_REASON_VALUES)[number];

export const DISCARD_REASON_LABELS: Record<DiscardReason, string> = {
    no_contesta: 'No contesta',
    precio: 'Precio',
    contrata_otro: 'Contrata a otro abogado',
    solo_informacion: 'Solo quería información',
    fuera_de_ambito: 'No es nuestro ámbito',
    fuera_de_zona: 'Fuera de zona',
    sin_caso: 'No hay caso',
    duplicado: 'Duplicado',
    spam: 'Spam',
    otro: 'Otro',
};

export const DISCARD_REASON_OPTIONS: { value: DiscardReason; label: string }[] =
    DISCARD_REASON_VALUES.map((value) => ({
        value,
        label: DISCARD_REASON_LABELS[value],
    }));

export const CASE_STATUS_LABELS: Record<string, string> = {
    PENDING: 'Pendiente',
    OPEN: 'Abierto',
    IN_PROGRESS: 'En curso',
    CLOSED: 'Cerrado',
    CANCELLED: 'Cancelado',
    ASSIGNED: 'Asignado',
    CONTACTED: 'Contactado',
    CLOSED_FINISHED: 'Cerrado',
    CLOSED_REJECTED: 'Rechazado',
    UNREACHABLE: 'Ilocalizable',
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
