import { z } from 'zod';
import {
    INCIDENT_TYPE_VALUES,
    WORK_STATUS_OPTIONS,
} from '@/lib/constants/leads';
import {
    ACTIVE_CASE_STATUS_VALUES,
    CANCEL_REASON_VALUES,
    CLOSE_OUTCOME_VALUES,
} from '@/lib/crm/case-constants';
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

export const setCaseStatusSchema = z.object({
    caseId: z.string().uuid('Caso no válido.'),
    status: z.enum(ACTIVE_CASE_STATUS_VALUES, {
        errorMap: () => ({
            message: 'Solo se puede cambiar a Pendiente, Abierto o En curso.',
        }),
    }),
    note: optionalTrimmedString,
});

export const closeCaseSchema = z.object({
    caseId: z.string().uuid('Caso no válido.'),
    outcome: z.enum(CLOSE_OUTCOME_VALUES, {
        errorMap: () => ({ message: 'Selecciona el resultado del cierre.' }),
    }),
    notes: optionalTrimmedString,
});

export const cancelCaseSchema = z.object({
    caseId: z.string().uuid('Caso no válido.'),
    reason: z.enum(CANCEL_REASON_VALUES, {
        errorMap: () => ({ message: 'Selecciona el motivo de cancelación.' }),
    }),
    notes: optionalTrimmedString,
});

export const reopenCaseSchema = z.object({
    caseId: z.string().uuid('Caso no válido.'),
    note: optionalTrimmedString,
});

export const assignCaseSchema = z.object({
    caseId: z.string().uuid('Caso no válido.'),
    lawyerId: z.string().uuid('Selecciona un abogado válido.'),
    note: optionalTrimmedString,
});

const KNOWN_WORK_STATUSES = WORK_STATUS_OPTIONS.map((w) => w.value);

export const updateCaseSchema = z
    .object({
        incident_type: z.enum(INCIDENT_TYPE_VALUES, {
            errorMap: () => ({ message: 'Selecciona el tipo de asunto.' }),
        }),
        incident_date_time: optionalDateTime,
        judicial_district: optionalTrimmedString,
        rate: optionalTrimmedString,
        has_citation: z.boolean().default(false),
        citation_date_time: optionalDateTime,
        jail: z.boolean().default(false),
        priors: z.boolean().default(false),
        priors_details: optionalTrimmedString,
        concerns: optionalTrimmedString,
        work_status: z
            .string()
            .optional()
            .nullable()
            .transform((val) => {
                if (!val) return null;
                const trimmed = val.trim();
                return trimmed.length > 0 ? trimmed : null;
            })
            .refine(
                (val) =>
                    val === null ||
                    KNOWN_WORK_STATUSES.includes(val) ||
                    val.length <= 120,
                { message: 'Situación laboral no válida.' }
            ),
        needs_license_for_work: z.boolean().default(false),
        dependents: optionalTrimmedString,
        income_data: optionalTrimmedString,
        notes: optionalTrimmedString,
        observations: optionalTrimmedString,
    })
    .strict()
    .transform((data) => ({
        ...data,
        citation_date_time: data.has_citation ? data.citation_date_time : null,
        priors_details: data.priors ? data.priors_details : null,
    }));

export type SetCaseStatusInput = z.input<typeof setCaseStatusSchema>;
export type CloseCaseInput = z.input<typeof closeCaseSchema>;
export type CancelCaseInput = z.input<typeof cancelCaseSchema>;
export type ReopenCaseInput = z.input<typeof reopenCaseSchema>;
export type AssignCaseInput = z.input<typeof assignCaseSchema>;
export type UpdateCaseInput = z.input<typeof updateCaseSchema>;
