import { z } from 'zod';
import type { PostgresLikeError } from '@/lib/leads/pg-errors';

export const PRICE_KIND_VALUES = ['base', 'success_fee'] as const;
export const SUPPLEMENT_MODE_VALUES = ['fixed', 'quote'] as const;
export const PAYMENT_KIND_VALUES = ['full', 'financing', 'split'] as const;

export const PRICE_KIND_LABELS: Record<(typeof PRICE_KIND_VALUES)[number], string> = {
    base: 'Precio base',
    success_fee: 'Bono de éxito',
};

export const SUPPLEMENT_MODE_LABELS: Record<
    (typeof SUPPLEMENT_MODE_VALUES)[number],
    string
> = {
    fixed: 'Importe fijo',
    quote: 'Presupuesto a medida',
};

export const PAYMENT_KIND_LABELS: Record<(typeof PAYMENT_KIND_VALUES)[number], string> = {
    full: 'Pago íntegro',
    financing: 'Financiación',
    split: 'Pago fraccionado',
};

const EUR_FORMATTER = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
});

export function formatEur(amount: number | null | undefined): string {
    if (amount === null || amount === undefined || !Number.isFinite(amount)) {
        return '—';
    }
    return EUR_FORMATTER.format(amount);
}

/**
 * Accepts Spanish decimal comma ("680,50", "1.180,50") or dot ("680.50")
 * and converts it to a finite number rounded to 2 decimal places.
 */
export function parseDecimalInput(
    raw: string | number | null | undefined
): number | null {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number') {
        if (!Number.isFinite(raw)) return null;
        return Math.round(raw * 100) / 100;
    }

    const cleaned = raw.replace(/[€\s]/g, '').trim();
    if (!cleaned) return null;

    let normalized = cleaned;
    const hasComma = cleaned.includes(',');
    const hasDot = cleaned.includes('.');

    if (hasComma && hasDot) {
        if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
            // Spanish format: 1.180,50
            normalized = cleaned.replace(/\./g, '').replace(',', '.');
        } else {
            // US format: 1,180.50
            normalized = cleaned.replace(/,/g, '');
        }
    } else if (hasComma) {
        const commaCount = (cleaned.match(/,/g) || []).length;
        if (commaCount > 1) return null;
        normalized = cleaned.replace(',', '.');
    } else if (hasDot) {
        const dotCount = (cleaned.match(/\./g) || []).length;
        if (dotCount > 1) return null;
    }

    if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
        return null;
    }

    const num = Number(normalized);
    if (!Number.isFinite(num)) return null;
    return Math.round(num * 100) / 100;
}

export function computeWithVat(amount: number, vatRate = 21): number {
    if (!Number.isFinite(amount) || !Number.isFinite(vatRate)) return 0;
    return Math.round(amount * (1 + vatRate / 100) * 100) / 100;
}

export function slugifySupplementCode(name: string): string {
    return name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 64);
}

export function getTodayMadridDate(referenceDate = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(referenceDate);
    const y = parts.find((p) => p.type === 'year')?.value || '2026';
    const m = parts.find((p) => p.type === 'month')?.value || '01';
    const d = parts.find((p) => p.type === 'day')?.value || '01';
    return `${y}-${m}-${d}`;
}

export function previousCalendarDay(yyyyMmDd: string): string | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(yyyyMmDd.trim());
    if (!match) return null;
    const utcDate = new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) - 1)
    );
    if (Number.isNaN(utcDate.getTime())) return null;
    return utcDate.toISOString().slice(0, 10);
}

export function formatDateEs(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (match) {
        return `${match[3]}/${match[2]}/${match[1]}`;
    }
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

export function mapPricingPostgresError(
    error: PostgresLikeError | null | undefined,
    context: 'price' | 'supplement' | 'payment' = 'price',
    fallback = 'Error inesperado al guardar los precios'
): string {
    if (!error) return fallback;
    const code = error.code ? String(error.code) : '';
    switch (code) {
        case '42501':
            return 'No tienes permiso';
        case '22023':
            return error.message?.trim() || 'Acción no válida en este estado o fecha';
        case '23505':
            return context === 'payment'
                ? 'Ya existe una forma de pago con ese código'
                : 'Ya existe un suplemento con ese código';
        case '23514':
            return 'Importe no válido';
        case 'P0002':
            return error.message?.trim() || 'No encontrado';
        default:
            return error.message?.trim() || fallback;
    }
}

const optionalTrimmedString = z
    .string()
    .optional()
    .nullable()
    .transform((val) => {
        if (!val) return null;
        const trimmed = val.trim();
        return trimmed.length > 0 ? trimmed : null;
    });

const isoDateString = z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida (AAAA-MM-DD).');

const nonNegativeDecimalAmount = z
    .union([z.string(), z.number()])
    .transform((val) => parseDecimalInput(val))
    .refine((val): val is number => val !== null && val >= 0, {
        message: 'Introduce un importe válido igual o superior a 0.',
    });

const optionalNonNegativeDecimal = z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val) => {
        if (val === null || val === undefined) return null;
        if (typeof val === 'string' && val.trim() === '') return null;
        return parseDecimalInput(val);
    });

const optionalPositiveInt = z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val) => {
        if (val === null || val === undefined) return null;
        if (typeof val === 'string') {
            const trimmed = val.trim();
            if (!trimmed) return null;
            if (!/^\d+$/.test(trimmed)) return Number.NaN;
            return Number.parseInt(trimmed, 10);
        }
        return Number.isInteger(val) ? val : Number.NaN;
    })
    .refine((val) => val === null || (Number.isInteger(val) && val > 0), {
        message: 'Debe ser un número entero positivo.',
    });

const integerWithDefault = z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val) => {
        if (val === null || val === undefined) return 0;
        if (typeof val === 'string') {
            const trimmed = val.trim();
            if (!trimmed) return 0;
            if (!/^-?\d+$/.test(trimmed)) return Number.NaN;
            return Number.parseInt(trimmed, 10);
        }
        return Number.isInteger(val) ? val : Number.NaN;
    })
    .refine((val) => Number.isInteger(val), {
        message: 'Debe ser un número entero.',
    });

export const setServicePriceSchema = z.object({
    serviceId: z.string().uuid('Servicio no válido.'),
    priceKind: z.enum(PRICE_KIND_VALUES, {
        errorMap: () => ({ message: 'Tipo de tarifa no válido.' }),
    }),
    amount: nonNegativeDecimalAmount,
    validFrom: isoDateString,
    name: optionalTrimmedString,
    description: optionalTrimmedString,
    includes: optionalTrimmedString,
    conditions: optionalTrimmedString,
});

export const endServicePriceSchema = z.object({
    serviceId: z.string().uuid('Servicio no válido.'),
    priceKind: z.enum(PRICE_KIND_VALUES, {
        errorMap: () => ({ message: 'Tipo de tarifa no válido.' }),
    }),
    lastDay: isoDateString,
});

export const saveSupplementSchema = z
    .object({
        id: z
            .union([z.string().uuid(), z.literal(''), z.null(), z.undefined()])
            .transform((v) => (!v ? null : v)),
        code: z
            .string()
            .trim()
            .toLowerCase()
            .regex(
                /^[a-z0-9][a-z0-9_]{0,63}$/,
                'El código solo admite letras minúsculas, números y guiones bajos.'
            ),
        name: z
            .string()
            .trim()
            .min(1, 'El nombre del suplemento es obligatorio.')
            .max(160, 'Máximo 160 caracteres.'),
        description: optionalTrimmedString,
        pricing_mode: z.enum(SUPPLEMENT_MODE_VALUES, {
            errorMap: () => ({ message: 'Selecciona el modo de tarifa.' }),
        }),
        amount: optionalNonNegativeDecimal,
        sort_order: integerWithDefault,
        is_active: z.boolean().default(true),
        service_ids: z.array(z.string().uuid('Servicio no válido.')).default([]),
    })
    .superRefine((data, ctx) => {
        if (data.pricing_mode === 'fixed') {
            if (data.amount === null || !Number.isFinite(data.amount) || data.amount < 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['amount'],
                    message: 'Introduce un importe válido para suplementos de importe fijo.',
                });
            }
        }
    })
    .transform((data) => ({
        ...data,
        amount: data.pricing_mode === 'quote' ? null : data.amount,
    }));

export const savePaymentOptionSchema = z
    .object({
        isNew: z.boolean(),
        code: z
            .string()
            .trim()
            .toLowerCase()
            .regex(
                /^[a-z0-9][a-z0-9_]{0,63}$/,
                'El código solo admite letras minúsculas, números y guiones bajos.'
            ),
        name: z
            .string()
            .trim()
            .min(1, 'El nombre es obligatorio.')
            .max(160, 'Máximo 160 caracteres.'),
        description: optionalTrimmedString,
        kind: z.enum(PAYMENT_KIND_VALUES, {
            errorMap: () => ({ message: 'Selecciona un tipo válido.' }),
        }),
        first_payment_pct: optionalNonNegativeDecimal,
        second_payment_days: optionalPositiveInt,
        max_months: optionalPositiveInt,
        provider: optionalTrimmedString,
        is_active: z.boolean().default(true),
        sort_order: integerWithDefault,
    })
    .superRefine((data, ctx) => {
        if (
            data.first_payment_pct !== null &&
            (data.first_payment_pct < 0 || data.first_payment_pct > 100)
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['first_payment_pct'],
                message: 'El porcentaje debe estar entre 0 y 100.',
            });
        }
        if (data.kind === 'split') {
            if (data.first_payment_pct === null) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['first_payment_pct'],
                    message: 'Indica el porcentaje del primer pago.',
                });
            }
            if (data.second_payment_days === null) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['second_payment_days'],
                    message: 'Indica los días hasta el segundo pago.',
                });
            }
        }
        if (data.kind === 'financing' && data.max_months === null) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['max_months'],
                message: 'Indica los meses máximos de financiación.',
            });
        }
    });

export type SetServicePriceInput = z.input<typeof setServicePriceSchema>;
export type EndServicePriceInput = z.input<typeof endServicePriceSchema>;
export type SaveSupplementInput = z.input<typeof saveSupplementSchema>;
export type SavePaymentOptionInput = z.input<typeof savePaymentOptionSchema>;
