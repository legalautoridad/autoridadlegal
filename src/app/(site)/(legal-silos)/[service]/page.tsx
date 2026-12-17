import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSiloConfig } from '@/lib/silo-config';
import ServiceTemplate from '@/components/silo/ServiceTemplate';
import { getServiceFaqs, getServiceBySlugFromDb, getServiceJsonLdConfig, normalizeServiceSlug } from '@/lib/db/services';
import { getPublicPricing, renderPriceTokens } from '@/lib/pricing/public';
import { buildServiceOfferJsonLd } from '@/lib/seo/pricing-jsonld';
import { DEFAULT_OG_IMAGE } from '@/lib/config';
import { getVideoForPage } from '@/data/videos';
import { buildVideoObjectJsonLd } from '@/lib/seo/video-jsonld';

interface PageProps {
    params: Promise<{ service: string }>;
}

const VALID_SERVICES = ['alcoholemia', 'drogas', 'sin-carnet', 'velocidad', 'profesionales'];

function isValidService(service: string): boolean {
    return VALID_SERVICES.includes(normalizeServiceSlug(service));
}

// 1. SEO: Generate Dynamic Metadata
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { service } = await params;
    if (!isValidService(service)) {
        return {};
    }

    const normSlug = normalizeServiceSlug(service);
    const config = getSiloConfig(normSlug);
    if (!config) {
        return {};
    }

    const canonicalUrl = `https://www.autoridad.legal/${normSlug}`;

    return {
        title: `${config.seo.title} | Autoridad Legal`,
        description: config.seo.description,
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title: config.seo.title,
            description: config.seo.description,
            url: canonicalUrl,
            siteName: 'Autoridad Legal',
            locale: 'es_ES',
            type: 'website',
            images: [
                {
                    url: DEFAULT_OG_IMAGE,
                    width: 1200,
                    height: 630,
                    alt: config.seo.title,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title: config.seo.title,
            description: config.seo.description,
            images: [DEFAULT_OG_IMAGE],
        },
    };
}

// 2. Parent Service Hub Page Implementation
export default async function ParentServicePage({ params }: PageProps) {
    const { service } = await params;
    
    if (!isValidService(service)) {
        return notFound();
    }

    const normSlug = normalizeServiceSlug(service);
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

    const canonicalUrl = `https://www.autoridad.legal/${normSlug}`;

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

    // Schema.org Service + FAQPage Graph (Unified Offer pattern matching coverage pages)
    const graphNodes: any[] = [
        {
            "@type": "Service",
            "@id": `${canonicalUrl}#service`,
            "name": jsonLdConfig.name,
            "serviceType": jsonLdConfig.serviceType,
            "description": jsonLdConfig.description,
            "url": canonicalUrl,
            "areaServed": {
                "@type": "AdministrativeArea",
                "name": "Cataluña"
            },
            "provider": {
                "@type": "Organization",
                "@id": "https://www.autoridad.legal/#organization"
            },
            "offers": offersObj
        }
    ];

    const pageVideo = getVideoForPage(`/${normSlug}`);
    const videoNode = pageVideo ? buildVideoObjectJsonLd(pageVideo, canonicalUrl) : null;

    if (dbService?.last_reviewed || videoNode) {
        const webPageNode: Record<string, unknown> = {
            "@type": "WebPage",
            "@id": `${canonicalUrl}#webpage`,
            "url": canonicalUrl,
            "name": `${config.seo.title} | Autoridad Legal`,
            "description": config.seo.description,
            "isPartOf": {
                "@id": "https://www.autoridad.legal/#website"
            },
            "publisher": {
                "@id": "https://www.autoridad.legal/#organization"
            }
        };

        if (dbService?.last_reviewed) {
            webPageNode.dateModified = dbService.last_reviewed;
            webPageNode.lastReviewed = dbService.last_reviewed;
            webPageNode.reviewedBy = {
                "@id": "https://www.gimenezolavarriaga.abogado/#person"
            };
        }

        if (videoNode) {
            webPageNode.video = {
                "@id": videoNode["@id"]
            };
        }

        graphNodes.push(webPageNode);
        if (videoNode) {
            graphNodes.push(videoNode);
        }
    }

    if (serviceFaqs.length > 0) {
        graphNodes.push({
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
        });
    }

    const jsonLdGraph = {
        "@context": "https://schema.org",
        "@graph": graphNodes
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
            />
            <ServiceTemplate service={normSlug} city={null} faqs={serviceFaqs} lastReviewed={dbService?.last_reviewed || null} />
        </>
    );
}

// 3. Static Generation
export function generateStaticParams() {
    return VALID_SERVICES.map((service) => ({
        service,
    }));
}
