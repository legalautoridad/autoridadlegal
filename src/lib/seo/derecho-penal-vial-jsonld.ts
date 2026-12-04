import { DERECHO_PENAL_VIAL_CONTENT } from '../../../content/derecho-penal-vial';
import { getSitewideJsonLdV6 } from './home-jsonld';

const PERSON_ID = 'https://www.gimenezolavarriaga.abogado/#person';
const ORGANIZATION_ID = 'https://www.autoridad.legal/#organization';
const WEBSITE_ID = 'https://www.autoridad.legal/#website';

export function buildDerechoPenalVialJsonLd() {
    const { canonicalUrl, dateModified, h1, seo, tablaDelitos, tablaTramosAlcoholemia, faqsSection } =
        DERECHO_PENAL_VIAL_CONTENT;

    const sitewideBase = getSitewideJsonLdV6(undefined, false);

    const websiteNode = {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: 'https://www.autoridad.legal',
        name: 'Autoridad Legal',
        inLanguage: 'es-ES',
        publisher: {
            '@id': ORGANIZATION_ID,
        },
    };

    const table1Id = `${canonicalUrl}#${tablaDelitos.id}`;
    const table2Id = `${canonicalUrl}#${tablaTramosAlcoholemia.id}`;
    const faqId = `${canonicalUrl}#faq`;
    const breadcrumbId = `${canonicalUrl}#breadcrumb`;

    const webPageNode = {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: h1,
        description: seo.description,
        inLanguage: 'es-ES',
        dateModified,
        author: {
            '@id': PERSON_ID,
        },
        publisher: {
            '@id': ORGANIZATION_ID,
        },
        isPartOf: {
            '@id': WEBSITE_ID,
        },
        breadcrumb: {
            '@id': breadcrumbId,
        },
        mainEntity: {
            '@id': faqId,
        },
        hasPart: [
            { '@id': table1Id },
            { '@id': table2Id },
        ],
    };

    const tableDelitosNode = {
        '@type': 'Table',
        '@id': table1Id,
        name: tablaDelitos.caption,
        cssSelector: `#${tablaDelitos.id}`,
    };

    const tableTramosNode = {
        '@type': 'Table',
        '@id': table2Id,
        name: tablaTramosAlcoholemia.caption,
        cssSelector: `#${tablaTramosAlcoholemia.id}`,
    };

    const faqPageNode = {
        '@type': 'FAQPage',
        '@id': faqId,
        inLanguage: 'es-ES',
        author: {
            '@id': PERSON_ID,
        },
        mainEntity: faqsSection.items.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.directAnswer,
                author: {
                    '@id': PERSON_ID,
                },
            },
        })),
    };

    const breadcrumbNode = {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Inicio',
                item: 'https://www.autoridad.legal/',
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: 'Derecho penal vial',
                item: canonicalUrl,
            },
        ],
    };

    return {
        '@context': 'https://schema.org',
        '@graph': [
            ...sitewideBase['@graph'],
            websiteNode,
            webPageNode,
            tableDelitosNode,
            tableTramosNode,
            faqPageNode,
            breadcrumbNode,
        ],
    };
}
