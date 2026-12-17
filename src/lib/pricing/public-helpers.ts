import { formatDateEs, getTodayMadridDate } from '@/lib/pricing/admin-schemas';
import { CONSULTAR_HONORARIOS_LABEL, SHOW_VAT_INCLUSIVE_PRICE } from '@/lib/pricing/config';
export { CONSULTAR_HONORARIOS_LABEL, SHOW_VAT_INCLUSIVE_PRICE };

export const CANONICAL_SERVICE_SLUGS = [
    'alcoholemia',
    'drogas',
    'velocidad',
    'sin-carnet',
    'profesionales',
    'defensa-puntos-carnet',
] as const;

export const PENAL_SERVICE_SLUGS = [
    'alcoholemia',
    'drogas',
    'velocidad',
    'sin-carnet',
    'profesionales',
] as const;

export type CanonicalServiceSlug = (typeof CANONICAL_SERVICE_SLUGS)[number];

export interface RawServiceRow {
    id: string;
    slug: string;
    name: string;
    stats?: unknown;
}

export interface RawServicePriceRow {
    id: string;
    service_id: string;
    price_kind: 'base' | 'success_fee';
    name: string;
    description: string | null;
    amount: number | string;
    vat_rate: number | string;
    includes: string | null;
    conditions: string | null;
    valid_from: string;
    valid_to: string | null;
}

export interface RawSupplementRow {
    id: string;
    code: string;
    name: string;
    description: string | null;
    pricing_mode: 'fixed' | 'quote';
    amount: number | string | null;
    vat_rate: number | string;
    sort_order: number;
    is_active: boolean;
}

export interface RawSupplementServiceRow {
    supplement_id: string;
    service_id: string;
}

export interface RawPaymentOptionRow {
    code: string;
    name: string;
    description: string | null;
    kind: 'full' | 'financing' | 'split';
    first_payment_pct: number | string | null;
    second_payment_days: number | null;
    max_months: number | null;
    provider: string | null;
    is_active: boolean;
    sort_order: number;
}

export interface PublicPricePeriod {
    id: string;
    name: string;
    description: string | null;
    amount: number;
    vatRate: number;
    amountWithVat: number;
    validFrom: string;
    validFromDisplay: string;
    validTo: string | null;
    includes: string | null;
    conditions: string | null;
}

export interface PublicScheduledPrice {
    amount: number;
    vatRate: number;
    amountWithVat: number;
    validFrom: string;
    validFromDisplay: string;
}

export interface PublicSupplement {
    id: string;
    code: string;
    name: string;
    description: string | null;
    pricingMode: 'fixed' | 'quote';
    amount: number | null;
    vatRate: number;
    amountWithVat: number | null;
    sortOrder: number;
    serviceSlugs: string[];
}

export interface PublicPaymentOption {
    code: string;
    name: string;
    description: string | null;
    kind: 'full' | 'financing' | 'split';
    firstPaymentPct: number | null;
    secondPaymentDays: number | null;
    maxMonths: number | null;
    provider: string | null;
    sortOrder: number;
}

export interface PublicServicePricing {
    serviceId: string;
    slug: string;
    dbSlug: string;
    title: string;
    base: PublicPricePeriod | null;
    successFee: PublicPricePeriod | null;
    scheduledBase: PublicScheduledPrice | null;
    supplements: PublicSupplement[];
}

export interface PublicPricingSnapshot {
    available: boolean;
    fetchedAt: string;
    asOfDate: string;
    validFromDisplay: string;
    showVatInclusivePrice: boolean;
    services: Record<string, PublicServicePricing>;
    supplementsByCode: Record<string, PublicSupplement>;
    supplements: PublicSupplement[];
    paymentOptions: PublicPaymentOption[];
    cheapestPenalBase: PublicPricePeriod | null;
}

export interface SplitPaymentBreakdown {
    pctFirst: number;
    pctSecond: number;
    baseAmount: number;
    firstWithoutVat: number;
    secondWithoutVat: number;
    totalWithVat: number;
    firstWithVat: number;
    secondWithVat: number;
    firstDisplayAmount: number;
    secondDisplayAmount: number;
    totalDisplayAmount: number;
    includesVatInPrimary: boolean;
}

const CURRENCY_FORMATTER_DECIMALS = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const CURRENCY_FORMATTER_INTEGER = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
});

const NUMBER_FORMATTER_GROUPED = new Intl.NumberFormat('es-ES', {
    useGrouping: true,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

export function round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Formats an amount in EUR using es-ES currency rules (`680,00 €` / `822,80 €`).
 */
export function formatEUR(n: number | null | undefined): string {
    if (n === null || n === undefined || !Number.isFinite(n)) {
        return CONSULTAR_HONORARIOS_LABEL;
    }
    return CURRENCY_FORMATTER_DECIMALS.format(round2(n));
}

/**
 * Formats whole-euro amounts cleanly (`680 €`, `1.180 €`) and decimals to 2 places (`822,80 €`).
 */
export function formatEURCompact(n: number | null | undefined): string {
    if (n === null || n === undefined || !Number.isFinite(n)) {
        return CONSULTAR_HONORARIOS_LABEL;
    }
    const rounded = round2(n);
    if (Number.isInteger(rounded)) {
        return CURRENCY_FORMATTER_INTEGER.format(rounded);
    }
    return CURRENCY_FORMATTER_DECIMALS.format(rounded);
}

/**
 * Formats a grouped Spanish number without the € suffix (useful for schema PriceSpecification strings like `"680.00"`).
 */
export function formatSchemaPrice(n: number | null | undefined): string {
    if (n === null || n === undefined || !Number.isFinite(n)) {
        return '0.00';
    }
    return round2(n).toFixed(2);
}

export function formatGroupedNumber(n: number): string {
    return NUMBER_FORMATTER_GROUPED.format(round2(n));
}

/**
 * Returns the amount including VAT rounded to 2 decimals.
 */
export function withVat(amount: number, rate = 21): number {
    return round2(amount * (1 + rate / 100));
}

/**
 * Computes the split payment breakdown (e.g. 60/40).
 * Primary display fields use VAT-inclusive amounts when `showVatInclusive` is true.
 */
export function splitPayment(
    amountWithoutVat: number,
    option: Pick<PublicPaymentOption, 'firstPaymentPct'> | { firstPaymentPct: number | null },
    vatRate = 21,
    showVatInclusive = SHOW_VAT_INCLUSIVE_PRICE
): SplitPaymentBreakdown {
    const pctFirst = option.firstPaymentPct ?? 60;
    const pctSecond = round2(100 - pctFirst);

    const baseAmount = round2(amountWithoutVat);
    const firstWithoutVat = round2((baseAmount * pctFirst) / 100);
    const secondWithoutVat = round2(baseAmount - firstWithoutVat);

    const totalWithVat = withVat(baseAmount, vatRate);
    const firstWithVat = round2((totalWithVat * pctFirst) / 100);
    const secondWithVat = round2(totalWithVat - firstWithVat);

    return {
        pctFirst,
        pctSecond,
        baseAmount,
        firstWithoutVat,
        secondWithoutVat,
        totalWithVat,
        firstWithVat,
        secondWithVat,
        firstDisplayAmount: showVatInclusive ? firstWithVat : firstWithoutVat,
        secondDisplayAmount: showVatInclusive ? secondWithVat : secondWithoutVat,
        totalDisplayAmount: showVatInclusive ? totalWithVat : baseAmount,
        includesVatInPrimary: showVatInclusive,
    };
}

/**
 * Normalizes DB slugs (`sin_carnet`) and legacy aliases (`multa_puntos`, `profesional`)
 * to canonical site URL slugs (`sin-carnet`, `defensa-puntos-carnet`, `profesionales`).
 */
export function normalizeServiceSlug(slug: string): string {
    const cleaned = slug.trim().toLowerCase();
    const underscore = cleaned.replace(/-/g, '_');
    if (underscore === 'sin_carnet' || underscore === 'sin_carne') {
        return 'sin-carnet';
    }
    if (
        underscore === 'multa_puntos' ||
        underscore === 'multas' ||
        underscore === 'multa' ||
        underscore === 'puntos' ||
        underscore === 'defensa_puntos_carnet'
    ) {
        return 'defensa-puntos-carnet';
    }
    if (cleaned === 'profesional' || cleaned === 'profesionales') {
        return 'profesionales';
    }
    return cleaned;
}

export function getPriceDisclaimerText(validFromDisplay?: string | null): string {
    const datePart = validFromDisplay?.trim()
        ? `Tarifas orientativas vigentes desde el ${validFromDisplay};`
        : 'Tarifas orientativas vigentes;';
    return `Honorarios profesionales sin IVA. A estos importes se añade el 21 % de IVA o, en su caso, se aplica la retención de IRPF que corresponda, según se detalla en la hoja de encargo. ${datePart} el precio final, su alcance y los suplementos se fijan en la hoja de encargo firmada antes de iniciar el servicio. No se garantiza un resultado judicial concreto.`;
}

export function createUnavailablePricingSnapshot(
    asOfDate = getTodayMadridDate()
): PublicPricingSnapshot {
    return {
        available: false,
        fetchedAt: new Date().toISOString(),
        asOfDate,
        validFromDisplay: formatDateEs(asOfDate),
        showVatInclusivePrice: SHOW_VAT_INCLUSIVE_PRICE,
        services: {},
        supplementsByCode: {},
        supplements: [],
        paymentOptions: [],
        cheapestPenalBase: null,
    };
}

function toNumber(v: number | string | null | undefined, fallback = 0): number {
    if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
    if (typeof v === 'string') {
        const parsed = Number(v);
        return Number.isFinite(parsed) ? parsed : fallback;
    }
    return fallback;
}

function isEffectiveOnDate(validFrom: string, validTo: string | null, today: string): boolean {
    if (validFrom > today) return false;
    if (validTo !== null && validTo < today) return false;
    return true;
}

export function buildSnapshotFromRows(input: {
    services: RawServiceRow[];
    prices: RawServicePriceRow[];
    supplements: RawSupplementRow[];
    supplementServices: RawSupplementServiceRow[];
    paymentOptions: RawPaymentOptionRow[];
    asOfDate?: string;
    showVatInclusivePrice?: boolean;
}): PublicPricingSnapshot {
    const today = input.asOfDate ?? getTodayMadridDate();
    const showVatInclusivePrice = input.showVatInclusivePrice ?? SHOW_VAT_INCLUSIVE_PRICE;

    const serviceSlugById = new Map<string, string>();
    const servicesMap: Record<string, PublicServicePricing> = {};

    for (const row of input.services) {
        const canonicalSlug = normalizeServiceSlug(row.slug);
        serviceSlugById.set(row.id, canonicalSlug);
        servicesMap[canonicalSlug] = {
            serviceId: row.id,
            slug: canonicalSlug,
            dbSlug: row.slug,
            title: row.name,
            base: null,
            successFee: null,
            scheduledBase: null,
            supplements: [],
        };
    }

    // Resolve current and next scheduled prices per service
    const pricesByService = new Map<string, RawServicePriceRow[]>();
    for (const row of input.prices) {
        const arr = pricesByService.get(row.service_id) ?? [];
        arr.push(row);
        pricesByService.set(row.service_id, arr);
    }

    for (const [serviceId, rows] of pricesByService.entries()) {
        const slug = serviceSlugById.get(serviceId);
        if (!slug) continue;
        const entry = servicesMap[slug];
        if (!entry) continue;

        const baseRows = rows
            .filter((r) => r.price_kind === 'base')
            .sort((a, b) => b.valid_from.localeCompare(a.valid_from));

        const activeBase = baseRows.find((r) => isEffectiveOnDate(r.valid_from, r.valid_to, today));
        if (activeBase) {
            const amount = round2(toNumber(activeBase.amount));
            const vatRate = round2(toNumber(activeBase.vat_rate, 21));
            entry.base = {
                id: activeBase.id,
                name: activeBase.name,
                description: activeBase.description,
                amount,
                vatRate,
                amountWithVat: withVat(amount, vatRate),
                validFrom: activeBase.valid_from,
                validFromDisplay: formatDateEs(activeBase.valid_from),
                validTo: activeBase.valid_to,
                includes: activeBase.includes,
                conditions: activeBase.conditions,
            };
        }

        const futureBase = rows
            .filter((r) => r.price_kind === 'base' && r.valid_from > today)
            .sort((a, b) => a.valid_from.localeCompare(b.valid_from))[0];
        if (futureBase) {
            const amount = round2(toNumber(futureBase.amount));
            const vatRate = round2(toNumber(futureBase.vat_rate, 21));
            entry.scheduledBase = {
                amount,
                vatRate,
                amountWithVat: withVat(amount, vatRate),
                validFrom: futureBase.valid_from,
                validFromDisplay: formatDateEs(futureBase.valid_from),
            };
        }

        const bonusRows = rows
            .filter((r) => r.price_kind === 'success_fee')
            .sort((a, b) => b.valid_from.localeCompare(a.valid_from));
        const activeBonus = bonusRows.find((r) => isEffectiveOnDate(r.valid_from, r.valid_to, today));
        if (activeBonus) {
            const amount = round2(toNumber(activeBonus.amount));
            const vatRate = round2(toNumber(activeBonus.vat_rate, 21));
            entry.successFee = {
                id: activeBonus.id,
                name: activeBonus.name,
                description: activeBonus.description,
                amount,
                vatRate,
                amountWithVat: withVat(amount, vatRate),
                validFrom: activeBonus.valid_from,
                validFromDisplay: formatDateEs(activeBonus.valid_from),
                validTo: activeBonus.valid_to,
                includes: activeBonus.includes,
                conditions: activeBonus.conditions,
            };
        }
    }

    // Resolve active supplements & attach to applicable services
    const serviceIdsBySupplement = new Map<string, string[]>();
    for (const link of input.supplementServices) {
        const list = serviceIdsBySupplement.get(link.supplement_id) ?? [];
        list.push(link.service_id);
        serviceIdsBySupplement.set(link.supplement_id, list);
    }

    const supplements: PublicSupplement[] = input.supplements
        .filter((s) => s.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((s) => {
            const vatRate = round2(toNumber(s.vat_rate, 21));
            const amount =
                s.pricing_mode === 'fixed' && s.amount !== null ? round2(toNumber(s.amount)) : null;
            const serviceIds = serviceIdsBySupplement.get(s.id) ?? [];
            const serviceSlugs = serviceIds
                .map((id) => serviceSlugById.get(id))
                .filter((slug): slug is string => Boolean(slug));

            return {
                id: s.id,
                code: s.code,
                name: s.name,
                description: s.description,
                pricingMode: s.pricing_mode,
                amount,
                vatRate,
                amountWithVat: amount !== null ? withVat(amount, vatRate) : null,
                sortOrder: s.sort_order,
                serviceSlugs,
            };
        });

    const supplementsByCode: Record<string, PublicSupplement> = {};
    for (const sup of supplements) {
        supplementsByCode[sup.code] = sup;
        for (const slug of sup.serviceSlugs) {
            servicesMap[slug]?.supplements.push(sup);
        }
    }

    const paymentOptions: PublicPaymentOption[] = input.paymentOptions
        .filter((o) => o.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((o) => ({
            code: o.code,
            name: o.name,
            description: o.description,
            kind: o.kind,
            firstPaymentPct:
                o.first_payment_pct !== null ? round2(toNumber(o.first_payment_pct)) : null,
            secondPaymentDays: o.second_payment_days,
            maxMonths: o.max_months,
            provider: o.provider,
            sortOrder: o.sort_order,
        }));

    let cheapestPenalBase: PublicPricePeriod | null = null;
    for (const slug of PENAL_SERVICE_SLUGS) {
        const base = servicesMap[slug]?.base;
        if (base && (!cheapestPenalBase || base.amount < cheapestPenalBase.amount)) {
            cheapestPenalBase = base;
        }
    }

    const validFromDisplay =
        cheapestPenalBase?.validFromDisplay ??
        Object.values(servicesMap).find((s) => s.base)?.base?.validFromDisplay ??
        formatDateEs(today);

    return {
        available: true,
        fetchedAt: new Date().toISOString(),
        asOfDate: today,
        validFromDisplay,
        showVatInclusivePrice,
        services: servicesMap,
        supplementsByCode,
        supplements,
        paymentOptions,
        cheapestPenalBase,
    };
}

export function getServicePricing(
    snapshot: PublicPricingSnapshot,
    slug: string
): PublicServicePricing | null {
    const canonical = normalizeServiceSlug(slug);
    return snapshot.services[canonical] ?? null;
}

export function getSupplementByCode(
    snapshot: PublicPricingSnapshot,
    code: string
): PublicSupplement | null {
    return snapshot.supplementsByCode[code.trim()] ?? null;
}

export function getPenalPriceRangeString(snapshot: PublicPricingSnapshot): string | null {
    if (!snapshot.available) return null;
    const amounts = PENAL_SERVICE_SLUGS.map((slug) => snapshot.services[slug]?.base?.amount).filter(
        (n): n is number => typeof n === 'number' && Number.isFinite(n)
    );
    if (amounts.length === 0) return null;
    const min = Math.min(...amounts);
    const max = Math.max(...amounts);
    if (min === max) return `${Math.round(min)}€`;
    return `${Math.round(min)}€–${Math.round(max)}€`;
}
