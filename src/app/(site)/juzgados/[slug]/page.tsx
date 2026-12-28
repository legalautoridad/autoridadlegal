import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDistrictData, getPublishedDistrictSlugs } from '@/lib/db/district-content';
import {
    CONSULTAR_HONORARIOS_LABEL,
    formatEUR,
    formatEURCompact,
    getPublicPricing,
    getServicePricing,
    getSupplementByCode,
    renderPriceTokens,
} from '@/lib/pricing/public';
import { PriceDisclaimer } from '@/components/pricing/PriceDisclaimer';
import {
    CABECERA_TEXTOS,
    PASOS_QUE_HACER,
    AVISO_DETENIDO,
    PASOS_COMO_ES_JUICIO_RAPIDO,
    DELITOS_TARJETAS,
    joinListSpanish,
} from '@/lib/juicio-rapido/textos';
import { DistrictMunicipalitySection } from '@/components/juicio-rapido/DistrictMunicipalitySection';
import { GoogleMapsEmbed } from '@/components/media/GoogleMapsEmbed';
import { YouTubeFacade } from '@/components/media/YouTubeFacade';
import { PreferredSourceButton } from '@/components/PreferredSourceButton';
import { getVideoForPartido } from '@/data/videos';
import { buildVideoObjectJsonLd } from '@/lib/seo/video-jsonld';
import { Phone, MessageCircle, AlertTriangle, MapPin, ExternalLink, Building2, Scale, Clock, ShieldAlert } from 'lucide-react';
import { ReviewedBy } from '@/components/legal/ReviewedBy';
import ReactMarkdown from 'react-markdown';
import { DEFAULT_OG_IMAGE, PHONE_E164, WHATSAPP_URL } from '@/lib/config';

export const revalidate = 3600; // ISR 1 hour

interface PageProps {
    params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    return await getPublishedDistrictSlugs();
}

function buildMetaTitle(partido: string): string {
    const fullTitle = `Juicio rápido en ${partido}: qué hacer y juzgado de guardia | Autoridad Legal`;
    if (fullTitle.length > 70) {
        return `Juicio rápido en ${partido}: qué hacer y juzgado de guardia`;
    }
    return fullTitle;
}

function buildMetaDescription(partido: string, n: number): string {
    const munLabel = n === 1 ? '1 municipio' : `${n} municipios`;
    const fullDesc = `¿Te han parado o citado a juicio rápido en ${partido}? Qué hacer, tu juzgado de guardia (${munLabel}) y abogado penalista 24 h. Llama al 605 118 871.`;
    if (fullDesc.length <= 160) {
        return fullDesc;
    }
    return `¿Te han parado o citado a juicio rápido en ${partido}? Qué hacer, juzgado de guardia (${munLabel}) y abogado 24 h. Llama al 605 118 871.`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const data = await getDistrictData(slug);

    if (!data || !data.published) {
        return {};
    }

    const partido = data.court.judicialDistrict;
    const n = data.municipalities.length;
    const title = buildMetaTitle(partido);
    const description = buildMetaDescription(partido, n);
    const canonicalUrl = `https://www.autoridad.legal/juzgados/${slug}`;

    return {
        title,
        description,
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            siteName: 'Autoridad Legal',
            locale: 'es_ES',
            type: 'website',
            images: [
                {
                    url: DEFAULT_OG_IMAGE,
                    width: 1200,
                    height: 630,
                    alt: title,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [DEFAULT_OG_IMAGE],
        },
    };
}

export default async function JuzgadoDetailPage({ params }: PageProps) {
    const { slug } = await params;
    const [data, pricing] = await Promise.all([
        getDistrictData(slug),
        getPublicPricing(),
    ]);

    if (!data || !data.published) {
        return notFound();
    }

    const {
        court,
        courthouses,
        policeStations,
        municipalities,
        topMunicipalities,
        allMunicipalities,
        policeBodies,
        publicTransport,
        reviewedCourtFaqs,
    } = data;

    const partido = court.judicialDistrict;
    const oficial = court.officialName;
    const video = getVideoForPartido(slug);
    const n = municipalities.length;
    const canonicalUrl = `https://www.autoridad.legal/juzgados/${slug}`;
    const pageTitle = buildMetaTitle(partido);
    const pageDescription = buildMetaDescription(partido, n);

    // 1.1 Antetítulo
    const antetitulo =
        n <= 4
            ? `Partido judicial de ${partido} · ${joinListSpanish(
                  municipalities.map(m => m.name),
                  'y'
              )}`
            : `Partido judicial de ${partido} · ${n} municipios`;

    const basePenalSvc = pricing.available ? getServicePricing(pricing, 'alcoholemia') : null;
    const proSvc = pricing.available ? getServicePricing(pricing, 'profesionales') : null;
    const proSup = pricing.available ? getSupplementByCode(pricing, 'conductor_profesional') : null;
    const basePenal = basePenalSvc?.base ?? null;
    const proPenal = proSvc?.base ?? null;

    // 1.4 Línea de recargos desde la base de datos
    const recargosItems = [
        { code: 'reincidencia', suffix: '' },
        { code: 'no_conformidad', suffix: ' (no aplica a profesionales)' },
        { code: 'riesgo_prision', suffix: '' },
        { code: 'asistencia_detenido', suffix: '' },
    ]
        .map(({ code, suffix }) => {
            const sup = pricing.available ? getSupplementByCode(pricing, code) : null;
            if (!sup || sup.pricingMode !== 'fixed' || sup.amount === null) return null;
            const vatText =
                pricing.showVatInclusivePrice && sup.amountWithVat !== null
                    ? ` (con IVA: +${formatEUR(sup.amountWithVat)})`
                    : '';
            return `${sup.name} +${formatEURCompact(sup.amount)} + IVA${vatText}${suffix}`;
        })
        .filter((item): item is string => Boolean(item));
    const recargosLine =
        recargosItems.length > 0
            ? recargosItems.join(', ')
            : 'Suplementos tasados según circunstancias (consultar hoja de encargo)';

    // 1.5 Tarjetas prácticas (cada una solo si hay dato)
    const practicalCards: { title: string; content: string }[] = [];
    if (policeBodies.length > 0) {
        practicalCards.push({
            title: 'Quién interviene',
            content: `${joinListSpanish(policeBodies, 'y')}.`,
        });
    }
    if (court.practicalReviewed && court.atestadoInfo) {
        practicalCards.push({
            title: 'Dónde se tramita el atestado',
            content: court.atestadoInfo,
        });
    }
    if (court.practicalReviewed && court.hospitalContraste) {
        practicalCards.push({
            title: 'Prueba de contraste en sangre',
            content: court.hospitalContraste,
        });
    }
    if (court.practicalReviewed && court.depositoVehiculos) {
        practicalCards.push({
            title: 'Si te inmovilizan el vehículo',
            content: court.depositoVehiculos,
        });
    }

    // 1.7 FAQs (en orden estricto: 1. municipio si n > 1, 2. court_faqs reviewed, 3. precio desde fuente)
    const faqs: { question: string; answer: string }[] = [];

    if (n > 1) {
        const otroMunicipio =
            topMunicipalities.find(m => m.name.toLowerCase() !== partido.toLowerCase()) ||
            municipalities.find(m => m.name.toLowerCase() !== partido.toLowerCase()) ||
            municipalities[0];

        if (otroMunicipio) {
            faqs.push({
                question: `Me han parado en ${otroMunicipio.name}, ¿dónde es el juicio rápido?`,
                answer: `En el juzgado de guardia de ${partido} (${oficial}): ${otroMunicipio.name} pertenece al partido judicial de ${partido}.`,
            });
        }
    }

    reviewedCourtFaqs.forEach(row => {
        faqs.push({
            question: renderPriceTokens(row.question.trim(), pricing),
            answer: renderPriceTokens(row.answer.trim(), pricing),
        });
    });

    const proExplain =
        proSup?.amount !== null && proSup?.amount !== undefined && basePenal
            ? ` (${formatEURCompact(basePenal.amount)} + ${formatEURCompact(proSup.amount)} de suplemento + IVA)`
            : '';

    faqs.push({
        question: `¿Cuánto cuesta un abogado para el juicio rápido en ${partido}?`,
        answer: basePenal
            ? `${formatEURCompact(basePenal.amount)} + IVA${
                  pricing.showVatInclusivePrice ? ` (Total con IVA: ${formatEUR(basePenal.amountWithVat)})` : ''
              }, procurador de los tribunales incluido, para el supuesto base en alcoholemia, drogas, velocidad y sin carnet${
                  proPenal
                      ? `; ${formatEURCompact(proPenal.amount)} + IVA${
                            pricing.showVatInclusivePrice
                                ? ` (Total con IVA: ${formatEUR(proPenal.amountWithVat)})`
                                : ''
                        } para conductores profesionales${proExplain}`
                      : ''
              }. Los suplementos están tasados y se comunican por escrito y por adelantado.`
            : `${CONSULTAR_HONORARIOS_LABEL}. Los honorarios y suplementos tasados se comunican siempre por escrito en la hoja de encargo previa.`,
    });

    // PASO 2: JSON-LD en un único @graph (sin crear Organization ni Person nuevos)
    const courthouseNode: Record<string, any> = {
        '@type': 'Courthouse',
        '@id': `${canonicalUrl}#courthouse`,
        name: oficial,
    };
    if (court.address) {
        courthouseNode.address = {
            '@type': 'PostalAddress',
            streetAddress: court.address,
            addressLocality: partido,
            addressRegion: 'Barcelona',
            addressCountry: 'ES',
        };
    }
    if (court.gpsCoords) {
        courthouseNode.geo = {
            '@type': 'GeoCoordinates',
            latitude: court.gpsCoords.lat,
            longitude: court.gpsCoords.lng,
        };
    }

    const webPageNode: Record<string, any> = {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: pageTitle,
        description: pageDescription,
        inLanguage: 'es',
        isPartOf: {
            '@id': 'https://www.autoridad.legal/#website',
        },
        provider: {
            '@id': 'https://www.autoridad.legal/#organization',
        },
        publisher: {
            '@id': 'https://www.autoridad.legal/#organization',
        },
        breadcrumb: {
            '@id': `${canonicalUrl}#breadcrumb`,
        },
        about: courthouseNode,
        areaServed: municipalities.map(m => ({
            '@type': 'City',
            name: m.name,
        })),
    };

    if (court.practicalReviewed && court.lastReviewed) {
        webPageNode.dateModified = court.lastReviewed;
        webPageNode.lastReviewed = court.lastReviewed;
        webPageNode.reviewedBy = {
            '@id': 'https://www.gimenezolavarriaga.abogado/#person',
        };
    }

    const videoNode: Record<string, any> | null = video
        ? buildVideoObjectJsonLd(video, canonicalUrl)
        : null;

    if (videoNode) {
        webPageNode.video = {
            '@id': videoNode['@id'],
        };
    }

    const jsonLdGraph = {
        '@context': 'https://schema.org',
        '@graph': [
            webPageNode,
            {
                '@type': 'BreadcrumbList',
                '@id': `${canonicalUrl}#breadcrumb`,
                itemListElement: [
                    {
                        '@type': 'ListItem',
                        position: 1,
                        name: 'Inicio',
                        item: 'https://www.autoridad.legal',
                    },
                    {
                        '@type': 'ListItem',
                        position: 2,
                        name: 'Juicio rápido',
                        item: 'https://www.autoridad.legal/juzgados',
                    },
                    {
                        '@type': 'ListItem',
                        position: 3,
                        name: partido,
                        item: canonicalUrl,
                    },
                ],
            },
            {
                '@type': 'FAQPage',
                '@id': `${canonicalUrl}#faq`,
                mainEntity: faqs.map(faq => ({
                    '@type': 'Question',
                    name: faq.question,
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: faq.answer,
                    },
                })),
            },
            ...(videoNode ? [videoNode] : []),
        ],
    };

    const googleMapsQuery = encodeURIComponent(
        court.address ? `${oficial}, ${court.address}` : oficial
    );
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${googleMapsQuery}`;
    const mapEmbedUrl = court.gpsCoords
        ? `https://www.openstreetmap.org/export/embed.html?bbox=${court.gpsCoords.lng - 0.006}%2C${court.gpsCoords.lat - 0.004}%2C${court.gpsCoords.lng + 0.006}%2C${court.gpsCoords.lat + 0.004}&layer=mapnik&marker=${court.gpsCoords.lat}%2C${court.gpsCoords.lng}`
        : null;

    const formattedCourtPhone = court.phone ? court.phone.replace(/^\+34\s*/, '').trim() : null;

    return (
        <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
            />

            {/* 1.1 CABECERA (fondo oscuro, primera pantalla) */}
            <section className="bg-slate-900 text-white pt-6 pb-12 md:py-16 border-b border-slate-800">
                <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-8">
                    {/* Migas */}
                    <nav aria-label="Ruta de navegación" className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                        <Link href="/" className="underline hover:text-white transition-colors">
                            Inicio
                        </Link>
                        <span aria-hidden="true">›</span>
                        <Link href="/juzgados" className="underline hover:text-white transition-colors">
                            Juicio rápido
                        </Link>
                        <span aria-hidden="true">›</span>
                        <span className="text-slate-200 font-medium">{partido}</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        {/* Left Column: Antetítulo, H1, Entradilla, CTAs, Firma */}
                        <div className="lg:col-span-7 space-y-6">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#ffe088] leading-relaxed">
                                {antetitulo}
                            </p>

                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
                                Juicio rápido en {partido}: qué hacer si te han parado o citado
                            </h1>

                            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                                {CABECERA_TEXTOS.entradillaPartido(partido)}
                            </p>

                            {/* Botones CTA */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                                <a
                                    href={`tel:${PHONE_E164}`}
                                    className="min-h-[48px] px-6 py-3.5 rounded-xl bg-[#ffe088] hover:bg-amber-300 text-slate-900 font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 shadow-lg transition-colors"
                                >
                                    <Phone className="w-4 h-4 shrink-0" />
                                    <span>{CABECERA_TEXTOS.ctaPrimaryLabel}</span>
                                </a>

                                <a
                                    href={WHATSAPP_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[48px] px-5 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#34e275] active:bg-[#1ebe5d] text-[#052e16] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
                                >
                                    <MessageCircle className="w-4 h-4 shrink-0 text-[#052e16]" />
                                    <span>{CABECERA_TEXTOS.ctaSecondaryLabel}</span>
                                </a>
                            </div>

                            <p className="text-xs text-slate-400 leading-relaxed">
                                {CABECERA_TEXTOS.lawyerLine}
                            </p>

                            {court.practicalReviewed && court.lastReviewed && (
                                <div className="pt-2">
                                    <ReviewedBy date={court.lastReviewed} />
                                </div>
                            )}
                        </div>

                        {/* Right Column: Tarjeta blanca "Qué hacer, paso a paso" */}
                        <div className="lg:col-span-5 w-full">
                            <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
                                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                                    {CABECERA_TEXTOS.stepsCardTitle}
                                </h2>

                                <ol className="space-y-4">
                                    {PASOS_QUE_HACER.map(step => (
                                        <li key={step.number} className="flex items-start gap-3.5">
                                            <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                                {step.number}
                                            </span>
                                            <div className="text-xs sm:text-sm leading-relaxed text-slate-600">
                                                <strong className="font-bold text-slate-900 block">
                                                    {step.title}
                                                </strong>
                                                {step.hasCourtAnchor ? (
                                                    <span>
                                                        En el{' '}
                                                        <a
                                                            href="#juzgado"
                                                            className="underline font-semibold text-slate-900 hover:text-slate-700"
                                                        >
                                                            juzgado de guardia de {partido}
                                                        </a>
                                                        , {step.description}
                                                    </span>
                                                ) : (
                                                    <span>{step.description}</span>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ol>

                                {/* Aviso de detenido dentro de la tarjeta */}
                                <div className="bg-amber-50 border border-amber-200/90 rounded-xl p-4 text-xs sm:text-sm text-amber-950 leading-relaxed flex items-start gap-2.5">
                                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                                    <p>
                                        <strong className="font-bold">{AVISO_DETENIDO.boldLead}</strong>{' '}
                                        {AVISO_DETENIDO.beforePhone}
                                        <a
                                            href={AVISO_DETENIDO.phoneHref}
                                            className="font-bold underline text-amber-950 hover:text-amber-800"
                                        >
                                            {AVISO_DETENIDO.phoneDisplay}
                                        </a>
                                        {AVISO_DETENIDO.afterPhone}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <main>
                {/* 1.2 "¿Es este tu juzgado de guardia?" (fondo blanco) */}
                <DistrictMunicipalitySection
                    partido={partido}
                    oficial={oficial}
                    currentCourtSlug={slug}
                    municipalities={municipalities}
                    topMunicipalities={topMunicipalities}
                    allMunicipalities={allMunicipalities}
                />

                {/* 1.25 Vídeo explicativo del partido judicial (si existe vídeo configurado) */}
                {video && (
                    <YouTubeFacade
                        video={video}
                        partidoName={partido}
                    />
                )}

                {slug === 'hospitalet-de-llobregat' && (
                    <section className="bg-slate-50 text-slate-900 border-b border-slate-200 py-8">
                        <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-3">
                            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
                                Más vídeos grabados en el juzgado
                            </h2>
                            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                                <li>
                                    <Link href="/alcoholemia" className="font-semibold text-slate-900 underline hover:text-amber-700">
                                        Vídeo: juicio rápido por alcoholemia en L&apos;Hospitalet
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/drogas" className="font-semibold text-slate-900 underline hover:text-amber-700">
                                        Vídeo: juicio rápido por drogas en L&apos;Hospitalet
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/velocidad" className="font-semibold text-slate-900 underline hover:text-amber-700">
                                        Vídeo: exceso de velocidad en L&apos;Hospitalet
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/profesionales" className="font-semibold text-slate-900 underline hover:text-amber-700">
                                        Vídeo: juicio rápido a transportistas en L&apos;Hospitalet
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </section>
                )}

                {/* 1.3 "Cómo es un juicio rápido" (fondo slate-50) */}
                <section className="bg-slate-50 text-slate-900 border-b border-slate-200 py-12 md:py-16">
                    <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                        <div className="space-y-2 max-w-3xl">
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                Cómo es un juicio rápido
                            </h2>
                            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                El procedimiento para los delitos contra la seguridad vial cuando la policía identifica al conductor en el momento.
                            </p>
                        </div>

                        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                            {PASOS_COMO_ES_JUICIO_RAPIDO.map(paso => (
                                <li
                                    key={paso.number}
                                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 shadow-xs"
                                >
                                    <span className="text-xs font-bold text-slate-400 block">
                                        {paso.number}
                                    </span>
                                    <h3 className="text-base font-extrabold text-slate-900">
                                        {paso.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                        {paso.description}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* 1.4 "Tu caso en {partido}, según el delito" (fondo blanco) */}
                <section className="bg-white text-slate-900 border-b border-slate-200 py-12 md:py-16">
                    <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                        <div className="space-y-2 max-w-3xl">
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                Tu caso en {partido}, según el delito
                            </h2>
                            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                {basePenal ? (
                                    <>
                                        Honorarios cerrados de{' '}
                                        <strong>{formatEURCompact(basePenal.amount)} + IVA</strong>
                                        {pricing.showVatInclusivePrice
                                            ? ` (Total con IVA: ${formatEUR(basePenal.amountWithVat)})`
                                            : ''}{' '}
                                        con procurador incluido para el supuesto base (juicio rápido con conformidad). Los casos más complejos llevan suplementos tasados, comunicados por escrito y por adelantado.
                                    </>
                                ) : (
                                    `${CONSULTAR_HONORARIOS_LABEL}. Los honorarios y suplementos se comunican por escrito en la hoja de encargo.`
                                )}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {DELITOS_TARJETAS.map(delito => {
                                const cardSvc = pricing.available
                                    ? getServicePricing(pricing, delito.slug)
                                    : null;
                                const cardBase = cardSvc?.base ?? null;
                                return (
                                    <div
                                        key={delito.slug}
                                        className="bg-slate-50/70 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                                    >
                                        <div className="space-y-1.5">
                                            <h3 className="text-base font-extrabold text-slate-900">
                                                {delito.title}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                                {delito.summary}
                                            </p>
                                        </div>

                                        <div className="space-y-2 pt-1">
                                            {cardBase ? (
                                                <div>
                                                    <p className="text-xl font-black text-slate-900">
                                                        {formatEURCompact(cardBase.amount)}{' '}
                                                        <span className="text-xs font-semibold uppercase text-slate-600">
                                                            + IVA
                                                        </span>
                                                    </p>
                                                    {pricing.showVatInclusivePrice && (
                                                        <p className="text-xs text-slate-600">
                                                            Total con IVA: {formatEUR(cardBase.amountWithVat)}
                                                        </p>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-base font-bold text-slate-700">
                                                    {CONSULTAR_HONORARIOS_LABEL}
                                                </p>
                                            )}
                                            <Link
                                                href={delito.href}
                                                className="inline-block text-xs sm:text-sm font-bold text-slate-900 underline hover:text-slate-700 py-1"
                                            >
                                                {delito.linkLabelPrefix} en {partido} →
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                            Recargos: {recargosLine}.{' '}
                            <Link
                                href="/honorarios"
                                className="font-bold text-slate-900 underline hover:text-slate-700"
                            >
                                Ver honorarios completos
                            </Link>
                        </p>

                        <PriceDisclaimer
                            validFromDisplay={
                                basePenal?.validFromDisplay ??
                                (pricing.available ? pricing.validFromDisplay : null)
                            }
                            className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-4"
                        />

                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                            Si tu caso no es delito pero te pueden quitar puntos, consulta el{' '}
                            <Link
                                href="/defensa-puntos-carnet"
                                className="font-bold text-slate-900 underline hover:text-slate-700"
                            >
                                recurso de multas y defensa de los puntos del carnet
                            </Link>
                            .
                        </p>
                    </div>
                </section>

                {/* 1.5 "Si te han parado en el partido judicial de {partido}" (fondo slate-50) */}
                {practicalCards.length > 0 && (
                    <section className="bg-slate-50 text-slate-900 border-b border-slate-200 py-12 md:py-16">
                        <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                Si te han parado en el partido judicial de {partido}
                            </h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {practicalCards.map(card => (
                                    <div
                                        key={card.title}
                                        className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 shadow-xs"
                                    >
                                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                                            {card.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                            {card.content}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* 1.6 "El juzgado de guardia de {partido}" (id="juzgado", fondo blanco) */}
                <section
                    id="juzgado"
                    className="bg-white text-slate-900 border-b border-slate-200 py-12 md:py-16 scroll-mt-24"
                >
                    <div className="max-w-6xl mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        <div className="lg:col-span-6 space-y-6">
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                El juzgado de guardia de {partido}
                            </h2>

                            <dl className="space-y-4 text-sm sm:text-base">
                                <div className="space-y-0.5">
                                    <dt className="font-bold text-slate-900">Nombre oficial</dt>
                                    <dd className="text-slate-600">{oficial} — servicio de guardia</dd>
                                </div>

                                {court.address && (
                                    <div className="space-y-0.5">
                                        <dt className="font-bold text-slate-900">Dirección principal</dt>
                                        <dd className="text-slate-600">{court.address}</dd>
                                    </div>
                                )}

                                {court.phoneGuardia && (
                                    <div className="space-y-0.5">
                                        <dt className="font-bold text-emerald-800 flex items-center gap-1.5">
                                            <Phone className="w-4 h-4 text-emerald-600" />
                                            <span>Teléfono de guardia del juzgado</span>
                                        </dt>
                                        <dd className="text-emerald-900 font-semibold">{court.phoneGuardia} · servicio permanente</dd>
                                    </div>
                                )}

                                {formattedCourtPhone && (
                                    <div className="space-y-0.5">
                                        <dt className="font-bold text-slate-900">Teléfono general</dt>
                                        <dd className="text-slate-600">
                                            {formattedCourtPhone} · atención general de secretaría
                                        </dd>
                                    </div>
                                )}

                                {court.fiscaliaAddress && (
                                    <div className="space-y-0.5">
                                        <dt className="font-bold text-slate-900">Fiscalía</dt>
                                        <dd className="text-slate-600">{court.fiscaliaAddress}</dd>
                                    </div>
                                )}

                                {publicTransport.length > 0 && (
                                    <div className="space-y-0.5">
                                        <dt className="font-bold text-slate-900">Cómo llegar</dt>
                                        <dd className="text-slate-600">{publicTransport.join(' · ')}</dd>
                                    </div>
                                )}
                            </dl>

                            {/* Sedes y edificios judiciales */}
                            {courthouses.length > 0 && (
                                <div className="space-y-3 pt-2">
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                                        <Building2 className="w-4 h-4 text-slate-600" />
                                        <span>Sedes del tribunal en {partido}</span>
                                    </h3>
                                    <div className="space-y-2.5">
                                        {courthouses.map(ch => (
                                            <div key={ch.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-1">
                                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                                    <strong className="font-bold text-slate-900">{ch.buildingName}</strong>
                                                    {ch.isGuardService && (
                                                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                                            Sede de guardia
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-slate-600">{ch.address}</p>
                                                {ch.sectionsHosted.length > 0 && (
                                                    <ul className="text-slate-500 text-xs list-disc list-inside pt-1 space-y-0.5">
                                                        {ch.sectionsHosted.map((sec, sIdx) => (
                                                            <li key={sIdx}>{sec}</li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Organización bajo LO 1/2025 */}
                            {court.efficiencyData && (
                                <div className="pt-2 text-xs text-slate-500 space-y-1.5 border-t border-slate-100">
                                    {court.efficiencyData.reforma && (
                                        <p className="leading-relaxed">
                                            <strong className="font-semibold text-slate-700">Organización judicial: </strong>
                                            {court.efficiencyData.reforma}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="lg:col-span-6 w-full space-y-3">
                            {mapEmbedUrl ? (
                                <div className="w-full h-64 sm:h-72 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                                    <GoogleMapsEmbed
                                        title={`Mapa del ${oficial}`}
                                        embedUrl={mapEmbedUrl}
                                        address={court.address}
                                    />
                                </div>
                            ) : (
                                <div className="w-full h-56 rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center p-6 text-center">
                                    <p className="text-sm text-slate-600">
                                        {oficial}
                                        {court.address ? ` — ${court.address}` : ''}
                                    </p>
                                </div>
                            )}
                            <div>
                                <a
                                    href={googleMapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 underline hover:text-slate-700 py-1"
                                >
                                    <MapPin className="w-4 h-4 shrink-0" />
                                    <span>Abrir ubicación en Google Maps</span>
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                </a>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Protocolo de guardia */}
                {court.protocoloGuardia && (
                    <section className="bg-slate-50 text-slate-900 border-b border-slate-200 py-12 md:py-16">
                        <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                            <div className="space-y-2 max-w-3xl">
                                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                    Cómo funciona la guardia en {partido}
                                </h2>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Procedimiento de tramitación urgente para detenidos y citados en el servicio de guardia de este partido judicial.
                                </p>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-xs space-y-3">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
                                    <Clock className="w-4 h-4 text-amber-600" />
                                    <span>Protocolo y cronología de guardia</span>
                                </div>
                                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                                    {court.protocoloGuardia}
                                </p>
                            </div>
                        </div>
                    </section>
                )}

                {/* Criterios habituales de la fiscalía */}
                {court.prosecutorCriteria && (
                    <section className="bg-white text-slate-900 border-b border-slate-200 py-12 md:py-16">
                        <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                            <div className="space-y-2 max-w-3xl">
                                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                    Criterios habituales de la fiscalía en {partido}
                                </h2>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Criterios y prácticas observadas por el ministerio fiscal en la tramitación de juicios rápidos por delitos contra la seguridad vial.
                                </p>
                            </div>
                            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 md:p-8 shadow-xs space-y-3">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                                    <Scale className="w-4 h-4 text-slate-700" />
                                    <span>Criterio acusatorio y conformidades</span>
                                </div>
                                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                                    {court.prosecutorCriteria}
                                </p>
                            </div>
                        </div>
                    </section>
                )}

                {/* Lo que conviene saber del juzgado (Notas locales redactadas por el letrado) */}
                {court.localNotesMd && (
                    <section className="bg-slate-50 text-slate-900 border-b border-slate-200 py-12 md:py-16">
                        <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                            <div className="space-y-2 max-w-3xl">
                                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                    Lo que conviene saber del juzgado de {partido}
                                </h2>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Observaciones prácticas directas sobre sedes, accesos y operativa policial en el partido judicial.
                                </p>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-xs text-sm sm:text-base text-slate-700 leading-relaxed space-y-4">
                                <ReactMarkdown
                                    components={{
                                        h3: ({ children }) => <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-4 first:mt-0">{children}</h3>,
                                        p: ({ children }) => <p className="leading-relaxed">{children}</p>,
                                        ul: ({ children }) => <ul className="list-disc list-inside space-y-1.5 pl-2">{children}</ul>,
                                        ol: ({ children }) => <ol className="list-decimal list-inside space-y-1.5 pl-2">{children}</ol>,
                                        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                                        strong: ({ children }) => <strong className="font-bold text-slate-900">{children}</strong>,
                                    }}
                                >
                                    {court.localNotesMd}
                                </ReactMarkdown>
                            </div>
                        </div>
                    </section>
                )}

                {/* Comisarías de policía para la familia de un detenido */}
                {policeStations.length > 0 && (
                    <section className="bg-white text-slate-900 border-b border-slate-200 py-12 md:py-16">
                        <div className="max-w-6xl mx-auto px-4 md:px-8 space-y-6">
                            <div className="space-y-2 max-w-3xl">
                                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                                    Comisarías y asistencia al detenido en {partido}
                                </h2>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Si un conductor ha sido detenido o citado por la policía, estas son las comisarías y jefaturas de referencia del partido judicial donde se instruyen los atestados de seguridad vial antes de pasar al juzgado de guardia:
                                </p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {policeStations.map(station => (
                                    <div key={station.id} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
                                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                                            <ShieldAlert className="w-4 h-4 text-slate-600 shrink-0" />
                                            <span>{station.name}</span>
                                        </h3>
                                        {station.details && (
                                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                                {station.details}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* 1.7 "Preguntas frecuentes sobre el juicio rápido en {partido}" (fondo slate-50) */}
                <section className="bg-slate-50 text-slate-900 border-b border-slate-200 py-12 md:py-16">
                    <div className="max-w-3xl mx-auto px-4 md:px-8 space-y-6">
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                            Preguntas frecuentes sobre el juicio rápido en {partido}
                        </h2>

                        <div className="space-y-3">
                            {faqs.map((faq, idx) => (
                                <details
                                    key={faq.question}
                                    open={idx === 0}
                                    className="group bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
                                >
                                    <summary className="font-bold text-slate-900 text-sm sm:text-base cursor-pointer list-none flex items-center justify-between gap-3">
                                        <span>{faq.question}</span>
                                        <span
                                            aria-hidden="true"
                                            className="text-slate-400 text-xs transition-transform group-open:rotate-180 shrink-0"
                                        >
                                            ▼
                                        </span>
                                    </summary>
                                    <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                                        {faq.answer}
                                    </p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Fuente preferida en Google */}
                <section className="bg-slate-50 border-b border-slate-200 py-8">
                    <div className="max-w-4xl mx-auto px-4 md:px-8">
                        <PreferredSourceButton withLeadIn theme="light" />
                    </div>
                </section>

                {/* 1.8 CTA final (fondo oscuro) */}
                <section className="bg-slate-900 text-white py-12 md:py-14">
                    <div className="max-w-6xl mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                        <div className="space-y-1.5">
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                                ¿Te han citado a juicio rápido en {partido}?
                            </h2>
                            <p className="text-sm sm:text-base text-slate-300">
                                Llámanos ahora y preparamos tu defensa antes de la fecha.
                            </p>
                        </div>

                        <a
                            href={`tel:${PHONE_E164}`}
                            className="w-full sm:w-auto min-h-[48px] px-6 py-3.5 rounded-xl bg-[#ffe088] hover:bg-amber-300 text-slate-900 font-bold text-sm sm:text-base text-center inline-flex items-center justify-center shrink-0 transition-colors"
                        >
                            Llamar al 605 118 871
                        </a>
                    </div>
                </section>
            </main>
        </div>
    );
}
