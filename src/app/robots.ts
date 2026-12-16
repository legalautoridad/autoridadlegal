import { MetadataRoute } from 'next';

const ADMIN_DISALLOW = ['/admin', '/admin/'];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/admin', '/admin/', '/lawyer/', '/api/', '/checkout/', '/login'],
            },
            {
                userAgent: 'OAI-SearchBot',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
            {
                userAgent: 'GPTBot',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
            {
                userAgent: 'ChatGPT-User',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
            {
                userAgent: 'ClaudeBot',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
            {
                userAgent: 'PerplexityBot',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
            {
                userAgent: 'Google-Extended',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
            {
                userAgent: 'Bingbot',
                allow: '/',
                disallow: ADMIN_DISALLOW,
            },
        ],
        sitemap: [
            'https://www.autoridad.legal/sitemap.xml',
            'https://www.autoridad.legal/sitemap-video.xml',
        ],
    };
}
