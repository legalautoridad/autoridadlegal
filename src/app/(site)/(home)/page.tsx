import type { Metadata } from "next";
import { PHONE_E164, PHONE_DISPLAY, DEFAULT_OG_IMAGE } from "@/lib/config";
import {
    CONSULTAR_HONORARIOS_LABEL,
    formatEUR,
    formatEURCompact,
    getPublicPricing,
    getServicePricing,
    getSupplementByCode,
    renderPriceTokens,
} from "@/lib/pricing/public";
import { PriceDisclaimer } from "@/components/pricing/PriceDisclaimer";
import Link from "next/link";
import { YouTubeEmbed } from "@/components/media/YouTubeEmbed";
import { YouTubeFacade } from "@/components/media/YouTubeFacade";
import { getVideoForPage } from "@/data/videos";
import { PARTIDOS_JUDICIALES } from "@/lib/db/city-court-map";
import { getHomepageFaqs } from "@/lib/db/homepage-faqs";
import {
    Gavel,
    ShieldCheck,
    Clock,
    Linkedin,
    GraduationCap,
    ChevronDown,
    CheckCircle2,
    ArrowRight,
    Building2,
    Scale
} from "lucide-react";

export const revalidate = 3600; // ISR revalidation for homepage FAQs

export async function generateMetadata(): Promise<Metadata> {
    const pricing = await getPublicPricing();
    const base = pricing.available ? getServicePricing(pricing, "alcoholemia")?.base : null;
    const description = base
        ? `Abogado penalista 24 h en Barcelona para alcoholemia, drogas, velocidad y sin carnet. Juicio rápido: ${formatEURCompact(base.amount)} + IVA, procurador incluido.`
        : "Abogado penalista 24 h en Barcelona para alcoholemia, drogas, velocidad y sin carnet. Juicio rápido con honorarios cerrados por escrito.";

    return {
        title: "Abogado de Urgencia por Delitos contra la Seguridad Vial en Barcelona | 24h",
        description,
        alternates: {
            canonical: "https://www.autoridad.legal/",
        },
        openGraph: {
            type: "website",
            locale: "es_ES",
            url: "https://www.autoridad.legal/",
            siteName: "Autoridad Legal",
            title: "Abogado de Urgencia por Delitos contra la Seguridad Vial en Barcelona | 24h",
            description,
            images: [
                {
                    url: DEFAULT_OG_IMAGE,
                    width: 1200,
                    height: 630,
                    alt: "Autoridad Legal - Abogado de Urgencia 24h",
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: "Abogado de Urgencia por Delitos contra la Seguridad Vial en Barcelona | 24h",
            description,
            images: [DEFAULT_OG_IMAGE],
        },
    };
}

export default async function MarketingPage() {
    // Fetch brand FAQs and pricing from DB dynamically (strict SSR)
    const [rawHomepageFaqs, pricing] = await Promise.all([
        getHomepageFaqs(),
        getPublicPricing(),
    ]);
    const homepageFaqs = rawHomepageFaqs.map((faq) => ({
        ...faq,
        question: renderPriceTokens(faq.question, pricing),
        answer: renderPriceTokens(faq.answer, pricing),
    }));
    const baseSvc = pricing.available ? getServicePricing(pricing, "alcoholemia") : null;
    const proSvc = pricing.available ? getServicePricing(pricing, "profesionales") : null;
    const proSup = pricing.available ? getSupplementByCode(pricing, "conductor_profesional") : null;
    const basePrice = baseSvc?.base ?? null;
    const proPrice = proSvc?.base ?? null;
    const homeVideo = getVideoForPage("/");

    return (
        <main className="min-h-screen bg-surface-ice text-legal-ink font-sans flex flex-col items-center">

            {/* HERO SECTION */}
            <section className="w-full bg-trust-navy text-white py-16 md:py-24 border-b border-prestige-gold/20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1/3 h-full bg-prestige-gold/5 skew-x-12 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-1/4 h-full bg-white/2 skew-x-12 pointer-events-none"></div>

                <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-12 items-center relative z-10">
                    {/* Hero Left Content */}
                    <div className="md:col-span-7 space-y-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-prestige-gold/10 border border-prestige-gold/30 text-prestige-gold text-xs font-bold uppercase tracking-wider">
                            <CheckCircle2 className="w-4 h-4 text-prestige-gold shrink-0" />
                            Defensa Penal de Tráfico 24 Horas
                        </div>
                        <h1 className="font-headline-xl text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-tight">
                            Abogado de Urgencia para Delitos Contra la Seguridad Vial
                        </h1>
                        <p className="font-body-lg text-lg sm:text-xl text-white/90 leading-relaxed max-w-2xl">
                            Especialistas en la defensa técnica de delitos de tráfico. Actuamos con urgencia para proteger tus derechos y minimizar consecuencias penales.
                        </p>
                    </div>

                    {/* Hero Right Column: YouTube Video & Pricing Text */}
                    <div className="md:col-span-5 flex flex-col items-center">
                        <div className="relative w-full max-w-md lg:max-w-lg aspect-video rounded-2xl overflow-hidden shadow-2xl border border-prestige-gold/30 bg-slate-950">
                            <YouTubeEmbed
                                videoId="DwJMpDn_URY"
                                title="CITACIÓN A JUICIO RÁPIDO: Cómo defender tu carné y tu empleo - Santiago Giménez Olavarriaga"
                            />
                        </div>

                        {/* Anchor Text - Closer */}
                        <div className="mt-4 bg-white/5 border border-prestige-gold/20 p-4 rounded-xl text-center text-sm text-white/95 w-full max-w-md lg:max-w-lg leading-relaxed shadow-lg space-y-1.5">
                            {basePrice ? (
                                <>
                                    <p>
                                        Honorarios cerrados de{' '}
                                        <strong className="text-prestige-gold text-lg">
                                            {formatEURCompact(basePrice.amount)} + IVA
                                        </strong>{' '}
                                        para el supuesto base (procurador de los tribunales incluido
                                        {proPrice
                                            ? `; ${formatEURCompact(proPrice.amount)} + IVA para conductores profesionales`
                                            : ''}
                                        ).
                                    </p>
                                    {pricing.showVatInclusivePrice && (
                                        <p className="text-xs text-slate-300">
                                            Total con IVA: {formatEUR(basePrice.amountWithVat)}
                                            {proPrice ? ` · Profesionales: ${formatEUR(proPrice.amountWithVat)}` : ''}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <p>
                                    Honorarios cerrados por escrito:{' '}
                                    <strong className="text-prestige-gold">{CONSULTAR_HONORARIOS_LABEL}</strong>.
                                </p>
                            )}
                            <p className="text-xs text-white/85">
                                Sistema de pago seguro en custodia: los fondos solo se liberan tras la actuación judicial. Financiación hasta 12 meses.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* TRUST SIGNALS ROW */}
            <section className="w-full bg-surface-low border-b border-outline-variant/30 py-8 text-trust-navy">
                <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-wrap justify-around items-center gap-6 text-center">
                    <div className="flex items-center gap-3 justify-center">
                        <Gavel className="w-6 h-6 text-prestige-gold shrink-0" />
                        <span className="font-headline-md text-sm font-bold tracking-tight">Juicios Rápidos Inmediatos</span>
                    </div>
                    <div className="flex items-center gap-3 justify-center">
                        <ShieldCheck className="w-6 h-6 text-prestige-gold shrink-0" />
                        <span className="font-headline-md text-sm font-bold tracking-tight">Pago en Custodia Seguro</span>
                    </div>
                    <div className="flex items-center gap-3 justify-center">
                        <Clock className="w-6 h-6 text-prestige-gold shrink-0" />
                        <span className="font-headline-md text-sm font-bold tracking-tight">Abogado de Guardia 24/7</span>
                    </div>
                </div>
            </section>

            {/* VALUE PROPOSITION ARTICLE */}
            <article className="w-full max-w-4xl px-6 py-16 md:py-20 space-y-6">
                <h2 className="text-3xl md:text-4xl font-extrabold text-trust-navy border-l-4 border-prestige-gold pl-4 tracking-tight">
                    Defensa Premium frente a Juicios Rápidos
                </h2>
                <p className="font-body-lg text-lg text-slate-700 leading-relaxed">
                    {basePrice && proPrice ? (
                        <>
                            Ofrecemos una defensa penal integral con precio cerrado de{' '}
                            <strong>{formatEURCompact(basePrice.amount)} + IVA</strong>
                            {pricing.showVatInclusivePrice
                                ? ` (Total con IVA: ${formatEUR(basePrice.amountWithVat)})`
                                : ''}{' '}
                            con procurador incluido para el supuesto base y{' '}
                            <strong>{formatEURCompact(proPrice.amount)} + IVA</strong>
                            {pricing.showVatInclusivePrice
                                ? ` (Total con IVA: ${formatEUR(proPrice.amountWithVat)})`
                                : ''}{' '}
                            para conductores profesionales
                            {proSup?.amount !== null && proSup?.amount !== undefined
                                ? ` (suplemento de +${formatEURCompact(proSup.amount)} + IVA)`
                                : ''}
                            .
                        </>
                    ) : (
                        <>Ofrecemos una defensa penal integral con precio cerrado por escrito ({CONSULTAR_HONORARIOS_LABEL}).</>
                    )}{' '}
                    Los supuestos de mayor complejidad llevan suplementos fijos y tasados, comunicados siempre por escrito y por adelantado. Utilizamos un sistema de depósito seguro donde el pago se custodia y solo se libera al finalizar el procedimiento judicial, ofreciendo máxima transparencia y financiación flexible hasta doce meses.
                </p>
                <PriceDisclaimer
                    validFromDisplay={
                        basePrice?.validFromDisplay ??
                        (pricing.available ? pricing.validFromDisplay : null)
                    }
                    className="text-xs text-slate-600 leading-relaxed"
                />
            </article>

            {homeVideo && (
                <div className="w-full">
                    <YouTubeFacade video={homeVideo} />
                </div>
            )}

            {/* SERVICIOS DE DEFENSA */}
            <section className="w-full max-w-6xl px-6 pb-16 space-y-8">
                <div className="border-l-4 border-prestige-gold pl-4 space-y-2">
                    <span className="text-prestige-gold text-xs font-bold uppercase tracking-widest">Especialidades</span>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-trust-navy tracking-tight">
                        Servicios de Defensa en Tráfico y Seguridad Vial
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Link href="/alcoholemia" className="group p-6 rounded-2xl bg-white border border-outline-variant/30 hover:border-prestige-gold/50 transition-all shadow-sm hover:shadow-md">
                        <h3 className="text-lg font-bold text-trust-navy group-hover:text-prestige-gold transition-colors">Juicio Rápido por Alcoholemia</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">Defensa penal por alcoholemia (art. 379.2 CP). Asistencia de guardia 24 h en comisarías y juzgados.</p>
                        <span className="text-xs font-bold text-prestige-gold mt-4 inline-flex items-center gap-1">Ver servicio →</span>
                    </Link>

                    <Link href="/drogas" className="group p-6 rounded-2xl bg-white border border-outline-variant/30 hover:border-prestige-gold/50 transition-all shadow-sm hover:shadow-md">
                        <h3 className="text-lg font-bold text-trust-navy group-hover:text-prestige-gold transition-colors">Juicio Rápido por Drogas</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">Defensa penal por test salival indiciario y analítica de sangre (art. 379.2 CP).</p>
                        <span className="text-xs font-bold text-prestige-gold mt-4 inline-flex items-center gap-1">Ver servicio →</span>
                    </Link>

                    <Link href="/sin-carnet" className="group p-6 rounded-2xl bg-white border border-outline-variant/30 hover:border-prestige-gold/50 transition-all shadow-sm hover:shadow-md">
                        <h3 className="text-lg font-bold text-trust-navy group-hover:text-prestige-gold transition-colors">Conducción Sin Carnet</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">Defensa penal por pérdida de vigencia o privación judicial (art. 384 CP).</p>
                        <span className="text-xs font-bold text-prestige-gold mt-4 inline-flex items-center gap-1">Ver servicio →</span>
                    </Link>

                    <Link href="/velocidad" className="group p-6 rounded-2xl bg-white border border-outline-variant/30 hover:border-prestige-gold/50 transition-all shadow-sm hover:shadow-md">
                        <h3 className="text-lg font-bold text-trust-navy group-hover:text-prestige-gold transition-colors">Delito de Exceso de Velocidad</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">Defensa penal por cinemómetro y márgenes de error metrológicos (art. 379.1 CP).</p>
                        <span className="text-xs font-bold text-prestige-gold mt-4 inline-flex items-center gap-1">Ver servicio →</span>
                    </Link>

                    <Link href="/profesionales" className="group p-6 rounded-2xl bg-white border border-outline-variant/30 hover:border-prestige-gold/50 transition-all shadow-sm hover:shadow-md">
                        <h3 className="text-lg font-bold text-trust-navy group-hover:text-prestige-gold transition-colors">Conductores Profesionales</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">Defensa técnica especializada para transportistas, taxistas y titulares de CAP y tacógrafo.</p>
                        <span className="text-xs font-bold text-prestige-gold mt-4 inline-flex items-center gap-1">Ver servicio →</span>
                    </Link>

                    <Link href="/defensa-puntos-carnet" className="group p-6 rounded-2xl bg-gradient-to-br from-trust-navy to-slate-900 border border-prestige-gold/40 text-white hover:border-prestige-gold transition-all shadow-md hover:shadow-xl">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-prestige-gold/20 text-prestige-gold text-[10px] font-bold uppercase tracking-wider mb-2">
                            Ámbito Nacional
                        </div>
                        <h3 className="text-lg font-bold text-white group-hover:text-prestige-gold transition-colors">Recurso de Multas y Puntos del Carnet</h3>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">Defensa administrativa telemática frente a la DGT, Servei Català de Trànsit y Ayuntamientos en toda España.</p>
                        <span className="text-xs font-bold text-prestige-gold mt-4 inline-flex items-center gap-1">Ver servicio nacional →</span>
                    </Link>
                </div>
            </section>

            {/* PARTIDOS JUDICIALES SECTION (SSR Links to /juzgados + 25 Partidos) */}
            <section className="w-full bg-slate-900 border-y border-white/10 py-16 md:py-24 flex justify-center">
                <div className="max-w-7xl w-full px-6 lg:px-8 space-y-10">
                    <div className="text-center space-y-3 max-w-3xl mx-auto">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-prestige-gold/10 border border-prestige-gold/30 text-prestige-gold text-xs font-semibold uppercase tracking-widest">
                            <Scale className="w-3.5 h-3.5" />
                            25 Partidos Judiciales • 310 Municipios de Barcelona
                        </div>
                        <h2 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
                            ¿Dónde te juzgan? Los 25 Partidos Judiciales de Barcelona
                        </h2>
                        <p className="text-slate-400 text-sm md:text-base leading-relaxed">
                            Asistencia letrada de urgencia 24h en todos los Juzgados de Instrucción y de Guardia de la provincia de Barcelona. Seleccione su partido judicial o consulte el directorio completo de los 310 municipios:
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {PARTIDOS_JUDICIALES.map((partido) => (
                            <Link
                                key={partido.slug}
                                href={`/juzgados/${partido.slug}`}
                                className="group flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/90 hover:bg-slate-950 border border-white/10 hover:border-prestige-gold/60 transition-all transform hover:-translate-y-0.5 shadow-md"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Building2 className="w-4 h-4 text-prestige-gold shrink-0" />
                                    <span className="text-xs md:text-sm font-bold text-slate-200 group-hover:text-white truncate transition-colors">
                                        {partido.name}
                                    </span>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-prestige-gold group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
                            </Link>
                        ))}
                    </div>

                    <div className="text-center pt-2">
                        <Link
                            href="/juzgados"
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-prestige-gold hover:bg-[#ffe088] text-trust-navy font-bold text-sm transition-all shadow-lg shadow-prestige-gold/20"
                        >
                            <span>Ver directorio completo de Juzgados y los 310 municipios</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* E-E-A-T SECTION */}
            <section className="w-full bg-white py-16 md:py-20 flex justify-center">
                <article className="max-w-4xl w-full px-6 space-y-8">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-trust-navy border-l-4 border-prestige-gold pl-4 tracking-tight">
                        Dirección Jurídica Verificada
                    </h2>
                    <p className="font-body-lg text-lg text-slate-700 leading-relaxed">
                        La dirección jurídica de la plataforma está a cargo del letrado Santiago Giménez Olavarriaga, especialista en seguridad vial y alcoholemias. Ejerce la defensa directa ante tribunales penales, coordinando la estrategia procesal y asegurando una asistencia inmediata y presencial de urgencia las veinticuatro horas del día en comisarías.
                    </p>

                    {/* Verified Address & Trust Links */}
                    <address className="not-italic bg-surface-ice border border-outline-variant/30 p-6 rounded-xl space-y-4 max-w-xl shadow-sm">
                        <div className="flex items-start gap-3">
                            <Gavel className="w-6 h-6 text-prestige-gold mt-1 shrink-0" />
                            <div>
                                <h3 className="font-headline-md text-base font-bold text-trust-navy">
                                    <Link href="/abogados/santiago-gimenez-olavarriaga" className="hover:text-prestige-gold transition-colors underline decoration-prestige-gold/40">
                                        Santiago Giménez Olavarriaga
                                    </Link>
                                </h3>
                                <p className="font-label-sm text-xs text-slate-500 uppercase tracking-widest mt-0.5">
                                    Abogado Colegiado ICAB 31.389
                                </p>
                                <p className="font-body-md text-sm text-slate-600 mt-2">
                                    Plataforma autorizada y colegiada para el ejercicio del derecho penal y de seguridad vial en toda la provincia de Barcelona.
                                </p>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-outline-variant/20 flex flex-wrap gap-4 text-xs font-label-md">
                            <Link
                                href="/abogados/santiago-gimenez-olavarriaga"
                                className="flex items-center gap-2 text-trust-navy hover:text-prestige-gold transition-colors font-bold"
                            >
                                <ShieldCheck className="w-4 h-4 text-prestige-gold shrink-0" />
                                Perfil Oficial del Director Jurídico
                            </Link>
                            <span className="hidden sm:inline text-slate-300">|</span>
                            <a
                                href="https://www.linkedin.com/in/santiagogimenezolavarriaga/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 text-trust-navy hover:text-prestige-gold transition-colors font-bold"
                            >
                                <Linkedin className="w-4 h-4 text-trust-navy shrink-0" />
                                Perfil LinkedIn Verificado
                            </a>
                            <span className="hidden sm:inline text-slate-300">|</span>
                            <a
                                href="https://www.icab.es/es/colegio/miembros/index.html?id=31389"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 text-trust-navy hover:text-prestige-gold transition-colors font-bold"
                            >
                                <GraduationCap className="w-4 h-4 text-trust-navy shrink-0" />
                                Censo Oficial de Letrados (ICAB 31.389)
                            </a>
                        </div>
                    </address>
                </article>
            </section>

            {/* FAQ SEMANTIC SECTION */}
            <section id="faq" className="w-full max-w-4xl px-6 py-16 md:py-20 border-t border-outline-variant/30 space-y-8 scroll-mt-20">
                <h2 className="text-3xl md:text-4xl font-extrabold text-trust-navy border-l-4 border-prestige-gold pl-4 tracking-tight">
                    Preguntas Frecuentes sobre Delitos Contra la Seguridad Vial
                </h2>
                <p className="font-body-lg text-lg text-slate-700 leading-relaxed">
                    Resolvemos de forma transparente sus dudas sobre la defensa penal en delitos contra la seguridad vial, costes, honorarios, cobertura geográfica y procedimiento legal ante los Juzgados de Instrucción.
                </p>

                {/* SSR FAQ Accordion */}
                <div className="space-y-4 pt-4">
                    {homepageFaqs.map((faq) => (
                        <details
                            key={faq.id}
                            className="group border border-outline-variant/40 rounded-xl bg-white p-5 shadow-sm hover:border-prestige-gold/50 transition-colors"
                        >
                            <summary className="flex justify-between items-center cursor-pointer font-bold font-headline-md text-trust-navy hover:text-prestige-gold transition-colors select-none list-none [&::-webkit-details-marker]:hidden">
                                <span className="pr-4 flex items-center gap-2">
                                    <span>{faq.question}</span>
                                </span>
                                <ChevronDown className="w-5 h-5 text-slate-400 group-open:rotate-180 transition-transform shrink-0" />
                            </summary>
                            <div className="mt-4 font-body-md text-base text-slate-600 leading-relaxed border-t border-slate-100 pt-3 space-y-3">
                                <p>{faq.answer}</p>
                                
                                {faq.category === 'servicio' && faq.service_slug && (
                                    <div className="pt-2 flex items-center justify-between text-xs">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-prestige-gold/10 text-trust-navy font-bold uppercase tracking-wider text-[10px] border border-prestige-gold/30">
                                            Especialidad: {faq.service_slug}
                                        </span>
                                        <Link
                                            href={`/${faq.service_slug}`}
                                            className="inline-flex items-center gap-1 text-prestige-gold font-bold hover:underline"
                                        >
                                            <span>Más información</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </details>
                    ))}
                </div>
            </section>
        </main>
    );
}
