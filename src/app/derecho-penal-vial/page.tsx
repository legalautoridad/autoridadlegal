import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { DEFAULT_OG_IMAGE } from '@/lib/config';
import { ReviewedBy } from '@/components/legal/ReviewedBy';
import { PreferredSourceButton } from '@/components/PreferredSourceButton';
import { buildDerechoPenalVialJsonLd } from '@/lib/seo/derecho-penal-vial-jsonld';
import { DERECHO_PENAL_VIAL_CONTENT } from '../../../content/derecho-penal-vial';

const {
    canonicalUrl,
    dateModified,
    seo,
    h1,
    intro,
    tablaDelitos,
    tablaTramosAlcoholemia,
    faqsSection,
} = DERECHO_PENAL_VIAL_CONTENT;

export const metadata: Metadata = {
    title: seo.title,
    description: seo.description,
    alternates: {
        canonical: canonicalUrl,
    },
    robots: {
        index: true,
        follow: true,
    },
    openGraph: {
        title: seo.title,
        description: seo.description,
        url: canonicalUrl,
        siteName: 'Autoridad Legal',
        locale: 'es_ES',
        type: 'article',
        images: [
            {
                url: DEFAULT_OG_IMAGE,
                width: 1200,
                height: 630,
                alt: h1,
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: seo.title,
        description: seo.description,
        images: [DEFAULT_OG_IMAGE],
    },
};

export default function DerechoPenalVialPage() {
    const jsonLd = buildDerechoPenalVialJsonLd();

    return (
        <div className="min-h-screen bg-slate-950 text-white pb-24">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <article id="articulo-derecho-penal-vial">
                {/* HERO / CABECERA EDITORIAL (estilo páginas de servicio) */}
                <header className="relative bg-slate-900 border-b border-white/10 pt-12 pb-16 overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(220,38,38,0.14),rgba(255,255,255,0))]" />
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
                        <nav
                            aria-label="Miga de pan"
                            className="flex items-center gap-2 text-xs font-medium text-slate-400"
                        >
                            <Link href="/" className="hover:text-prestige-gold transition-colors">
                                Inicio
                            </Link>
                            <span aria-hidden="true">/</span>
                            <span className="text-prestige-gold">Derecho penal vial</span>
                        </nav>

                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
                            {h1}
                        </h1>

                        <p className="text-base sm:text-lg text-slate-200 leading-relaxed font-medium max-w-4xl">
                            {intro.lead}
                        </p>

                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-950/70 border border-white/10 rounded-xl p-4 max-w-4xl">
                            <strong className="text-prestige-gold font-bold">
                                {intro.marcoNormativo.boldPrefix}
                            </strong>{' '}
                            {intro.marcoNormativo.text}
                        </p>

                        <div className="pt-1">
                            <ReviewedBy date={dateModified} />
                        </div>
                    </div>
                </header>

                {/* CUERPO PRINCIPAL: TABLAS 1 Y 2 + FAQs */}
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20 space-y-16 md:space-y-20">
                    {/* BLOQUE DE TABLAS 1 Y 2 */}
                    <div className="space-y-16">
                        {/* TABLA 1 */}
                        <section aria-labelledby="heading-tabla-1" className="space-y-6">
                            <h2
                                id="heading-tabla-1"
                                className="text-2xl md:text-3xl font-extrabold text-white tracking-tight border-l-4 border-prestige-gold pl-4"
                            >
                                {tablaDelitos.heading}
                            </h2>

                            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                                {tablaDelitos.intro}
                            </p>

                            <div
                                className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/70 shadow-xl focus:outline-none focus:ring-2 focus:ring-prestige-gold/60"
                                tabIndex={0}
                                role="region"
                                aria-label={tablaDelitos.caption}
                            >
                                <table
                                    id={tablaDelitos.id}
                                    className="w-full min-w-[820px] text-left text-sm border-collapse"
                                >
                                    <caption className="sr-only">{tablaDelitos.caption}</caption>
                                    <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-300 border-b border-white/10">
                                        <tr>
                                            {tablaDelitos.headers.map((header) => (
                                                <th
                                                    key={header}
                                                    scope="col"
                                                    className="py-4 px-5 font-semibold align-top"
                                                >
                                                    {header}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/10 text-slate-300">
                                        {tablaDelitos.rows.map((row) => (
                                            <tr
                                                key={row.delitoBold}
                                                className="hover:bg-white/5 transition-colors"
                                            >
                                                <th
                                                    scope="row"
                                                    className="py-4 px-5 font-normal text-slate-200 align-top w-[24%]"
                                                >
                                                    <strong className="font-bold text-white">
                                                        {row.delitoBold}
                                                    </strong>{' '}
                                                    {row.delitoRest}
                                                </th>
                                                <td className="py-4 px-5 align-top whitespace-nowrap text-slate-200 font-medium">
                                                    {row.penaPrision}
                                                </td>
                                                <td className="py-4 px-5 align-top w-[18%]">
                                                    {row.multaOTbc}
                                                </td>
                                                <td className="py-4 px-5 align-top w-[18%]">
                                                    {row.privacionConducir}
                                                </td>
                                                <td className="py-4 px-5 align-top text-slate-200 leading-relaxed">
                                                    {row.penaMinimaConformidad}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Claves prácticas sobre la conformidad */}
                            <div className="bg-slate-900/70 rounded-2xl border border-white/10 p-6 md:p-8 space-y-4">
                                <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">
                                    {tablaDelitos.clavesPracticas.heading}
                                </h3>
                                <ol className="space-y-4 list-decimal pl-5 text-sm md:text-base text-slate-300 leading-relaxed">
                                    {tablaDelitos.clavesPracticas.items.map((item) => (
                                        <li key={item.boldPrefix} className="pl-1">
                                            <strong className="font-bold text-white">
                                                {item.boldPrefix}
                                            </strong>{' '}
                                            {item.text}
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </section>

                        {/* TABLA 2 */}
                        <section aria-labelledby="heading-tabla-2" className="space-y-6">
                            <h2
                                id="heading-tabla-2"
                                className="text-2xl md:text-3xl font-extrabold text-white tracking-tight border-l-4 border-prestige-gold pl-4"
                            >
                                {tablaTramosAlcoholemia.heading}
                            </h2>

                            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                                {tablaTramosAlcoholemia.intro}
                            </p>

                            <div
                                className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/70 shadow-xl focus:outline-none focus:ring-2 focus:ring-prestige-gold/60"
                                tabIndex={0}
                                role="region"
                                aria-label={tablaTramosAlcoholemia.caption}
                            >
                                <table
                                    id={tablaTramosAlcoholemia.id}
                                    className="w-full min-w-[820px] text-left text-sm border-collapse"
                                >
                                    <caption className="sr-only">
                                        {tablaTramosAlcoholemia.caption}
                                    </caption>
                                    <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-300 border-b border-white/10">
                                        <tr>
                                            {tablaTramosAlcoholemia.headers.map((header) => (
                                                <th
                                                    key={header}
                                                    scope="col"
                                                    className="py-4 px-5 font-semibold align-top"
                                                >
                                                    {header}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/10 text-slate-300">
                                        {tablaTramosAlcoholemia.rows.map((row) => (
                                            <tr
                                                key={`${row.tasaAire}-${row.viaJuridica}`}
                                                className="hover:bg-white/5 transition-colors"
                                            >
                                                <td className="py-4 px-5 font-semibold text-white align-top w-[20%]">
                                                    {row.tasaAire}
                                                </td>
                                                <td className="py-4 px-5 align-top w-[15%]">
                                                    {row.equivalenciaSangre}
                                                </td>
                                                <td className="py-4 px-5 align-top w-[18%]">
                                                    {row.perfilConductor}
                                                </td>
                                                <td className="py-4 px-5 align-top font-medium text-slate-200 w-[16%]">
                                                    {row.viaJuridica}
                                                </td>
                                                <td className="py-4 px-5 align-top leading-relaxed">
                                                    {row.sancionOPena}
                                                </td>
                                                <td className="py-4 px-5 align-top font-semibold text-prestige-gold whitespace-nowrap">
                                                    {row.puntosDgt}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Margen de error y doctrina del redondeo */}
                            <div className="bg-slate-900/70 rounded-2xl border border-white/10 p-6 md:p-8 space-y-5">
                                <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">
                                    {tablaTramosAlcoholemia.margenError.heading}
                                </h3>

                                <p className="text-sm md:text-base text-slate-200 leading-relaxed bg-slate-950/70 border-l-4 border-prestige-gold p-4 rounded-r-xl">
                                    <strong className="font-bold text-prestige-gold">
                                        {tablaTramosAlcoholemia.margenError.summary.boldPrefix}
                                    </strong>{' '}
                                    {tablaTramosAlcoholemia.margenError.summary.text}
                                </p>

                                <ul className="space-y-4 list-disc pl-5 text-sm md:text-base text-slate-300 leading-relaxed">
                                    {tablaTramosAlcoholemia.margenError.items.map((item) => (
                                        <li key={item.boldPrefix} className="pl-1">
                                            <strong className="font-bold text-white">
                                                {item.boldPrefix}
                                            </strong>{' '}
                                            {item.text}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Enlace al Observatorio al pie del bloque de tablas */}
                            <p className="text-sm md:text-base text-slate-300 leading-relaxed bg-slate-900/50 border border-prestige-gold/30 rounded-xl p-5">
                                {tablaTramosAlcoholemia.observatorioLink.beforeLink}
                                <a
                                    href={tablaTramosAlcoholemia.observatorioLink.href}
                                    rel="noopener"
                                    className="text-prestige-gold underline hover:text-amber-300 font-semibold transition-colors"
                                >
                                    {tablaTramosAlcoholemia.observatorioLink.linkText}
                                </a>
                                {tablaTramosAlcoholemia.observatorioLink.afterLink}
                            </p>
                        </section>
                    </div>

                    {/* PREGUNTAS FRECUENTES VISIBLES */}
                    <section id="faq" aria-labelledby="heading-faqs" className="space-y-8 pt-4 border-t border-white/10">
                        <h2
                            id="heading-faqs"
                            className="text-2xl md:text-3xl font-extrabold text-white tracking-tight border-l-4 border-prestige-gold pl-4"
                        >
                            {faqsSection.heading}
                        </h2>

                        <div className="space-y-4">
                            {faqsSection.items.map((faq) => (
                                <details
                                    key={faq.number}
                                    className="group border border-white/10 rounded-xl bg-slate-900/80 p-5 md:p-6 shadow-sm hover:border-prestige-gold/50 transition-colors"
                                >
                                    <summary className="flex justify-between items-center cursor-pointer font-bold text-base md:text-lg text-white hover:text-prestige-gold transition-colors select-none list-none [&::-webkit-details-marker]:hidden">
                                        <span className="pr-4">
                                            {faq.number}. {faq.question}
                                        </span>
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="w-5 h-5 text-slate-400 group-open:rotate-180 transition-transform shrink-0"
                                        />
                                    </summary>

                                    <div className="mt-5 pt-4 border-t border-white/10 space-y-5 text-sm md:text-base leading-relaxed">
                                        {/* Respuesta directa */}
                                        <div className="space-y-1.5 bg-slate-950/60 border border-white/5 rounded-xl p-4">
                                            <span className="block text-xs font-bold uppercase tracking-wider text-prestige-gold">
                                                {faqsSection.directAnswerLabel}
                                            </span>
                                            <p
                                                data-direct-answer
                                                className="text-slate-100 font-medium leading-relaxed"
                                            >
                                                {faq.directAnswer}
                                            </p>
                                        </div>

                                        {/* Análisis jurídico */}
                                        <div className="space-y-4 text-slate-300">
                                            <p>
                                                <strong className="font-bold text-white">
                                                    {faqsSection.analysisLabel}
                                                </strong>{' '}
                                                {faq.analysis.intro}
                                            </p>

                                            {faq.analysis.table && (
                                                <div
                                                    className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/70 focus:outline-none focus:ring-2 focus:ring-prestige-gold/60"
                                                    tabIndex={0}
                                                    role="region"
                                                    aria-label={faq.analysis.table.caption}
                                                >
                                                    <table className="w-full min-w-[600px] text-left text-sm border-collapse">
                                                        <caption className="sr-only">
                                                            {faq.analysis.table.caption}
                                                        </caption>
                                                        <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-300 border-b border-white/10">
                                                            <tr>
                                                                {faq.analysis.table.headers.map(
                                                                    (header) => (
                                                                        <th
                                                                            key={header}
                                                                            scope="col"
                                                                            className="py-3.5 px-4 font-semibold align-top"
                                                                        >
                                                                            {header}
                                                                        </th>
                                                                    )
                                                                )}
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-white/10 text-slate-300">
                                                            {faq.analysis.table.rows.map(
                                                                (row, rIdx) => (
                                                                    <tr
                                                                        key={rIdx}
                                                                        className="hover:bg-white/5 transition-colors"
                                                                    >
                                                                        {row.map((cell, cIdx) =>
                                                                            cIdx === 0 ? (
                                                                                <th
                                                                                    key={cIdx}
                                                                                    scope="row"
                                                                                    className="py-3.5 px-4 font-semibold text-white align-top"
                                                                                >
                                                                                    {cell}
                                                                                </th>
                                                                            ) : (
                                                                                <td
                                                                                    key={cIdx}
                                                                                    className="py-3.5 px-4 align-top"
                                                                                >
                                                                                    {cell}
                                                                                </td>
                                                                            )
                                                                        )}
                                                                    </tr>
                                                                )
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}

                                            {faq.analysis.bullets && (
                                                <ul className="space-y-3 list-disc pl-5 text-slate-300 leading-relaxed">
                                                    {faq.analysis.bullets.map((bullet) => (
                                                        <li
                                                            key={bullet.boldPrefix}
                                                            className="pl-1"
                                                        >
                                                            <strong className="font-bold text-white">
                                                                {bullet.boldPrefix}
                                                            </strong>{' '}
                                                            {bullet.text}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}

                                            {faq.analysis.closingParagraphs?.map((cp, cpIdx) => (
                                                <p key={cpIdx} className="leading-relaxed">
                                                    {cp.type === 'labeled' ? (
                                                        <>
                                                            <strong className="font-bold text-white">
                                                                {cp.boldPrefix}
                                                            </strong>{' '}
                                                            {cp.text}
                                                        </>
                                                    ) : (
                                                        cp.text
                                                    )}
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                </details>
                            ))}
                        </div>
                    </section>
                </div>
            </article>

            {/* Fuente preferida en Google (componente estándar de páginas de servicio) */}
            <aside className="border-t border-white/10 pt-10">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <PreferredSourceButton withLeadIn theme="dark" />
                </div>
            </aside>
        </div>
    );
}
