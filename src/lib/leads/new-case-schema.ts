import { z } from 'zod';
import {
    DISCARD_REASON_VALUES,
    INCIDENT_TYPE_VALUES,
} from '@/lib/constants/leads';
import { madridDateTimeLocalToUtcIso } from '@/lib/leads/madrid-datetime';

const optionalTrimmedString = z
    .string()
    .optional()
    .nullable()
    .transform((val) => {
        if (!val) return null;
        const trimmed = val.trim();
        return trimmed.length > 0 ? trimmed : null;
    });

const optionalDateTime = z
    .string()
    .optional()
    .nullable()
    .transform((val) => {
        if (!val) return null;
        const trimmed = val.trim();
        return trimmed.length > 0 ? trimmed : null;
    })
    .refine(
        (val) => val === null || madridDateTimeLocalToUtcIso(val) !== null,
        { message: 'Fecha y hora no válidas.' }
    );

export const openCaseForClientSchema = z.object({
    client_id: z.string().uuid('Cliente no válido.'),
    incident_type: z.enum(INCIDENT_TYPE_VALUES, {
        errorMap: () => ({ message: 'Selecciona el tipo de asunto.' }),
    }),
    incident_date_time: optionalDateTime,
    judicial_district: optionalTrimmedString,
    rate: optionalTrimmedString,
    has_citation: z.boolean().default(false),
    citation_date_time: optionalDateTime,
    jail: z.boolean().default(false),
    concerns: optionalTrimmedString,
    notes: optionalTrimmedString,
    assigned_lawyer_id: z
        .union([z.string().uuid('Abogado no válido.'), z.literal(''), z.null(), z.undefined()])
        .transform((val) => (!val ? null : val)),
});

export const discardLeadSchema = z.object({
    lead_id: z.string().uuid('Lead no válido.'),
    reason: z.enum(DISCARD_REASON_VALUES, {
        errorMap: () => ({ message: 'Selecciona un motivo de descarte.' }),
    }),
    notes: optionalTrimmedString,
});

export type OpenCaseForClientInput = z.input<typeof openCaseForClientSchema>;
export type DiscardLeadInput = z.input<typeof discardLeadSchema>;
