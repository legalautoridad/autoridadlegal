import { CONSULTAR_HONORARIOS_LABEL } from '@/lib/pricing/config';
import {
    formatEURCompact,
    formatSchemaPrice,
    getServicePricing,
    type PublicPricingSnapshot,
    type PublicServicePricing,
    type PublicSupplement,
} from '@/lib/pricing/public-helpers';

const SERVICE_DESCRIPTIONS_FALLBACK: Record<string, string> = {
    alcoholemia:
        'Defensa penal integral en juicio rápido y procedimiento abreviado por delito de alcoholemia al volante (art. 379.2 CP).',
    drogas:
        'Defensa penal especializada por positivo en drogas tóxicas, estupefacientes o sustancias psicotrópicas al volante.',
    velocidad:
        'Defensa penal por exceso de velocidad superior a 60 km/h en vía urbana u 80 km/h en vía interurbana (art. 379.1 CP).',
    'sin-carnet':
        'Defensa penal por conducción sin permiso o con pérdida total de puntos (art. 384 CP).',
    profesionales:
        'Defensa penal especializada para conductores profesionales (permisos C, D, E), protección de CAP y tacógrafo digital.',
    'defensa-puntos-carnet':
        'Defensa administrativa de multas de tráfico con detracción de puntos y protección del permiso de conducir en toda España.',
};

export function buildSupplementOfferJsonLd(sup: PublicSupplement): Record<string, unknown> {
    if (sup.pricingMode === 'fixed' && sup.amount !== null) {
        return {
            '@type': 'Offer',
            name: sup.name,
            ...(sup.description ? { description: sup.description } : {}),
            price: formatSchemaPrice(sup.amount),
            priceCurrency: 'EUR',
            priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: formatSchemaPrice(sup.amount),
                priceCurrency: 'EUR',
                valueAddedTaxIncluded: false,
            },
        };
    }

    return {
        '@type': 'Offer',
        name: sup.name,
        description: sup.description || 'Presupuesto específico por escrito previo estudio del asunto.',
        priceCurrency: 'EUR',
    };
}

export function buildServiceOfferJsonLd(
    pricing: PublicPricingSnapshot,
    slug: string,
    options?: {
        offerId?: string;
        url?: string;
        includeAddOns?: boolean;
        areaServed?: unknown;
    }
): Record<string, unknown> {
    const service: PublicServicePricing | null = pricing.available
        ? getServicePricing(pricing, slug)
        : null;

    if (!service || !service.base) {
        return {
            '@type': 'Offer',
            ...(options?.offerId ? { '@id': options.offerId } : {}),
            name: CONSULTAR_HONORARIOS_LABEL,
            priceCurrency: 'EUR',
            ...(options?.url ? { url: options.url } : {}),
        };
    }

    const base = service.base;
    const vatLine = pricing.showVatInclusivePrice
        ? ` (Total con IVA: ${formatEURCompact(base.amountWithVat)})`
        : '';
    const displayName = `${base.name} — ${formatEURCompact(base.amount)} + IVA${vatLine}`;

    const offer: Record<string, unknown> = {
        '@type': 'Offer',
        ...(options?.offerId ? { '@id': options.offerId } : {}),
        name: displayName,
        description:
            base.includes ||
            base.description ||
            SERVICE_DESCRIPTIONS_FALLBACK[service.slug] ||
            service.title,
        price: formatSchemaPrice(base.amount),
        priceCurrency: 'EUR',
        priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: formatSchemaPrice(base.amount),
            priceCurrency: 'EUR',
            valueAddedTaxIncluded: false,
        },
        availability: 'https://schema.org/InStock',
        url: options?.url ?? `https://www.autoridad.legal/${service.slug}`,
    };

    if (options?.areaServed) {
        offer.areaServed = options.areaServed;
    }

    if (options?.includeAddOns && service.supplements.length > 0) {
        offer.addOn = service.supplements.map(buildSupplementOfferJsonLd);
    }

    return offer;
}

export function buildHonorariosOfferCatalogJsonLd(
    pricing: PublicPricingSnapshot
): Record<string, unknown> {
    const orderedSlugs = [
        'alcoholemia',
        'drogas',
        'velocidad',
        'sin-carnet',
        'profesionales',
    ];

    const itemListElement: Record<string, unknown>[] = [];

    for (const slug of orderedSlugs) {
        const service = pricing.available ? getServicePricing(pricing, slug) : null;
        if (!service?.base) continue;

        const base = service.base;
        const vatLabel = pricing.showVatInclusivePrice
            ? ` (Total con IVA: ${formatEURCompact(base.amountWithVat)})`
            : '';

        itemListElement.push({
            '@type': 'Offer',
            name: base.name,
            description: base.includes || base.description || SERVICE_DESCRIPTIONS_FALLBACK[slug],
            price: formatSchemaPrice(base.amount),
            priceCurrency: 'EUR',
            priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: formatSchemaPrice(base.amount),
                priceCurrency: 'EUR',
                valueAddedTaxIncluded: false,
            },
            url: `https://www.autoridad.legal/${slug}`,
            itemOffered: {
                '@type': 'Service',
                name: service.title,
                serviceType: `${base.name} — ${formatEURCompact(base.amount)} + IVA${vatLabel}`,
            },
        });
    }

    const puntos = pricing.available
        ? getServicePricing(pricing, 'defensa-puntos-carnet')
        : null;
    if (puntos?.base) {
        const bonusPart = puntos.successFee
            ? ` + ${formatEURCompact(puntos.successFee.amount)} + IVA de bono de éxito`
            : '';
        itemListElement.push({
            '@type': 'Offer',
            name: `${puntos.base.name}${bonusPart}`,
            description:
                puntos.successFee?.conditions ||
                'Defensa administrativa en multas con detracción de puntos en toda España.',
            price: formatSchemaPrice(puntos.base.amount),
            priceCurrency: 'EUR',
            priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: formatSchemaPrice(puntos.base.amount),
                priceCurrency: 'EUR',
                valueAddedTaxIncluded: false,
            },
            url: 'https://www.autoridad.legal/defensa-puntos-carnet',
            itemOffered: {
                '@type': 'Service',
                name: 'Defensa Administrativa de Multas y Puntos',
            },
        });
    }

    if (pricing.available && pricing.supplements.length > 0) {
        for (const sup of pricing.supplements) {
            itemListElement.push(buildSupplementOfferJsonLd(sup));
        }
    }

    if (itemListElement.length === 0) {
        itemListElement.push({
            '@type': 'Offer',
            name: CONSULTAR_HONORARIOS_LABEL,
            priceCurrency: 'EUR',
            url: 'https://www.autoridad.legal/honorarios',
        });
    }

    return {
        '@type': 'OfferCatalog',
        '@id': 'https://www.autoridad.legal/#honorarios',
        name: 'Tarifas Autoridad Legal — Defensa Especializada en Delitos de Tráfico',
        itemListElement,
    };
}
