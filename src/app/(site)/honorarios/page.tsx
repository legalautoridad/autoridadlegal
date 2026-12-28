import { Metadata } from 'next';
import Link from 'next/link';
import { PHONE_E164, DEFAULT_OG_IMAGE } from '@/lib/config';
import {
    CONSULTAR_HONORARIOS_LABEL,
    formatEUR,
    formatEURCompact,
    getPriceDisclaimerText,
    getPublicPricing,
    getServicePricing,
    getSupplementByCode,
    PENAL_SERVICE_SLUGS,
    splitPayment,
    type PublicPricingSnapshot,
    type PublicServicePricing,
} from '@/lib/pricing/public';
import { getHonorariosPageJsonLd } from '@/lib/seo/home-jsonld';
import { YouTubeFacade } from '@/components/media/YouTubeFacade';
import { PriceDisclaimer } from '@/components/pricing/PriceDisclaimer';
import { getVideoForPage } from '@/data/videos';
import {
    ShieldCheck,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    CreditCard,
    FileText,
    Phone,
    Award,
    Scale,
    CalendarClock,
} from 'lucide-react';

const PENAL_SERVICE_DISPLAY_META: Record<
    string,
    { label: string; shortLabel: string; fallbackScope: string }
> = {
    alcoholemia: {
        label: 'Delito de alcoholemia',
        shortLabel: 'Alcoholemia',
        fallbackScope: 'Juicio rápido con conformidad. Procurador incluido.',
    },
    drogas: {
        label: 'Drogas al volante',
        shortLabel: 'Drogas',
        fallbackScope: 'Juicio rápido con conformidad. Procurador incluido.',
    },
    velocidad: {
        label: 'Exceso de velocidad',
        shortLabel: 'Velocidad',
        fallbackScope: 'Juicio rápido con conformidad. Procurador incluido.',
    },
    'sin-carnet': {
        label: 'Conducción sin carnet',
        shortLabel: 'Sin carnet',
        fallbackScope: 'Juicio rápido con conformidad. Procurador incluido.',
    },
    profesionales: {
        label: 'Conductores profesionales (C, D, E)',
        shortLabel: 'Profesionales',
        fallbackScope:
            'Procedimiento completo en primera instancia hasta sentencia. Procurador incluido. Protección CAP y tacógrafo.',
    },
};

export async function generateMetadata(): Promise<Metadata> {
    const pricing = await getPublicPricing();
    const base = pricing.available ? getServicePricing(pricing, 'alcoholemia')?.base : null;
    const pro = pricing.available ? getServicePricing(pricing, 'profesionales')?.base : null;

    const description =
        base && pro
            ? `Precio cerrado: ${formatEURCompact(base.amount)} + IVA con procurador en alcoholemia, drogas, velocidad o sin carnet. Profesionales ${formatEURCompact(pro.amount)} + IVA. Financiación 12 meses.`
            : 'Honorarios cerrados por escrito con procurador en alcoholemia, drogas, velocidad, sin carnet y conductores profesionales. Financiación hasta 12 meses.';

    return {
        title: 'Precio, honorarios y financiación | Autoridad Legal',
        description,
        alternates: {
            canonical: 'https://www.autoridad.legal/honorarios',
        },
        openGraph: {
            title: 'Precio, honorarios y financiación | Autoridad Legal',
            description,
            url: 'https://www.autoridad.legal/honorarios',
            type: 'website',
            images: [
                {
                    url: DEFAULT_OG_IMAGE,
                    width: 1200,
                    height: 630,
                    alt: 'Autoridad Legal — Precio y honorarios',
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title: 'Precio, honorarios y financiación | Autoridad Legal',
            description,
            images: [DEFAULT_OG_IMAGE],
        },
    };
}

function formatAppliesTo(serviceSlugs: string[], pricing: PublicPricingSnapshot): string {
    if (serviceSlugs.length === 0) return 'Según supuesto';
    const penalSlugs = serviceSlugs.filter((s) => s !== 'defensa-puntos-carnet');
    if (penalSlugs.length >= 5) return 'Todos los servicios penales';
    return penalSlugs
        .map(
            (slug) =>
                PENAL_SERVICE_DISPLAY_META[slug]?.shortLabel ??
                pricing.services[slug]?.title ??
                slug
        )
        .join(', ');
}

function renderSplitTiers(pricing: PublicPricingSnapshot) {
    const splitOption = pricing.paymentOptions.find((o) => o.kind === 'split');
    const firstPct = splitOption?.firstPaymentPct ?? 60;
    const secondDays = splitOption?.secondPaymentDays ?? 30;
    const pctSecond = Math.round(100 - firstPct);

    const stdSvc = pricing.available ? getServicePricing(pricing, 'alcoholemia') : null;
    const proSvc = pricing.available ? getServicePricing(pricing, 'profesionales') : null;

    const tiers = [
        stdSvc?.base
            ? {
                  id: 'base',
                  label: `Tarifa Base (${formatEURCompact(stdSvc.base.amount)} + IVA)`,
                  breakdown: splitPayment(
                      stdSvc.base.amount,
                      { firstPaymentPct: firstPct },
                      stdSvc.base.vatRate,
                      pricing.showVatInclusivePrice
                  ),
              }
            : null,
        proSvc?.base
            ? {
                  id: 'profesionales',
                  label: `Conductores Profesionales (${formatEURCompact(proSvc.base.amount)} + IVA)`,
                  breakdown: splitPayment(
                      proSvc.base.amount,
                      { firstPaymentPct: firstPct },
                      proSvc.base.vatRate,
                      pricing.showVatInclusivePrice
                  ),
              }
            : null,
    ].filter((t): t is NonNullable<typeof t> => t !== null);

    if (tiers.length === 0) {
        return (
            <p className="text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded-lg border border-white/5">
                {firstPct} % al aceptar la hoja de encargo y {pctSecond} % a los {secondDays} días.{' '}
                {CONSULTAR_HONORARIOS_LABEL}.
            </p>
        );
    }

    return tiers.map((tier) => (
        <div
            key={tier.id}
            className="bg-slate-950/60 p-2.5 rounded-lg border border-white/5 space-y-1"
        >
            <strong className="text-white block">{tier.label}:</strong>
            <p>
                Sin IVA: <span className="text-prestige-gold font-bold">{formatEUR(tier.breakdown.firstWithoutVat)}</span> ({firstPct}%) · A {secondDays} días{' '}
                <span className="text-white font-bold">{formatEUR(tier.breakdown.secondWithoutVat)}</span> ({pctSecond}%)
            </p>
            {pricing.showVatInclusivePrice && (
                <p className="text-[11px] text-slate-400">
                    Con IVA: {formatEUR(tier.breakdown.firstWithVat)} a la firma ·{' '}
                    {formatEUR(tier.breakdown.secondWithVat)} a {secondDays} días (Total con IVA:{' '}
                    {formatEUR(tier.breakdown.totalWithVat)})
                </p>
            )}
        </div>
    ));
}

export default async function HonorariosPage() {
    const pricing = await getPublicPricing();
    const jsonLd = getHonorariosPageJsonLd(pricing);
    const honorariosVideo = getVideoForPage('/honorarios');

    const penalServices: Array<{
        slug: string;
        meta: (typeof PENAL_SERVICE_DISPLAY_META)[string];
        data: PublicServicePricing | null;
    }> = PENAL_SERVICE_SLUGS.map((slug) => ({
        slug,
        meta: PENAL_SERVICE_DISPLAY_META[slug],
        data: pricing.available ? getServicePricing(pricing, slug) : null,
    }));

    const puntosService = pricing.available
        ? getServicePricing(pricing, 'defensa-puntos-carnet')
        : null;

    const detenidoSup = pricing.available
        ? getSupplementByCode(pricing, 'asistencia_detenido')
        : null;
    const noConformidadSup = pricing.available
        ? getSupplementByCode(pricing, 'no_conformidad')
        : null;

    const detainedSupplementLabel =
        detenidoSup?.pricingMode === 'fixed' && detenidoSup.amount !== null
            ? `+${formatEURCompact(detenidoSup.amount)} + IVA`
            : CONSULTAR_HONORARIOS_LABEL;
    const noConformidadSupplementLabel =
        noConformidadSup?.pricingMode === 'fixed' && noConformidadSup.amount !== null
            ? `+${formatEURCompact(noConformidadSup.amount)} + IVA`
            : CONSULTAR_HONORARIOS_LABEL;

    const disclaimerText = getPriceDisclaimerText(
        pricing.available ? pricing.validFromDisplay : null
    );

    const paymentFull = pricing.paymentOptions.find((o) => o.kind === 'full');
    const paymentFinancing = pricing.paymentOptions.find((o) => o.kind === 'financing');
    const paymentSplit = pricing.paymentOptions.find((o) => o.kind === 'split');

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <main className="min-h-screen bg-slate-950 text-slate-100 font-sans">
                {/* HERO & TITLE SECTION */}
                <header className="relative bg-gradient-to-b from-trust-navy via-slate-900 to-slate-950 border-b border-white/10 pt-16 pb-20 overflow-hidden">
                    <div className="max-w-6xl mx-auto px-6 lg:px-8 relative z-10">
                        {/* Breadcrumbs */}
                        <nav className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-400">
                            <Link href="/" className="hover:text-prestige-gold transition-colors">
                                Inicio
                            </Link>
                            <span>/</span>
                            <span className="text-prestige-gold">Honorarios</span>
                        </nav>

                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-prestige-gold/10 border border-prestige-gold/30 text-prestige-gold text-xs font-semibold uppercase tracking-wider mb-6">
                            <Award className="w-4 h-4" />
                            Transparencia y Deontología ICAB 31.389
                        </div>

                        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-tight mb-6">
                            Precio, honorarios y financiación
                        </h1>

                        <p className="text-lg md:text-xl text-slate-300 max-w-3xl leading-relaxed font-medium">
                            Autoridad Legal es una plataforma tecnológica de gestión de servicios jurídicos de alta especialización y defensa penal de tráfico en la provincia de Barcelona. La dirección jurídica es ejercida por el abogado penalista{' '}
                            <strong className="text-white font-bold">Santiago Giménez Olavarriaga</strong>{' '}
                            (colegiado ICAB nº 31.389).
                        </p>

                        {/* AVISO DE ALCANCE (DESTACADO ARRIBA) */}
                        <div className="mt-8 bg-slate-900/90 border-l-4 border-prestige-gold p-6 rounded-r-2xl shadow-2xl backdrop-blur-sm max-w-4xl">
                            <div className="flex items-start gap-4">
                                <AlertTriangle className="w-6 h-6 text-prestige-gold shrink-0 mt-0.5" />
                                <div>
                                    <h2 className="text-base font-bold text-white uppercase tracking-wider mb-1">
                                        Aviso Importante de Alcance Contractual
                                    </h2>
                                    <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                                        Esta página informa del modelo de honorarios. El alcance definitivo del servicio, el precio aplicable y cualquier suplemento se determinan antes de la contratación y quedan recogidos en la hoja de encargo.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                {honorariosVideo && <YouTubeFacade video={honorariosVideo} />}

                <div className="max-w-6xl mx-auto px-6 lg:px-8 py-16 space-y-20">
                    {/* 1. TABLA DE PRECIOS BASE POR SERVICIO */}
                    <section className="space-y-8">
                        <div className="border-l-4 border-prestige-gold pl-4 space-y-2">
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">
                                Precios base por servicio
                            </h2>
                            <p className="text-slate-300 text-sm md:text-base">
                                Tarifas cerradas por escrito para el supuesto base en juicios rápidos de seguridad vial.
                            </p>
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-white/10 shadow-2xl bg-slate-900/60">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-900 border-b border-white/10 text-xs font-bold text-slate-300 uppercase tracking-wider">
                                        <th className="py-4 px-6">Servicio</th>
                                        <th className="py-4 px-6">Honorarios base (sin IVA)</th>
                                        <th className="py-4 px-6">Supuesto incluido</th>
                                        <th className="py-4 px-6 text-right">Detalle</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-sm text-slate-200">
                                    {penalServices.map(({ slug, meta, data }) => {
                                        const isPro = slug === 'profesionales';
                                        const base = data?.base ?? null;
                                        const scheduled = data?.scheduledBase ?? null;
                                        return (
                                            <tr
                                                key={slug}
                                                className={
                                                    isPro
                                                        ? 'bg-prestige-gold/5 hover:bg-prestige-gold/10 transition-colors border-l-4 border-l-prestige-gold'
                                                        : 'hover:bg-white/5 transition-colors'
                                                }
                                            >
                                                <td className="py-5 px-6 font-bold text-white flex items-center gap-3">
                                                    <span
                                                        className={`w-2.5 h-2.5 rounded-full ${
                                                            isPro
                                                                ? 'bg-prestige-gold animate-pulse'
                                                                : 'bg-emerald-400'
                                                        }`}
                                                    ></span>
                                                    {meta.label}
                                                </td>
                                                <td className="py-5 px-6">
                                                    {base ? (
                                                        <div className="space-y-1">
                                                            <div
                                                                className={`font-extrabold text-prestige-gold ${
                                                                    isPro ? 'text-xl font-black' : 'text-lg'
                                                                }`}
                                                            >
                                                                {formatEURCompact(base.amount)}{' '}
                                                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                                                    + IVA
                                                                </span>
                                                            </div>
                                                            {pricing.showVatInclusivePrice && (
                                                                <div className="text-xs text-slate-300">
                                                                    Total con IVA:{' '}
                                                                    <span className="font-semibold text-white">
                                                                        {formatEUR(base.amountWithVat)}
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {scheduled && (
                                                                <div className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                                                                    <CalendarClock className="w-3 h-3" />
                                                                    Tarifa programada desde {scheduled.validFromDisplay}:{' '}
                                                                    {formatEURCompact(scheduled.amount)} + IVA
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="font-semibold text-slate-300">
                                                            {CONSULTAR_HONORARIOS_LABEL}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-5 px-6 text-slate-300">
                                                    {base?.includes || meta.fallbackScope}
                                                </td>
                                                <td className="py-5 px-6 text-right">
                                                    <Link
                                                        href={`/${slug}`}
                                                        className="text-prestige-gold hover:underline font-semibold text-xs"
                                                    >
                                                        Ver servicio →
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-slate-900/90 border-l-4 border-prestige-gold p-5 rounded-r-xl shadow-lg">
                            <PriceDisclaimer
                                validFromDisplay={
                                    pricing.available ? pricing.validFromDisplay : null
                                }
                                className="text-xs sm:text-sm text-slate-300 leading-relaxed"
                            />
                        </div>
                    </section>

                    {/* SERVICIO ADMINISTRATIVO: DEFENSA DE PUNTOS Y MULTAS */}
                    <section className="space-y-6">
                        <div className="border-l-4 border-prestige-gold pl-4 space-y-2">
                            <span className="text-prestige-gold text-xs font-bold uppercase tracking-widest">
                                Ámbito Nacional Telemático
                            </span>
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">
                                Recurso de multas de tráfico y protección de puntos del carnet
                            </h2>
                            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                                Defensa letrada en vía administrativa frente a la DGT, el Servei Català de Trànsit, Trafikoa y Ayuntamientos de toda España, sin desplazarte.
                            </p>
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/60 shadow-xl">
                            <table className="w-full text-left text-sm">
                                <caption className="sr-only">
                                    Honorarios técnicos del servicio de defensa de multas y puntos
                                </caption>
                                <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-400 border-b border-white/10">
                                    <tr>
                                        <th scope="col" className="py-4 px-6 font-semibold">
                                            Concepto de Honorarios
                                        </th>
                                        <th scope="col" className="py-4 px-6 font-semibold">
                                            Cuantía (sin IVA)
                                        </th>
                                        <th scope="col" className="py-4 px-6 font-semibold">
                                            Alcance Técnico Incluido
                                        </th>
                                        <th scope="col" className="py-4 px-6 font-semibold text-right">
                                            Información
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 font-medium">
                                    <tr className="hover:bg-white/5 transition-colors">
                                        <th scope="row" className="py-5 px-6 font-bold text-white">
                                            {puntosService?.base?.name ??
                                                'Provisión Base de Defensa Técnica'}
                                        </th>
                                        <td className="py-5 px-6 whitespace-nowrap">
                                            {puntosService?.base ? (
                                                <div>
                                                    <div className="text-xl font-black text-prestige-gold">
                                                        {formatEURCompact(puntosService.base.amount)}{' '}
                                                        <span className="text-xs font-semibold uppercase text-slate-300">
                                                            + IVA
                                                        </span>
                                                    </div>
                                                    {pricing.showVatInclusivePrice && (
                                                        <div className="text-xs text-slate-300">
                                                            Total con IVA:{' '}
                                                            {formatEUR(puntosService.base.amountWithVat)}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-slate-300 font-semibold">
                                                    {CONSULTAR_HONORARIOS_LABEL}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-5 px-6 text-slate-300">
                                            {puntosService?.base?.includes ||
                                                puntosService?.base?.description ||
                                                'Análisis jurídico, interposición de alegaciones, recurso de reposición y recurso de alzada en vía administrativa.'}
                                        </td>
                                        <td className="py-5 px-6 text-right whitespace-nowrap">
                                            <Link
                                                href="/defensa-puntos-carnet"
                                                className="text-prestige-gold hover:underline font-semibold text-xs"
                                            >
                                                Ver servicio →
                                            </Link>
                                        </td>
                                    </tr>
                                    {puntosService?.successFee && (
                                        <tr className="hover:bg-white/5 transition-colors">
                                            <th scope="row" className="py-5 px-6 font-bold text-white">
                                                {puntosService.successFee.name}
                                            </th>
                                            <td className="py-5 px-6 whitespace-nowrap">
                                                <div>
                                                    <div className="text-xl font-black text-emerald-400">
                                                        {formatEURCompact(puntosService.successFee.amount)}{' '}
                                                        <span className="text-xs font-semibold uppercase text-slate-300">
                                                            + IVA
                                                        </span>
                                                    </div>
                                                    {pricing.showVatInclusivePrice && (
                                                        <div className="text-xs text-slate-300">
                                                            Total con IVA:{' '}
                                                            {formatEUR(
                                                                puntosService.successFee.amountWithVat
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-5 px-6 text-slate-300">
                                                {puntosService.successFee.conditions ||
                                                    puntosService.successFee.description ||
                                                    'Devengado únicamente en caso de resultado favorable con conservación de puntos.'}
                                            </td>
                                            <td className="py-5 px-6 text-right whitespace-nowrap">
                                                <Link
                                                    href="/defensa-puntos-carnet"
                                                    className="text-prestige-gold hover:underline font-semibold text-xs"
                                                >
                                                    Ver servicio →
                                                </Link>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-slate-900/90 border-l-4 border-prestige-gold p-5 rounded-r-xl shadow-lg">
                            <PriceDisclaimer
                                validFromDisplay={
                                    puntosService?.base?.validFromDisplay ??
                                    (pricing.available ? pricing.validFromDisplay : null)
                                }
                                className="text-xs sm:text-sm text-slate-300 leading-relaxed"
                            />
                        </div>
                    </section>

                    {/* 2. QUÉ INCLUYE / QUÉ NO INCLUYE EL PRECIO BASE */}
                    <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* QUÉ INCLUYE */}
                        <div className="bg-slate-900/80 p-8 rounded-2xl border border-emerald-500/20 shadow-xl space-y-6">
                            <div className="flex items-center gap-3 border-b border-emerald-500/20 pb-4">
                                <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
                                <h3 className="text-2xl font-bold text-white">
                                    Qué incluye el precio base
                                </h3>
                            </div>
                            <ul className="space-y-3 text-sm text-slate-300">
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Análisis inicial del supuesto y fiscalización del atestado policial.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Preparación de la estrategia del procedimiento contratado.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Asistencia letrada presencial al juicio rápido o procedimiento penal en Juzgado de Guardia o de Primera Instancia.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Coordinación procesal de las actuaciones incluidas en la hoja de encargo.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Representación del procurador de los tribunales cuando corresponda al servicio contratado.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Información puntual e ininterrumpida al cliente sobre el desarrollo de la actuación.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                                    <span>
                                        Entrega de la resolución formal y documentación judicial que corresponda.
                                    </span>
                                </li>
                            </ul>
                        </div>

                        {/* QUÉ NO INCLUYE */}
                        <div className="bg-slate-900/80 p-8 rounded-2xl border border-red-500/20 shadow-xl space-y-6">
                            <div className="flex items-center gap-3 border-b border-red-500/20 pb-4">
                                <XCircle className="w-7 h-7 text-red-400 shrink-0" />
                                <h3 className="text-2xl font-bold text-white">
                                    Qué NO incluye el precio base
                                </h3>
                            </div>
                            <ul className="space-y-2.5 text-sm text-slate-300">
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Asistencia al detenido en comisaría salvo contratación expresa de suplemento ({detainedSupplementLabel}).
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Juicios rápidos sin conformidad para los servicios base salvo contratación de suplemento ({noConformidadSupplementLabel}).
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Recursos de apelación ante la Audiencia Provincial, queja o nulidad de actuaciones (excluido expresamente en todos los servicios, incluido conductores profesionales).
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Procedimientos penales posteriores o independientes de la primera instancia.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>Accidentes de tráfico con daños materiales o corporales.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>Accidentes con lesiones o reclamaciones civiles derivadas.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Pluralidad de perjudicados o acusados que exija actuaciones procesales adicionales.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Informes periciales de terceros (metrológicos, médicos, reconstrucción de accidentes).
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0"></span>
                                    <span>
                                        Actuaciones no previstas explícitamente en la hoja de encargo o desplazamientos extraordinarios.
                                    </span>
                                </li>
                            </ul>
                        </div>
                    </section>

                    {/* 3. TABLA DE SUPLEMENTOS TASADOS */}
                    <section className="space-y-8">
                        <div className="border-l-4 border-prestige-gold pl-4 space-y-2">
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">
                                Suplementos tasados
                            </h2>
                            <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-4xl">
                                Los suplementos solo se aplican cuando la circunstancia correspondiente concurre y exige un alcance distinto del servicio base. Cuando concurran varias circunstancias, el presupuesto final se comunica antes de la firma. No se aplican suplementos no identificados previamente en la hoja de encargo.
                            </p>
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-white/10 shadow-2xl bg-slate-900/60">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-900 border-b border-white/10 text-xs font-bold text-slate-300 uppercase tracking-wider">
                                        <th className="py-4 px-6">Suplemento</th>
                                        <th className="py-4 px-6">Importe (sin IVA)</th>
                                        <th className="py-4 px-6">Aplica a</th>
                                        <th className="py-4 px-6">Descripción y Causa Procesal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-sm text-slate-200">
                                    {pricing.available && pricing.supplements.length > 0 ? (
                                        pricing.supplements.map((sup) => (
                                            <tr
                                                key={sup.id}
                                                className={
                                                    sup.pricingMode === 'quote'
                                                        ? 'hover:bg-white/5 transition-colors bg-white/5'
                                                        : 'hover:bg-white/5 transition-colors'
                                                }
                                            >
                                                <td className="py-5 px-6 font-bold text-white">
                                                    {sup.name}
                                                </td>
                                                <td className="py-5 px-6">
                                                    {sup.pricingMode === 'fixed' &&
                                                    sup.amount !== null ? (
                                                        <div>
                                                            <div className="font-extrabold text-amber-400 text-base">
                                                                +{formatEURCompact(sup.amount)}{' '}
                                                                <span className="text-xs font-semibold uppercase text-slate-300">
                                                                    + IVA
                                                                </span>
                                                            </div>
                                                            {pricing.showVatInclusivePrice &&
                                                                sup.amountWithVat !== null && (
                                                                    <div className="text-xs text-slate-300">
                                                                        Total con IVA: +
                                                                        {formatEUR(sup.amountWithVat)}
                                                                    </div>
                                                                )}
                                                        </div>
                                                    ) : (
                                                        <span className="font-bold text-slate-300 text-sm">
                                                            Presupuesto específico por escrito
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-5 px-6 text-slate-300 font-medium text-xs">
                                                    {formatAppliesTo(sup.serviceSlugs, pricing)}
                                                </td>
                                                <td className="py-5 px-6 text-slate-300 text-xs leading-relaxed">
                                                    {sup.description || 'Según alcance de la hoja de encargo.'}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="py-6 px-6 text-center text-slate-300"
                                            >
                                                {CONSULTAR_HONORARIOS_LABEL}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* 4. FORMAS DE PAGO Y MODALIDAD 60/40 */}
                    <section className="space-y-8">
                        <div className="border-l-4 border-prestige-gold pl-4 space-y-2">
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">
                                Formas de pago y facilidades
                            </h2>
                            <p className="text-slate-300 text-sm md:text-base">
                                Opciones flexibles y transparentes para adaptar el coste a cada situación financiera.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {/* Pago íntegro */}
                            <div className="bg-slate-900/80 p-6 rounded-2xl border border-white/10 shadow-xl space-y-4">
                                <div className="p-3 rounded-xl bg-prestige-gold/10 text-prestige-gold w-fit">
                                    <CreditCard className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white">
                                    {paymentFull?.name ?? 'Pago Íntegro Directo'}
                                </h3>
                                <p className="text-sm text-slate-300 leading-relaxed">
                                    {paymentFull?.description ||
                                        'Abono completo al formalizar la hoja de encargo mediante tarjeta de crédito/débito o transferencia bancaria en la plataforma de pago en custodia.'}
                                </p>
                            </div>

                            {/* Financiación externa */}
                            <div className="bg-slate-900/80 p-6 rounded-2xl border border-white/10 shadow-xl space-y-4">
                                <div className="p-3 rounded-xl bg-prestige-gold/10 text-prestige-gold w-fit">
                                    <ShieldCheck className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white">
                                    {paymentFinancing?.name ?? 'Financiación hasta 12 meses'}
                                </h3>
                                <p className="text-sm text-slate-300 leading-relaxed">
                                    {paymentFinancing?.description ||
                                        'Financiación bancaria externa en cuotas mensuales (Klarna/Stripe), sujeta a aprobación de la entidad financiera colaboradora.'}
                                    {paymentFinancing?.provider
                                        ? ` (${paymentFinancing.provider}).`
                                        : ''}
                                </p>
                            </div>

                            {/* Modalidad 60/40 */}
                            <div className="bg-slate-900/80 p-6 rounded-2xl border border-prestige-gold/30 shadow-xl space-y-4">
                                <div className="p-3 rounded-xl bg-prestige-gold/20 text-prestige-gold w-fit">
                                    <Scale className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white">
                                    {paymentSplit?.name ?? 'Modalidad Híbrida 60/40'}
                                </h3>
                                <div className="space-y-2 text-xs text-slate-300">
                                    {renderSplitTiers(pricing)}
                                </div>
                            </div>
                        </div>

                        {/* Texto Neutro de Impago */}
                        <div className="bg-slate-900/90 border border-amber-500/20 p-5 rounded-xl text-slate-300 text-xs leading-relaxed">
                            <strong className="text-amber-400 font-bold block mb-1">
                                Condición de Impago en Modalidad Fraccionada:
                            </strong>
                            En caso de devolución o falta de pago del importe pendiente, la hoja de encargo puede prever una cantidad en concepto de gestión de impago y recobro, que se comunica al cliente antes de la firma.
                        </div>
                    </section>

                    {/* 5. HOJA DE ENCARGO Y GARANTÍAS DE SEGURIDAD */}
                    <section className="bg-gradient-to-r from-slate-900 via-trust-navy to-slate-900 p-8 md:p-12 rounded-3xl border border-white/10 shadow-2xl space-y-8">
                        <div className="max-w-3xl space-y-4">
                            <h2 className="text-3xl font-extrabold text-white tracking-tight">
                                Transparencia mediante Hoja de Encargo
                            </h2>
                            <p className="text-slate-300 text-base leading-relaxed">
                                Antes de formalizar la contratación, el cliente recibe por escrito su hoja de encargo (acuerdo de honorarios) donde figuran de forma transparente el servicio contratado, el alcance exacto de la intervención, el precio cerrado con desglose de IVA, los conceptos incluidos, los suplementos aplicables, la forma de pago elegida y las condiciones contractuales. Firma electrónica disponible para agilizar la asistencia inmediata de guardia.
                            </p>
                            <div className="pt-2">
                                <Link
                                    href="/acuerdo-honorarios"
                                    className="inline-flex items-center gap-2 bg-slate-950 hover:bg-slate-900 border border-prestige-gold/40 text-prestige-gold font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-colors shadow-md"
                                >
                                    <FileText className="w-4 h-4 text-prestige-gold" />
                                    Ver Modelo Oficial Estándar de Hoja de Encargo →
                                </Link>
                            </div>
                        </div>

                        {/* TRANSPARENCIA SOBRE EL RESULTADO (DEONTOLOGÍA ICAB) */}
                        <div className="bg-slate-950/80 p-6 rounded-2xl border border-prestige-gold/40 space-y-2 max-w-4xl">
                            <h3 className="text-sm font-bold text-prestige-gold uppercase tracking-wider flex items-center gap-2">
                                <Award className="w-4 h-4" />
                                Deontología Profesional y Transparencia sobre el Resultado
                            </h3>
                            <p className="text-slate-200 text-sm md:text-base leading-relaxed italic font-medium">
                                &ldquo;No se garantiza un resultado judicial concreto. La decisión final corresponde a los órganos judiciales y depende de las circunstancias y pruebas de cada caso.&rdquo;
                            </p>
                        </div>
                    </section>

                    {/* 6. VIGENCIA Y NOTA FISCAL FINAL */}
                    <section className="bg-slate-900/50 p-6 rounded-2xl border border-white/5 text-slate-300 text-xs leading-relaxed space-y-2">
                        <h3 className="font-bold text-slate-200 uppercase tracking-wider">
                            Vigencia y régimen fiscal
                        </h3>
                        <p>{disclaimerText}</p>
                    </section>

                    {/* 7. CTA DIRECTO DE ATENCIÓN DE GUARDIA */}
                    <section className="text-center bg-gradient-to-b from-slate-900 to-slate-950 p-10 rounded-3xl border border-prestige-gold/30 shadow-2xl space-y-6">
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                            ¿Has recibido una citación para Juicio Rápido?
                        </h2>
                        <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base">
                            Contacta de inmediato con la dirección jurídica de Autoridad Legal para fiscalizar tu atestado y concertar tu hoja de encargo con honorarios cerrados.
                        </p>
                        <div className="flex justify-center items-center">
                            <a
                                href={`tel:${PHONE_E164}`}
                                className="inline-flex items-center gap-3 bg-prestige-gold hover:bg-amber-400 text-trust-navy font-black py-4 px-8 rounded-xl shadow-lg shadow-prestige-gold/20 transition-all text-base"
                            >
                                <Phone className="w-5 h-5 fill-current" />
                                Llamar a Guardia 24h (+34 605 118 871)
                            </a>
                        </div>
                    </section>
                </div>
            </main>
        </>
    );
}
