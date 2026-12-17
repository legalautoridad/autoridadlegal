import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PHONE_E164, PHONE_DISPLAY, DEFAULT_OG_IMAGE } from '@/lib/config';
import { getAllGlosarioTerms, getGlosarioTermBySlug, getPublicRelatedLinks } from '@/lib/db/glosario';
import { BookOpen, ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import {
    CONSULTAR_HONORARIOS_LABEL,
    formatEUR,
    formatEURCompact,
    getPublicPricing,
    getServicePricing,
} from '@/lib/pricing/public';
import { PriceDisclaimer } from '@/components/pricing/PriceDisclaimer';

interface GlosarioPageProps {
    params: Promise<{ slug: string }>;
}

// 1. Static Params Generation (SSG/ISR from Supabase)
export async function generateStaticParams() {
    const terms = await getAllGlosarioTerms();
    return terms.map(term => ({
        slug: term.slug,
    }));
}

// 2. SEO & GEO Metadata Generation
export async function generateMetadata({ params }: GlosarioPageProps): Promise<Metadata> {
    const { slug } = await params;
    const term = await getGlosarioTermBySlug(slug);

    if (!term) {
        return {};
    }

    const title = `${term.name} - Definición Jurídica y Doctrina | Glosario Autoridad Legal`;
    const description = term.description || `Definición de ${term.name} en el ámbito de la seguridad vial y juicios rápidos por Santiago Giménez Olavarriaga (ICAB 31.389).`;
    const canonicalUrl = `https://www.autoridad.legal/glosario/${term.slug}`;

    const ogTitle = `${term.name} - Definición Jurídica y Doctrina`;

    return {
        title,
        description,
        robots: {
            index: false,
            follow: true,
        },
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title: ogTitle,
            description,
            url: canonicalUrl,
            siteName: 'Autoridad Legal',
            locale: 'es_ES',
            type: 'article',
            images: [
                {
                    url: DEFAULT_OG_IMAGE,
                    width: 1200,
                    height: 630,
                    alt: term.name,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title: ogTitle,
            description,
            images: [DEFAULT_OG_IMAGE],
        },
    };
}

// 3. Glossary Term Page Component
export default async function GlosarioTermPage({ params }: GlosarioPageProps) {
    const { slug } = await params;
    const term = await getGlosarioTermBySlug(slug);

    if (!term) {
        return notFound();
    }

    const canonicalUrl = `https://www.autoridad.legal/glosario/${term.slug}`;
    const [relatedLinks, pricing] = await Promise.all([
        getPublicRelatedLinks(term.id),
        getPublicPricing(),
    ]);
    const baseFee = pricing.available ? getServicePricing(pricing, 'alcoholemia')?.base : null;

    // Filter sameAs: ONLY specific valid URLs, NEVER generic "https://wikidata.org"
    const hasSpecificSameAs = term.schema_url && 
        term.schema_url.trim() !== '' && 
        term.schema_url.trim() !== 'https://wikidata.org' && 
        term.schema_url.trim() !== 'https://wikidata.org/';
    const sameAs = hasSpecificSameAs ? term.schema_url : undefined;

    // Schema.org DefinedTerm + E-E-A-T Author Person
    const definedTermSchema = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'DefinedTerm',
                '@id': `${canonicalUrl}#term`,
                'name': term.name,
                'description': term.description,
                'url': canonicalUrl,
                ...(sameAs ? { 'sameAs': sameAs } : {}),
                'inDefinedTermSet': {
                    '@type': 'DefinedTermSet',
                    '@id': 'https://www.autoridad.legal/glosario#termset',
                    'name': 'Glosario de Derecho Penal y Seguridad Vial',
                    'url': 'https://www.autoridad.legal/glosario'
                },
                'author': {
                    '@id': 'https://www.gimenezolavarriaga.abogado/#person'
                }
            }
        ]
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermSchema) }}
            />

            <main className="py-12 md:py-20 px-4 md:px-8 max-w-4xl mx-auto w-full space-y-10 flex-1">
                {/* Back navigation */}
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <Link
                        href="/glosario"
                        className="inline-flex items-center gap-2 text-xs md:text-sm font-semibold text-slate-400 hover:text-prestige-gold transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" /> Volver al Glosario
                    </Link>
                </div>

                {/* Term Header Card */}
                <div className="p-6 md:p-8 rounded-3xl bg-slate-950/80 border border-white/10 space-y-4 shadow-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-prestige-gold/10 border border-prestige-gold/30 text-prestige-gold text-xs font-bold uppercase tracking-widest">
                        <BookOpen className="w-3.5 h-3.5" /> Término Jurídico Definido
                    </div>

                    <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
                        {term.name}
                    </h1>

                    {term.description && (
                        <p className="text-slate-300 text-base md:text-lg leading-relaxed font-medium">
                            {term.description}
                        </p>
                    )}

                    {/* Author E-E-A-T Signal */}
                    <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-prestige-gold/20 flex items-center justify-center text-prestige-gold font-bold text-xs">
                                SG
                            </div>
                            <div>
                                <p className="font-bold text-white">Santiago Giménez Olavarriaga</p>
                                <p className="text-[11px] text-prestige-gold/90">Abogado Director (ICAB 31.389)</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Related Public Links Section (Only rendered if non-empty) */}
                {relatedLinks.length > 0 && (
                    <div className="p-6 rounded-3xl bg-slate-950/60 border border-white/10 space-y-4">
                        <h3 className="text-lg font-bold text-white border-b border-white/10 pb-2">
                            Páginas Relacionadas
                        </h3>
                        <ul className="space-y-2">
                            {relatedLinks.map((link, idx) => (
                                <li key={idx}>
                                    <Link href={link.url} className="text-prestige-gold hover:text-white underline font-medium">
                                        {link.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* CTA Emergency Panel */}
                <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-red-950/40 via-slate-950 to-slate-950 border border-red-500/30 space-y-4">
                    <div className="flex items-center gap-2 text-red-400 font-bold text-sm uppercase tracking-wider">
                        <ShieldCheck className="w-5 h-5" />
                        Asistencia Legal Inmediata 24 Horas
                    </div>
                    <h3 className="text-xl md:text-2xl font-black text-white">
                        ¿Tiene una citación o atestado relacionado con {term.name}?
                    </h3>
                    <p className="text-slate-300 text-sm leading-relaxed">
                        {baseFee ? (
                            <>
                                Nuestros abogados penalistas intervienen desde la primera asistencia en comisaría o juzgado de guardia en toda la provincia de Barcelona por honorarios cerrados de{' '}
                                <strong className="text-white">{formatEURCompact(baseFee.amount)} + IVA</strong>
                                {pricing.showVatInclusivePrice
                                    ? ` (Total con IVA: ${formatEUR(baseFee.amountWithVat)})`
                                    : ''}{' '}
                                (procurador de los tribunales incluido).
                            </>
                        ) : (
                            <>
                                Nuestros abogados penalistas intervienen desde la primera asistencia en comisaría o juzgado de guardia en toda la provincia de Barcelona ({CONSULTAR_HONORARIOS_LABEL}).
                            </>
                        )}
                    </p>
                    <PriceDisclaimer
                        validFromDisplay={
                            baseFee?.validFromDisplay ??
                            (pricing.available ? pricing.validFromDisplay : null)
                        }
                        className="text-xs text-slate-400 leading-relaxed"
                    />
                    <div className="pt-2 flex flex-wrap gap-4">
                        <a
                            href={`tel:${PHONE_E164}`}
                            className="px-6 py-3 rounded-xl bg-prestige-gold hover:bg-[#ffe088] text-trust-navy font-bold text-sm shadow-lg shadow-prestige-gold/20 transition-all"
                        >
                            Llamar al Abogado de Guardia ({PHONE_DISPLAY})
                        </a>
                        <Link
                            href="/glosario"
                            className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm border border-white/10 transition-all"
                        >
                            Explorar otros términos del glosario
                        </Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
