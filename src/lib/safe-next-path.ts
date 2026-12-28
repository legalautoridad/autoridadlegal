export const safeNextPath = (
    path: unknown,
    fallback = '/',
    origin?: string
): string => {
    if (typeof path !== 'string' || !path.startsWith('/')) return fallback;
    if (
        path.startsWith('//') ||
        path.includes('\\') ||
        /[\u0000-\u001f\u007f]/.test(path)
    ) {
        return fallback;
    }

    const currentOrigin =
        origin ??
        (typeof window !== 'undefined'
            ? window.location.origin
            : 'https://www.autoridad.legal');

    try {
        const url = new URL(path, currentOrigin);
        return url.origin === currentOrigin
            ? `${url.pathname}${url.search}${url.hash}`
            : fallback;
    } catch {
        return fallback;
    }
};
