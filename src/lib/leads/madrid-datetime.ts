const MADRID_TZ = 'Europe/Madrid';

function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) => {
        const val = Number(parts.find((p) => p.type === type)?.value || '0');
        return val;
    };

    const hour = get('hour') === 24 ? 0 : get('hour');
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), hour, get('minute'), get('second'));
    return Math.round((asUtc - date.getTime()) / 60000);
}

/**
 * Converts an HTML `<input type="datetime-local">` value (`YYYY-MM-DDTHH:mm`)
 * interpreted in Europe/Madrid wall-clock time to a UTC ISO 8601 string,
 * handling CET (+01:00) and CEST (+02:00) DST boundaries accurately.
 */
export function madridDateTimeLocalToUtcIso(value: string | null | undefined): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;

    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
    if (!match) return null;

    const [, yStr, mStr, dStr, hStr, minStr, sStr] = match;
    const year = Number(yStr);
    const month = Number(mStr);
    const day = Number(dStr);
    const hour = Number(hStr);
    const minute = Number(minStr);
    const second = sStr ? Number(sStr) : 0;

    if (
        month < 1 || month > 12 ||
        day < 1 || day > 31 ||
        hour < 0 || hour > 23 ||
        minute < 0 || minute > 59 ||
        second < 0 || second > 59
    ) {
        return null;
    }

    const wallUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);

    // Two-pass offset refinement to handle DST transition edges cleanly
    let offsetMin = getTimeZoneOffsetMinutes(new Date(wallUtcMs), MADRID_TZ);
    let candidateUtc = new Date(wallUtcMs - offsetMin * 60000);
    const refinedOffsetMin = getTimeZoneOffsetMinutes(candidateUtc, MADRID_TZ);
    if (refinedOffsetMin !== offsetMin) {
        offsetMin = refinedOffsetMin;
        candidateUtc = new Date(wallUtcMs - offsetMin * 60000);
    }

    if (Number.isNaN(candidateUtc.getTime())) return null;
    return candidateUtc.toISOString();
}

/**
 * Converts a UTC/ISO timestamp from Postgres into an HTML `<input type="datetime-local">`
 * string (`YYYY-MM-DDTHH:mm`) in `Europe/Madrid` wall-clock time.
 */
export function utcIsoToMadridDateTimeLocal(iso: string | null | undefined): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';

    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: MADRID_TZ,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value || '00';

    const hour = get('hour') === '24' ? '00' : get('hour');
    return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
}
