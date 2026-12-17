import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSiloConfig } from '@/lib/silo-config';
import ServiceTemplate from '@/components/silo/ServiceTemplate';
import { getServiceFaqs, getServiceBySlugFromDb, getServiceJsonLdConfig, normalizeServiceSlug } from '@/lib/db/services';
import { getPublicPricing, renderPriceTokens } from '@/lib/pricing/public';
import { buildServiceOfferJsonLd } from '@/lib/seo/pricing-jsonld';

interface PageProps {
    params: Promise<{ slug: string }>;
}

const VALID_SERVICES = ['alcoholemia', 'drogas', 'sin-carnet', 'velocidad', 'profesionales'];

function isValidService(service: string): boolean {
    return VALID_SERVICES.includes(service.toLowerCase());
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    if (!isValidService(slug)) {
        return {};
    }

    const normSlug = normalizeServiceSlug(slug);
    const config = getSiloConfig(normSlug);
    if (!config) {
        return {};
    }

    return {
        title: `${config.seo.title} | Autoridad Legal`,
        description: config.seo.description,
        alternates: {
            canonical: `https://www.autoridad.legal/servicios/${normSlug}`,
        }
    };
}

export default async function ServicioSlugPage({ params }: PageProps) {
    const { slug } = await params;
    
    if (!isValidService(slug)) {
        return notFound();
    }

    const normSlug = normalizeServiceSlug(slug);
    const config = getSiloConfig(normSlug);
    const [dbService, serviceFaqs, pricing] = await Promise.all([
        getServiceBySlugFromDb(normSlug),
        getServiceFaqs(normSlug),
        getPublicPricing(),
    ]);
    const jsonLdConfig = getServiceJsonLdConfig(normSlug);

    if (!config) {
        return notFound();
    }

    const canonicalUrl = `https://www.autoridad.legal/servicios/${normSlug}`;

    const offersObj = {
        ...buildServiceOfferJsonLd(pricing, normSlug, {
            offerId: `${canonicalUrl}#offer`,
            url: canonicalUrl,
            includeAddOns: true,
        }),
        "offeredBy": {
            "@type": "Organization",
            "@id": "https://www.autoridad.legal/#organization"
        },
        "seller": {
            "@type": "Person",
            "@id": "https://www.gimenezolavarriaga.abogado/#person"
        }
    };

    const jsonLdGraph = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Service",
                "@id": `${canonicalUrl}#service`,
                "name": jsonLdConfig.name,
                "serviceType": jsonLdConfig.serviceType,
                "description": jsonLdConfig.description,
                "url": canonicalUrl,
                "areaServed": {
                    "@type": "AdministrativeArea",
                    "name": "Provincia de Barcelona"
                },
                "provider": {
                    "@type": "Organization",
                    "@id": "https://www.autoridad.legal/#organization"
                },
                "offers": offersObj
            },
            ...(serviceFaqs.length > 0 ? [{
                "@type": "FAQPage",
                "@id": `${canonicalUrl}#faq`,
                "mainEntity": serviceFaqs.map(faq => ({
                    "@type": "Question",
                    "name": renderPriceTokens(faq.question, pricing),
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": renderPriceTokens(faq.answer, pricing)
                    }
                }))
            }] : [])
        ]
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
            />
            <ServiceTemplate service={normSlug} city={null} faqs={serviceFaqs} />
        </>
    );
}

export function generateStaticParams() {
    return VALID_SERVICES.map((slug) => ({
        slug,
    }));
}
