import { z } from 'zod';
import {
    INCIDENT_TYPE_VALUES,
    MANUAL_LEAD_CHANNEL_VALUES,
} from '@/lib/constants/leads';
import { normalizePhoneToE164 } from '@/lib/leads/phone';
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

export const ALL_LEAD_CHANNEL_VALUES = ['whatsapp', ...MANUAL_LEAD_CHANNEL_VALUES] as const;

const baseLeadFields = {
    // 1. Contacto
    name: z
        .string({ required_error: 'El nombre es obligatorio.' })
        .trim()
        .min(1, 'El nombre es obligatorio.'),
    phone: optionalTrimmedString,
    email: optionalTrimmedString
        .transform((val) => (val ? val.toLowerCase() : null))
        .refine(
            (val) => val === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
            { message: 'Introduce un email válido.' }
        ),
    city: optionalTrimmedString,

    // 2. Caso
    incident_type: z
        .union([z.enum(INCIDENT_TYPE_VALUES), z.literal(''), z.null(), z.undefined()])
        .transform((val) => (!val ? null : val)),
    incident_date_time: optionalDateTime,
    judicial_district: optionalTrimmedString,
    rate: optionalTrimmedString,
    has_citation: z.boolean().default(false),
    citation_date_time: optionalDateTime,
    jail: z.boolean().default(false),
    priors: z.boolean().default(false),
    priors_details: optionalTrimmedString,

    // 3. Situación personal
    work_status: optionalTrimmedString,
    needs_license_for_work: z.boolean().default(false),
    dependents: optionalTrimmedString,
    income_data: optionalTrimmedString,
    concerns: optionalTrimmedString,

    // 4. Gestión interna
    internal_notes: optionalTrimmedString,
    contact_date_time: optionalDateTime,
    assign_to_me: z.boolean().default(false),
    calculated_price: z
        .union([z.number(), z.string(), z.null(), z.undefined()])
        .transform((val) => {
            if (val === null || val === undefined || val === '') return null;
            const num = typeof val === 'number' ? val : Number(String(val).replace(',', '.'));
            return num;
        })
        .refine((val) => val === null || (!Number.isNaN(val) && val >= 0), {
            message: 'El precio orientativo debe ser un número positivo.',
        }),
    price_estimate_add: z.array(z.string().trim().min(1)).default([]),
    price_estimate_remove: z.array(z.string().trim().min(1)).default([]),
};

function validateContactFields(
    data: { phone: string | null; email: string | null },
    ctx: z.RefinementCtx
) {
    const hasPhone = Boolean(data.phone);
    const hasEmail = Boolean(data.email);

    if (!hasPhone && !hasEmail) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['phone'],
            message: 'Indica un teléfono o un email de contacto.',
        });
    }

    if (hasPhone) {
        const normalized = normalizePhoneToE164(data.phone);
        if (!normalized) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['phone'],
                message: 'Teléfono no válido. Usa un número español de 9 dígitos o formato internacional (+34...).',
            });
        }
    }
}

export const manualLeadSchema = z
    .object({
        ...baseLeadFields,
        systemin: z.enum(MANUAL_LEAD_CHANNEL_VALUES, {
            errorMap: () => ({ message: 'Selecciona un canal de entrada válido.' }),
        }),
    })
    .superRefine(validateContactFields);

export const editLeadSchema = z
    .object({
        ...baseLeadFields,
        systemin: z.enum(ALL_LEAD_CHANNEL_VALUES, {
            errorMap: () => ({ message: 'Selecciona un canal de entrada válido.' }),
        }),
    })
    .superRefine(validateContactFields);

export type ManualLeadInput = z.input<typeof manualLeadSchema>;
export type ManualLeadParsed = z.output<typeof manualLeadSchema>;
export type EditLeadInput = z.input<typeof editLeadSchema>;
