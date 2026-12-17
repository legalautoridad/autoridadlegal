import { CONSULTAR_HONORARIOS_LABEL } from '@/lib/pricing/config';
import {
    formatEURCompact,
    getServicePricing,
    getSupplementByCode,
    type PublicPricingSnapshot,
} from '@/lib/pricing/public-helpers';

export interface RenderPriceTokensOptions {
    isDev?: boolean;
}

const TOKEN_REGEX = /\{\{([^{}]+)\}\}/g;

/**
 * Replaces price tokens in dynamic/database copy and FAQs with values from `pricing`.
 *
 * Supported tokens:
 * - `{{precio:<slug>}}` -> base price without VAT (e.g. "680 €")
 * - `{{precio_iva:<slug>}}` -> base price with VAT (e.g. "822,80 €")
 * - `{{bono:<slug>}}` -> success bonus without VAT (e.g. "150 €")
 * - `{{bono_iva:<slug>}}` -> success bonus with VAT (e.g. "181,50 €")
 * - `{{suplemento:<code>}}` -> fixed supplement without VAT (e.g. "+500 €" or "500 €") / "presupuesto a medida"
 * - `{{suplemento_iva:<code>}}` -> fixed supplement with VAT / "presupuesto a medida"
 * - `{{desde:<slug>}}` -> valid-from date of the active base price (e.g. "10/08/2026")
 */
export function renderPriceTokens(
    text: string,
    pricing: PublicPricingSnapshot,
    options?: RenderPriceTokensOptions
): string {
    if (!text || !text.includes('{{')) return text;

    const isDev = options?.isDev ?? process.env.NODE_ENV === 'development';

    return text.replace(TOKEN_REGEX, (fullMatch, rawBody: string) => {
        const body = rawBody.trim();
        const colonIdx = body.indexOf(':');
        if (colonIdx === -1) {
            return handleUnknownToken(fullMatch, `Unknown price token syntax: ${fullMatch}`, isDev);
        }

        const kind = body.slice(0, colonIdx).trim();
        const target = body.slice(colonIdx + 1).trim();

        if (!target) {
            return handleUnknownToken(fullMatch, `Missing target in price token: ${fullMatch}`, isDev);
        }

        switch (kind) {
            case 'precio':
            case 'precio_iva': {
                if (!pricing.available) return CONSULTAR_HONORARIOS_LABEL;
                const service = getServicePricing(pricing, target);
                if (!service) {
                    return handleUnknownToken(
                        fullMatch,
                        `Unknown service slug "${target}" in token ${fullMatch}`,
                        isDev
                    );
                }
                if (!service.base) return CONSULTAR_HONORARIOS_LABEL;
                return formatEURCompact(
                    kind === 'precio_iva' ? service.base.amountWithVat : service.base.amount
                );
            }

            case 'bono':
            case 'bono_iva': {
                if (!pricing.available) return CONSULTAR_HONORARIOS_LABEL;
                const service = getServicePricing(pricing, target);
                if (!service) {
                    return handleUnknownToken(
                        fullMatch,
                        `Unknown service slug "${target}" in token ${fullMatch}`,
                        isDev
                    );
                }
                if (!service.successFee) return CONSULTAR_HONORARIOS_LABEL;
                return formatEURCompact(
                    kind === 'bono_iva'
                        ? service.successFee.amountWithVat
                        : service.successFee.amount
                );
            }

            case 'suplemento':
            case 'suplemento_iva': {
                if (!pricing.available) return CONSULTAR_HONORARIOS_LABEL;
                const supplement = getSupplementByCode(pricing, target);
                if (!supplement) {
                    return handleUnknownToken(
                        fullMatch,
                        `Unknown supplement code "${target}" in token ${fullMatch}`,
                        isDev
                    );
                }
                if (supplement.pricingMode === 'quote' || supplement.amount === null) {
                    return 'presupuesto a medida';
                }
                const val =
                    kind === 'suplemento_iva' ? supplement.amountWithVat : supplement.amount;
                return formatEURCompact(val);
            }

            case 'desde': {
                if (!pricing.available) return '';
                const service = getServicePricing(pricing, target);
                if (!service) {
                    return handleUnknownToken(
                        fullMatch,
                        `Unknown service slug "${target}" in token ${fullMatch}`,
                        isDev
                    );
                }
                return service.base?.validFromDisplay ?? pricing.validFromDisplay ?? '';
            }

            default:
                return handleUnknownToken(
                    fullMatch,
                    `Unknown token type "${kind}" in ${fullMatch}`,
                    isDev
                );
        }
    });
}

function handleUnknownToken(token: string, message: string, isDev: boolean): string {
    if (isDev) {
        throw new Error(message);
    }
    console.error(`[pricing:tokens] ${message} (${token})`);
    return '';
}
