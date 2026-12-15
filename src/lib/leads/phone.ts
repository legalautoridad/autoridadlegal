/**
 * Normalizes a phone input string to E.164 format.
 * - Strips spaces, dashes, dots, parentheses.
 * - Converts leading '00' international prefix to '+'.
 * - 9-digit Spanish numbers (starting with 6, 7, 8, or 9, or any 9 digits without country code) get '+34'.
 * - Returns null if empty or invalid.
 */
export function normalizePhoneToE164(raw: string | null | undefined): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    // Keep only digits and a potential leading '+'
    const hasPlus = trimmed.startsWith('+');
    let digits = trimmed.replace(/\D/g, '');

    if (!digits) return null;

    if (!hasPlus && digits.startsWith('00')) {
        digits = digits.slice(2);
    }

    if (!hasPlus && digits.length === 9) {
        return `+34${digits}`;
    }

    if (digits.length < 7 || digits.length > 15) {
        return null;
    }

    return `+${digits}`;
}

/**
 * Splits an E.164 phone number into a known prefix (or 'custom') and local digits
 * for pre-filling the phone prefix selector + local number input.
 */
export function splitE164Phone(
    phone: string | null | undefined,
    knownPrefixes: string[]
): { prefix: string; customPrefix: string; localNumber: string } {
    const normalized = normalizePhoneToE164(phone);
    if (!normalized) {
        return { prefix: '+34', customPrefix: '+', localNumber: '' };
    }

    // Match longest known prefix first (e.g. +351 before +3, +34 before +3)
    const sorted = [...knownPrefixes]
        .filter((p) => p !== 'custom' && p.startsWith('+'))
        .sort((a, b) => b.length - a.length);

    for (const prefix of sorted) {
        if (normalized.startsWith(prefix)) {
            return {
                prefix,
                customPrefix: '+',
                localNumber: normalized.slice(prefix.length),
            };
        }
    }

    // Unknown international prefix: keep full normalized number in input or custom prefix
    return {
        prefix: 'custom',
        customPrefix: '+',
        localNumber: normalized,
    };
}
