import { headers } from 'next/headers';
import { getSitewideJsonLdV6 } from '@/lib/seo/home-jsonld';
import { getHomepageFaqs } from '@/lib/db/homepage-faqs';
import { getPublicPricing } from '@/lib/pricing/public';

export async function SitewideJsonLd() {
    const headersList = await headers();
    const pathname = headersList.get('x-pathname') || '';
    if (pathname === '/juzgados' || pathname.startsWith('/juzgados/')) {
        return null;
    }
    const isHome = pathname === '/' || pathname === '';

    const [homepageFaqs, pricing] = await Promise.all([
        isHome ? getHomepageFaqs() : Promise.resolve(undefined),
        getPublicPricing(),
    ]);
    const sitewideGraph = getSitewideJsonLdV6(homepageFaqs, isHome, pricing);

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(sitewideGraph) }}
        />
    );
}
