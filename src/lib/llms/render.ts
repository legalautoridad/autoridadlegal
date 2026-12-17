import {
    SITE_BASE_URL,
    LLMS_NAP,
    LLMS_BLOCKQUOTE,
    LLMS_SERVICES,
} from './constants';
import {
    CONSULTAR_HONORARIOS_LABEL,
    formatEUR,
    formatEURCompact,
    getPriceDisclaimerText,
    getPublicPricing,
    getServicePricing,
    PENAL_SERVICE_SLUGS,
    renderPriceTokens,
    splitPayment,
    type PublicPricingSnapshot,
} from '@/lib/pricing/public';
import { getLlmsCourtsData, getLlmsFullDataset } from './data';

function renderDatosClaveHonorariosLinesFromSnapshot(pricing: PublicPricingSnapshot): string[] {
    if (!pricing.available) {
        return [
            `- Honorarios cerrados por escrito: ${CONSULTAR_HONORARIOS_LABEL}.`,
            '- Suplementos tasados: se detallan por escrito en la hoja de encargo previa.',
        ];
    }

    const baseSvc = getServicePricing(pricing, 'alcoholemia');
    const proSvc = getServicePricing(pricing, 'profesionales');
    const base = baseSvc?.base;
    const pro = proSvc?.base;

    const vatSuffix = (amountWithVat: number) =>
        pricing.showVatInclusivePrice ? ` (Total con IVA: ${formatEUR(amountWithVat)})` : '';

    const honorariosParts: string[] = [];
    if (base) {
        honorariosParts.push(
            `${formatEURCompact(base.amount)} + IVA${vatSuffix(base.amountWithVat)} (procurador incluido) en alcoholemia, drogas, velocidad y sin carnet`
        );
    }
    if (pro) {
        honorariosParts.push(
            `${formatEURCompact(pro.amount)} + IVA${vatSuffix(pro.amountWithVat)} para conductores profesionales`
        );
    }

    const fixedSupplements = pricing.supplements
        .filter((s) => s.pricingMode === 'fixed' && s.amount !== null)
        .map((s) => {
            const vatText =
                pricing.showVatInclusivePrice && s.amountWithVat !== null
                    ? ` (con IVA: +${formatEUR(s.amountWithVat)})`
                    : '';
            return `${s.name}: +${formatEURCompact(s.amount)} + IVA${vatText}`;
        });

    const honorariosLine =
        honorariosParts.length > 0
            ? `- Honorarios cerrados por escrito: ${honorariosParts.join('; ')}.`
            : `- Honorarios cerrados por escrito: ${CONSULTAR_HONORARIOS_LABEL}.`;

    const recargosLine =
        fixedSupplements.length > 0
            ? `- Suplementos tasados (sin IVA): ${fixedSupplements.join('; ')}.`
            : '- Suplementos tasados: se detallan por escrito en la hoja de encargo previa.';

    return [honorariosLine, recargosLine];
}

/**
 * Shared header (H1 + blockquote + "Datos clave") used identically by both /llms.txt and /llms-full.txt.
 */
export function renderCabecera(pricing: PublicPricingSnapshot): string[] {
    const [honorariosLine, recargosLine] = renderDatosClaveHonorariosLinesFromSnapshot(pricing);
    return [
        '# Autoridad Legal',
        '',
        LLMS_BLOCKQUOTE,
        '',
        'Datos clave:',
        '',
        `- Ámbito: ${LLMS_NAP.ambito}`,
        `- Dirección: ${LLMS_NAP.direccion}.`,
        `- Teléfono de guardia del abogado (24 h): ${LLMS_NAP.telefonoGuardiaDisplay}.`,
        `- WhatsApp de triaje (asistente automático, 24 h): ${LLMS_NAP.whatsappDisplay}.`,
        `- Email: ${LLMS_NAP.email}.`,
        honorariosLine,
        recargosLine,
        '- Accidentes con daños a terceros o lesiones: presupuesto por escrito tras revisar el atestado.',
        '- Juzgado competente: el juicio rápido se celebra en el juzgado de guardia del partido judicial del lugar de los hechos.',
    ];
}

/**
 * Renders /llms.txt from Supabase data and live DB pricing.
 */
export async function renderLlmsTxt(): Promise<string> {
    const [courts, pricing] = await Promise.all([getLlmsCourtsData(), getPublicPricing()]);
    const puntosSvc = pricing.available ? getServicePricing(pricing, 'defensa-puntos-carnet') : null;
    const puntosBase = puntosSvc?.base ?? null;
    const puntosBonus = puntosSvc?.successFee ?? null;

    const puntosHonorariosLine =
        puntosBase && puntosBonus
            ? `- Honorarios: ${formatEURCompact(puntosBase.amount)} + IVA${
                  pricing.showVatInclusivePrice
                      ? ` (Total con IVA: ${formatEUR(puntosBase.amountWithVat)})`
                      : ''
              } de provisión base y ${formatEURCompact(puntosBonus.amount)} + IVA${
                  pricing.showVatInclusivePrice
                      ? ` (Total con IVA: ${formatEUR(puntosBonus.amountWithVat)})`
                      : ''
              } de bono de éxito condicionado a conservar la vigencia del permiso.`
            : `- Honorarios: ${CONSULTAR_HONORARIOS_LABEL}.`;

    const lines: string[] = [
        ...renderCabecera(pricing),
        '',
        '## Servicios',
        '',
        ...LLMS_SERVICES.map((s) => `- [${s.title}](${s.url}): ${s.summary}`),
        '',
        '## Recurso de multas y puntos del carnet (toda España)',
        '',
        `- [Recurso de multas y puntos del carnet](${SITE_BASE_URL}/defensa-puntos-carnet): Defensa administrativa telemática ante la DGT, Servei Català de Trànsit, Trafikoa, Servicio de Tráfico de Navarra, Ayuntamientos y organismos de recaudación (SUMA, BASE).`,
        '- Método: Oposición formal en vía administrativa mediante pliegos de alegaciones, auditoría metrológica y recursos ordinarios, impidiendo la firmeza registral de la detracción de puntos mientras se consolida la recuperación automática de los 12 puntos (art. 65.1 LTSV) o caduca el expediente.',
        puntosHonorariosLine,
        `- Régimen fiscal: ${getPriceDisclaimerText(pricing.available ? pricing.validFromDisplay : null)}`,
        '',
        '## Honorarios y contacto',
        '',
        `- [Honorarios](${SITE_BASE_URL}/honorarios): Precios cerrados, recargos tasados y formas de pago.`,
        `- [${LLMS_NAP.abogadoNombre}](${LLMS_NAP.abogadoPerfilUrl}): Abogado responsable, ICAB n.º ${LLMS_NAP.abogadoIcab}.`,
        `- [Guardia 24 h](${LLMS_NAP.telefonoGuardiaHref}): Teléfono de guardia del abogado.`,
        `- [WhatsApp](${LLMS_NAP.whatsappHref}): Triaje inicial 24 h con asistente automático.`,
        '',
        '## Juzgados de guardia por partido judicial',
        '',
        `- [Directorio de juzgados](${SITE_BASE_URL}/juzgados): Qué juzgado de guardia corresponde a cada municipio de la provincia de Barcelona.`,
    ];

    for (const c of courts) {
        const courtUrl = `${SITE_BASE_URL}/juzgados/${c.slug}`;
        if (c.slug === 'barcelona') {
            lines.push(`- [${c.judicialDistrict}](${courtUrl}): Juzgado de guardia de Barcelona ciudad.`);
        } else {
            const n = c.municipalities.length;
            const label = n === 1 ? '1 municipio' : `${n} municipios`;
            lines.push(
                `- [${c.judicialDistrict}](${courtUrl}): Partido judicial de ${c.judicialDistrict} (${label}): ${c.municipalities.join(', ')}.`
            );
        }
    }

    lines.push(
        '',
        '## Glosario',
        '',
        `- [Glosario penal de tráfico](${SITE_BASE_URL}/glosario): Definiciones de los conceptos del procedimiento penal por delitos contra la seguridad vial.`,
        '',
        '## Optional',
        '',
        `- [Versión completa](${SITE_BASE_URL}/llms-full.txt): Honorarios detallados, preguntas frecuentes de cada servicio, juzgados de guardia con dirección y municipios, y glosario completo.`,
        `- [Perfil profesional del abogado](${LLMS_NAP.abogadoWebPersonal}): Web personal de ${LLMS_NAP.abogadoNombre}.`
    );

    return lines.join('\n') + '\n';
}

/**
 * Renders /llms-full.txt from Supabase data and live DB pricing.
 */
export async function renderLlmsFull(): Promise<string> {
    const { courts, serviceFaqsBySlug, homepageFaqs, glossaryTerms, pricing } =
        await getLlmsFullDataset();

    const lines: string[] = [
        ...renderCabecera(pricing),
        '',
        '## Honorarios',
        `URL: ${SITE_BASE_URL}/honorarios`,
        '',
        '### Precio por servicio (procurador de los tribunales incluido)',
    ];

    if (pricing.available) {
        for (const slug of PENAL_SERVICE_SLUGS) {
            const svc = getServicePricing(pricing, slug);
            if (!svc?.base) continue;
            const vatText = pricing.showVatInclusivePrice
                ? ` (Total con IVA: ${formatEUR(svc.base.amountWithVat)})`
                : '';
            lines.push(
                `- **${svc.base.name}** (${SITE_BASE_URL}/${svc.slug}): ${formatEURCompact(svc.base.amount)} + IVA${vatText}. ${svc.base.includes || svc.base.description || 'Procurador incluido.'}`
            );
        }
    } else {
        lines.push(`- **Defensa penal**: ${CONSULTAR_HONORARIOS_LABEL}.`);
    }

    lines.push('', '### Suplementos tasados');

    if (pricing.available && pricing.supplements.length > 0) {
        for (const sup of pricing.supplements) {
            const priceLabel =
                sup.pricingMode === 'fixed' && sup.amount !== null
                    ? `+${formatEURCompact(sup.amount)} + IVA${
                          pricing.showVatInclusivePrice && sup.amountWithVat !== null
                              ? ` (Total con IVA: +${formatEUR(sup.amountWithVat)})`
                              : ''
                      }`
                    : 'Presupuesto específico por escrito';
            lines.push(
                `- **${sup.name} (${priceLabel})**: ${sup.description || 'Según circunstancias del supuesto.'}`
            );
        }
    } else {
        lines.push(`- **Suplementos**: ${CONSULTAR_HONORARIOS_LABEL}.`);
    }

    lines.push(
        `- **Régimen fiscal y vigencia**: ${getPriceDisclaimerText(
            pricing.available ? pricing.validFromDisplay : null
        )}`,
        '',
        '### Formas de pago'
    );

    if (pricing.available && pricing.paymentOptions.length > 0) {
        const stdBase = getServicePricing(pricing, 'alcoholemia')?.base;
        for (const opt of pricing.paymentOptions) {
            if (opt.kind === 'split' && stdBase) {
                const s = splitPayment(
                    stdBase.amount,
                    opt,
                    stdBase.vatRate,
                    pricing.showVatInclusivePrice
                );
                lines.push(
                    `- ${opt.name}: ${opt.description || ''} Ejemplo sobre tarifa base: ${formatEUR(s.firstWithoutVat)} + IVA (${formatEUR(s.firstWithVat)} con IVA) a la firma + ${formatEUR(s.secondWithoutVat)} + IVA (${formatEUR(s.secondWithVat)} con IVA) a los ${opt.secondPaymentDays ?? 30} días.`.trim()
                );
            } else {
                lines.push(`- ${opt.name}: ${opt.description || ''}`.trim());
            }
        }
    } else {
        lines.push(
            '- Pago íntegro directo, financiación bancaria externa o pago fraccionado 60/40 según hoja de encargo.'
        );
    }

    lines.push('', '## Servicios');

    for (const svcMeta of LLMS_SERVICES) {
        const faqs = serviceFaqsBySlug[svcMeta.slug] || [];
        lines.push(
            '',
            `### ${svcMeta.title}`,
            `URL: ${svcMeta.url}`,
            svcMeta.summary,
            'Preguntas frecuentes:'
        );

        for (const faq of faqs) {
            lines.push(`**P:** ${renderPriceTokens(faq.question.trim(), pricing)}`);
            lines.push(`**R:** ${renderPriceTokens(faq.answer.trim(), pricing)}`);
        }
    }

    const puntosSvc = pricing.available ? getServicePricing(pricing, 'defensa-puntos-carnet') : null;
    const puntosBase = puntosSvc?.base ?? null;
    const puntosBonus = puntosSvc?.successFee ?? null;
    const puntosFaqs = serviceFaqsBySlug['defensa-puntos-carnet'] || [];

    lines.push(
        '',
        '### Recurso de multas y puntos del carnet (toda España)',
        `URL: ${SITE_BASE_URL}/defensa-puntos-carnet`,
        'Defensa administrativa telemática ante la DGT, Servei Català de Trànsit, Trafikoa, Navarra y Ayuntamientos.',
        puntosBase
            ? `- ${puntosBase.name}: ${formatEURCompact(puntosBase.amount)} + IVA${
                  pricing.showVatInclusivePrice
                      ? ` (Total con IVA: ${formatEUR(puntosBase.amountWithVat)})`
                      : ''
              } (${puntosBase.includes || puntosBase.description || 'Vía administrativa completa'})`
            : `- Provisión base: ${CONSULTAR_HONORARIOS_LABEL}`,
        ...(puntosBonus
            ? [
                  `- ${puntosBonus.name}: ${formatEURCompact(puntosBonus.amount)} + IVA${
                      pricing.showVatInclusivePrice
                          ? ` (Total con IVA: ${formatEUR(puntosBonus.amountWithVat)})`
                          : ''
                  } (${puntosBonus.conditions || puntosBonus.description || 'Condicionado a conservar el permiso'})`,
              ]
            : []),
        getPriceDisclaimerText(
            puntosBase?.validFromDisplay ?? (pricing.available ? pricing.validFromDisplay : null)
        )
    );

    if (puntosFaqs.length > 0) {
        lines.push('Preguntas frecuentes:');
        for (const faq of puntosFaqs) {
            lines.push(`**P:** ${renderPriceTokens(faq.question.trim(), pricing)}`);
            lines.push(`**R:** ${renderPriceTokens(faq.answer.trim(), pricing)}`);
        }
    }

    lines.push('', '## Preguntas frecuentes generales');

    for (const faq of homepageFaqs) {
        lines.push(`**P:** ${renderPriceTokens(faq.question.trim(), pricing)}`);
        lines.push(`**R:** ${renderPriceTokens(faq.answer.trim(), pricing)}`);
    }

    lines.push('', '## Juzgados de guardia por partido judicial');

    for (const c of courts) {
        const courtUrl = `${SITE_BASE_URL}/juzgados/${c.slug}`;
        const n = c.municipalities.length;
        lines.push(
            '',
            `### ${c.judicialDistrict}`,
            `URL: ${courtUrl}`,
            `Dirección del juzgado: ${c.address}`,
            `Municipios (${n}): ${c.municipalities.join(', ')}`
        );
    }

    lines.push('', '## Glosario');

    for (const term of glossaryTerms) {
        const termUrl = `${SITE_BASE_URL}/glosario/${term.slug}`;
        const cleanDesc = (term.description || '').replace(/\r?\n+/g, ' ').trim();
        lines.push('', `### ${term.name}`, cleanDesc, `URL: ${termUrl}`);
    }

    return lines.join('\n') + '\n';
}
