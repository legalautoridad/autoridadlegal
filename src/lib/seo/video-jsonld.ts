import { DEFAULT_VIDEO_LOCATION, VideoData } from '@/data/videos';

/**
 * Builds a Schema.org VideoObject node referencing existing Person, Organization,
 * and Service @ids without duplicating entities.
 */
export function buildVideoObjectJsonLd(
    video: VideoData,
    canonicalPageUrl: string
): Record<string, unknown> {
    const videoId = video.customJsonLdId || `${canonicalPageUrl}#video-${video.youtubeId}`;
    const loc = video.location || DEFAULT_VIDEO_LOCATION;

    const thumbnailUrl: string[] = [video.thumbnailUrl];
    if (video.hqThumbnailUrl) {
        thumbnailUrl.push(video.hqThumbnailUrl);
    } else if (video.localThumbnail) {
        thumbnailUrl.push(`https://www.autoridad.legal${video.localThumbnail}`);
    }

    const node: Record<string, unknown> = {
        '@type': 'VideoObject',
        '@id': videoId,
        name: video.title,
        description: video.description,
        thumbnailUrl,
        uploadDate: video.uploadDate,
        duration: video.duration,
        embedUrl: video.embedUrl,
        contentUrl: video.contentUrl,
        inLanguage: video.inLanguage,
        author: {
            '@id': 'https://www.gimenezolavarriaga.abogado/#person',
        },
        actor: {
            '@id': 'https://www.gimenezolavarriaga.abogado/#person',
        },
        publisher: {
            '@id': 'https://www.autoridad.legal/#organization',
        },
        contentLocation: {
            '@type': 'Place',
            name: loc.name,
            address: {
                '@type': 'PostalAddress',
                streetAddress: loc.streetAddress,
                postalCode: loc.postalCode,
                addressLocality: loc.addressLocality,
                addressRegion: loc.addressRegion,
                addressCountry: loc.addressCountry,
            },
        },
        hasPart: video.chapters.map((ch) => ({
            '@type': 'Clip',
            name: ch.name,
            startOffset: ch.start,
            endOffset: ch.end,
            url: `${video.contentUrl}&t=${ch.start}s`,
        })),
    };

    if (video.transcript) {
        node.transcript = video.transcript;
    }

    if (video.services && video.services.length > 0) {
        node.about = video.services.map((s) => ({
            '@type': 'Service',
            '@id': `https://www.autoridad.legal/${s}#service`,
        }));
    }

    return node;
}
