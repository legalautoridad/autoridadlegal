import {
    CONSULTAR_HONORARIOS_LABEL,
    createUnavailablePricingSnapshot,
    formatEUR,
    formatEURCompact,
    getPriceDisclaimerText,
    getServicePricing,
    getSupplementByCode,
    splitPayment,
    type PublicPricingSnapshot,
} from '@/lib/pricing/public-helpers';

export interface BasePriceRow {
    servicio: string;
    base: string;
    iva: string;
    total: string;
}

export interface SupplementRow {
    circunstancia: string;
    suplemento: string;
    aplica: string;
    descripcion: string;
}

export interface Payment6040Row {
    servicio: string;
    precioTotal: string;
    pago60: string;
    pago40: string;
}

export interface SectionConfig {
    id: string;
    number: string;
    title: string;
    content?: string;
    items?: string[];
    basePricesTable?: BasePriceRow[];
    supplementsTable?: SupplementRow[];
    payment6040Table?: Payment6040Row[];
    accumulationNote?: string;
    signatureBlock?: {
        professional: {
            name: string;
            icab: string;
        };
        client: {
            name: string;
            document: string;
        };
    };
}

export interface AcuerdoHonorariosConfig {
    title: string;
    subtitle: string;
    version: string;
    effectiveDate: string;
    canonicalUrl: string;
    pdfUrl: string;
    professional: {
        name: string;
        condition: string;
        barAssociation: string;
        barNumber: string;
        brand: string;
        address: string;
        phone: string;
        email: string;
        website: string;
        professionalWebsite: string;
        privacyPolicyUrl: string;
    };
    sections: SectionConfig[];
}

function formatAppliesToShort(slugs: string[]): string {
    if (slugs.length === 0) return 'Según supuesto';
    const penal = slugs.filter((s) => s !== 'defensa-puntos-carnet');
    if (penal.length >= 5) return 'Todos los servicios penales';
    const labels: Record<string, string> = {
        alcoholemia: 'Alcoholemia',
        drogas: 'Drogas',
        velocidad: 'Velocidad',
        'sin-carnet': 'Sin carnet',
        profesionales: 'Profesionales',
    };
    return penal.map((s) => labels[s] ?? s).join(', ');
}

export function buildAcuerdoHonorariosConfig(
    pricing: PublicPricingSnapshot
): AcuerdoHonorariosConfig {
    const stdSvc = pricing.available ? getServicePricing(pricing, 'alcoholemia') : null;
    const proSvc = pricing.available ? getServicePricing(pricing, 'profesionales') : null;
    const stdBase = stdSvc?.base ?? null;
    const proBase = proSvc?.base ?? null;

    const detenidoSup = pricing.available
        ? getSupplementByCode(pricing, 'asistencia_detenido')
        : null;
    const noConfSup = pricing.available ? getSupplementByCode(pricing, 'no_conformidad') : null;
    const detainedLabel =
        detenidoSup?.pricingMode === 'fixed' && detenidoSup.amount !== null
            ? `+${formatEURCompact(detenidoSup.amount)} + IVA`
            : CONSULTAR_HONORARIOS_LABEL;
    const noConfLabel =
        noConfSup?.pricingMode === 'fixed' && noConfSup.amount !== null
            ? `+${formatEURCompact(noConfSup.amount)} + IVA`
            : CONSULTAR_HONORARIOS_LABEL;

    const disclaimerText = getPriceDisclaimerText(
        pricing.available ? pricing.validFromDisplay : null
    );

    const basePricesTable: BasePriceRow[] = [];
    if (stdBase) {
        const vatAmount = Math.round((stdBase.amountWithVat - stdBase.amount) * 100) / 100;
        basePricesTable.push({
            servicio:
                'Alcoholemia, Drogas al volante, Exceso de velocidad o Conducir sin carné',
            base: formatEUR(stdBase.amount),
            iva: `${formatEUR(vatAmount)} (${stdBase.vatRate} %)`,
            total: pricing.showVatInclusivePrice
                ? formatEUR(stdBase.amountWithVat)
                : `${formatEUR(stdBase.amount)} + IVA`,
        });
    }
    if (proBase) {
        const vatAmount = Math.round((proBase.amountWithVat - proBase.amount) * 100) / 100;
        basePricesTable.push({
            servicio: 'Conductores profesionales (C, D, E) — Primera Instancia',
            base: formatEUR(proBase.amount),
            iva: `${formatEUR(vatAmount)} (${proBase.vatRate} %)`,
            total: pricing.showVatInclusivePrice
                ? formatEUR(proBase.amountWithVat)
                : `${formatEUR(proBase.amount)} + IVA`,
        });
    }
    if (basePricesTable.length === 0) {
        basePricesTable.push({
            servicio: 'Defensa penal en juicio rápido de seguridad vial',
            base: CONSULTAR_HONORARIOS_LABEL,
            iva: '21 % (según hoja de encargo)',
            total: CONSULTAR_HONORARIOS_LABEL,
        });
    }

    const supplementsTable: SupplementRow[] =
        pricing.available && pricing.supplements.length > 0
            ? pricing.supplements.map((sup) => ({
                  circunstancia: sup.name,
                  suplemento:
                      sup.pricingMode === 'fixed' && sup.amount !== null
                          ? `+${formatEURCompact(sup.amount)} + IVA${
                                pricing.showVatInclusivePrice && sup.amountWithVat !== null
                                    ? ` (Con IVA: +${formatEUR(sup.amountWithVat)})`
                                    : ''
                            }`
                          : 'Presupuesto específico por escrito',
                  aplica: formatAppliesToShort(sup.serviceSlugs),
                  descripcion: sup.description || 'Según alcance fijado en la hoja de encargo.',
              }))
            : [
                  {
                      circunstancia: 'Suplementos tasados según circunstancias',
                      suplemento: CONSULTAR_HONORARIOS_LABEL,
                      aplica: 'Según supuesto',
                      descripcion:
                          'Los suplementos aplicables se concretan por escrito antes de firmar la hoja de encargo.',
                  },
              ];

    const splitOpt = pricing.paymentOptions.find((o) => o.kind === 'split');
    const firstPct = splitOpt?.firstPaymentPct ?? 60;
    const secondDays = splitOpt?.secondPaymentDays ?? 30;
    const payment6040Table: Payment6040Row[] = [];

    if (stdBase) {
        const s = splitPayment(
            stdBase.amount,
            { firstPaymentPct: firstPct },
            stdBase.vatRate,
            pricing.showVatInclusivePrice
        );
        payment6040Table.push({
            servicio: `Tarifa base (${formatEURCompact(stdBase.amount)} + IVA)`,
            precioTotal: pricing.showVatInclusivePrice
                ? formatEUR(s.totalWithVat)
                : formatEUR(s.baseAmount),
            pago60: formatEUR(s.firstDisplayAmount),
            pago40: formatEUR(s.secondDisplayAmount),
        });
    }
    if (proBase) {
        const s = splitPayment(
            proBase.amount,
            { firstPaymentPct: firstPct },
            proBase.vatRate,
            pricing.showVatInclusivePrice
        );
        payment6040Table.push({
            servicio: `Conductores profesionales (${formatEURCompact(proBase.amount)} + IVA)`,
            precioTotal: pricing.showVatInclusivePrice
                ? formatEUR(s.totalWithVat)
                : formatEUR(s.baseAmount),
            pago60: formatEUR(s.firstDisplayAmount),
            pago40: formatEUR(s.secondDisplayAmount),
        });
    }
    if (payment6040Table.length === 0) {
        payment6040Table.push({
            servicio: 'Servicio contratado en hoja de encargo',
            precioTotal: CONSULTAR_HONORARIOS_LABEL,
            pago60: `${firstPct} % a la firma`,
            pago40: `${Math.round(100 - firstPct)} % a ${secondDays} días`,
        });
    }

    return {
        title: 'Hoja de Encargo Profesional',
        subtitle:
            'Modelo Estándar de Asistencia Jurídica en Juicio Rápido por Delito Contra la Seguridad Vial',
        version: '1.0',
        effectiveDate: pricing.available ? pricing.validFromDisplay : 'Vigente en hoja de encargo',
        canonicalUrl: 'https://www.autoridad.legal/acuerdo-honorarios',
        pdfUrl: '/acuerdo-honorarios.pdf',
        professional: {
            name: 'Santiago Giménez Olavarriaga',
            condition: 'Abogado penalista ejerciente',
            barAssociation: 'Ilustre Colegio de la Abogacía de Barcelona (ICAB)',
            barNumber: '31.389',
            brand: 'Autoridad Legal',
            address: 'Av. Diagonal 437, Principal 3ª, 08036 Barcelona',
            phone: '+34 605 118 871',
            email: 'santiago@gimenezolavarriaga.abogado',
            website: 'https://www.autoridad.legal',
            professionalWebsite: 'https://www.gimenezolavarriaga.abogado',
            privacyPolicyUrl: 'https://www.autoridad.legal/legal/privacy',
        },
        sections: [
            {
                id: 'identificacion',
                number: '1',
                title: 'Identificación del profesional y del cliente',
                content: `El profesional responsable de la dirección jurídica es Santiago Giménez Olavarriaga, letrado colegiado nº 31.389 del Ilustre Colegio de la Abogacía de Barcelona (ICAB), con domicilio profesional en Av. Diagonal 437, Principal 3ª, 08036 Barcelona.

En las hojas de encargo individualizadas se incorporan los datos identificativos y de contacto facilitados por el cliente (nombre completo, DNI/NIE/pasaporte, domicilio, teléfono y correo electrónico) para la gestión del encargo y la defensa jurídica contratada.`,
            },
            {
                id: 'objeto',
                number: '2',
                title: 'Objeto del encargo',
                content: `El cliente encarga al profesional la prestación de asistencia jurídica en relación con un procedimiento de juicio rápido o actuación penal por delito contra la seguridad vial (alcoholemia, drogas al volante, exceso de velocidad, conducción sin carné o situación específica de conductor profesional) ante el juzgado o partido judicial competente.

El servicio contratado corresponde a la defensa técnica en el procedimiento con conformidad o procedimiento de primera instancia dentro del alcance descrito en esta hoja. La aceptación de este encargo no supone garantía de un resultado judicial concreto, el cual corresponde en exclusiva a los órganos judiciales según los hechos y pruebas del procedimiento.`,
            },
            {
                id: 'actuaciones-incluidas',
                number: '3',
                title: 'Actuaciones incluidas',
                content: 'Dentro del alcance contratado se incluyen las siguientes actuaciones:',
                items: [
                    'Análisis inicial de la información facilitada por el cliente.',
                    'Revisión de la documentación disponible y fiscalización técnica del atestado policial.',
                    'Orientación jurídica y diseño de la estrategia procesal del procedimiento.',
                    'Preparación de la actuación ante el Juzgado de Guardia o Juzgado de Instrucción.',
                    'Coordinación de la asistencia presencial letrada.',
                    'Asistencia letrada al juicio rápido con conformidad (o procedimiento completo en primera instancia para conductores profesionales).',
                    'Coordinación con el procurador de los tribunales cuando su intervención esté incluida.',
                    'Información puntual e ininterrumpida al cliente sobre el desarrollo de la actuación.',
                    'Entrega de la resolución formal y documentación judicial correspondiente.',
                ],
            },
            {
                id: 'actuaciones-no-incluidas',
                number: '4',
                title: 'Actuaciones no incluidas',
                content: 'Salvo contratación o pacto escrito posterior, no están incluidas:',
                items: [
                    `Asistencia letrada al detenido en comisaría salvo suplemento específico (${detainedLabel}).`,
                    `Juicios rápidos sin conformidad para los 4 servicios base salvo contratación de suplemento (${noConfLabel}).`,
                    'Recursos de apelación ante la Audiencia Provincial, queja o nulidad de actuaciones (excluido expresamente en todos los servicios, incluido conductores profesionales).',
                    'Procedimientos penales ordinarios posteriores o independientes de la primera instancia.',
                    'Accidentes de tráfico con daños materiales o corporales a terceros.',
                    'Accidentes con lesiones o reclamaciones civiles derivadas.',
                    'Informes periciales de terceros (metrológicos, médicos, reconstrucción de accidentes).',
                    'Actuaciones ante juzgados distintos de los identificados en la hoja de encargo.',
                    'Incidentes de ejecución de sentencia o revocación de suspensión de pena.',
                ],
            },
            {
                id: 'precio-base',
                number: '5',
                title: 'Precio del servicio base y régimen fiscal',
                content: `Honorarios profesionales técnicos de dirección letrada para el supuesto base en juicios rápidos de seguridad vial ante los juzgados de la provincia de Barcelona. Incluye la representación procesal del Procurador de los Tribunales (0,00 € adicionales):

${disclaimerText}`,
                basePricesTable,
            },
            {
                id: 'suplementos',
                number: '6',
                title: 'Suplementos tasados',
                content:
                    'Los suplementos solo se aplican cuando la circunstancia correspondiente concurre y exige un alcance distinto del servicio base, comunicándose siempre por escrito antes de la contratación. Las cuantías reflejadas corresponden a honorarios profesionales sin IVA:',
                supplementsTable,
                accumulationNote:
                    'Nota sobre cláusula de acumulación: La Hoja de Encargo individualizada concretará, en función del supuesto del cliente, si los suplementos concurrentes se estructuran mediante acumulación justificada por actuaciones independientes o mediante presupuesto cerrado final único.',
            },
            {
                id: 'formas-pago',
                number: '7',
                title: 'Formas de pago y facilidades',
                content: `El cliente puede elegir entre las modalidades de pago disponibles:
• Pago íntegro directo al formalizar la hoja de encargo.
• Modalidad híbrida de pago fraccionado ${firstPct}/${Math.round(100 - firstPct)}.
• Financiación bancaria externa en cuotas mensuales (Klarna/Stripe), sujeta a aprobación de la entidad financiera colaboradora.`,
            },
            {
                id: 'modalidad-6040',
                number: '8',
                title: `Modalidad de pago ${firstPct}/${Math.round(100 - firstPct)}`,
                content: `La modalidad híbrida ${firstPct}/${Math.round(100 - firstPct)} permite abonar el ${firstPct} % inicial al contratar y el ${Math.round(100 - firstPct)} % restante a los ${secondDays} días (${pricing.showVatInclusivePrice ? 'importes con IVA incluido' : 'importes sin IVA'}):`,
                payment6040Table,
            },
            {
                id: 'impago',
                number: '9',
                title: 'Impago del importe pendiente',
                content:
                    'En caso de rechazo, devolución o falta de pago del segundo cargo pendiente en la modalidad fraccionada, la hoja de encargo puede prever un recargo en concepto de gestión de impago y recobro (especificado por escrito antes de la firma), además de los importes pendientes y acciones de reclamación correspondientes.',
            },
            {
                id: 'colaboracion',
                number: '10',
                title: 'Documentación y colaboración del cliente',
                content:
                    'El cliente se compromete a facilitar información veraz y completa, entregar la documentación disponible, comunicar citaciones judiciales de inmediato y seguir las indicaciones técnicas del letrado.',
            },
            {
                id: 'informacion-procedimiento',
                number: '11',
                title: 'Información sobre el procedimiento',
                content:
                    'El profesional informará puntualmente sobre las actuaciones esenciales, opciones procesales y consecuencias previsibles de la conformidad o del juicio ordinario.',
            },
            {
                id: 'comunicacion',
                number: '12',
                title: 'Comunicación con el cliente',
                content:
                    'Las comunicaciones se realizarán por teléfono, correo electrónico, mensajería profesional y plataformas electrónicas seguras.',
            },
            {
                id: 'proteccion-datos',
                number: '13',
                title: 'Protección de datos personales',
                content: `El responsable del tratamiento es Santiago Giménez Olavarriaga (Av. Diagonal 437, Principal 3ª, 08036 Barcelona, santiago@gimenezolavarriaga.abogado). Los datos se tratarán para prestar la asistencia jurídica contratada, gestionar la facturación y cumplir obligaciones deontológicas y legales.

Puede consultar la información completa sobre privacidad y ejercicio de derechos en la Política de Privacidad oficial: https://www.autoridad.legal/legal/privacy.`,
            },
            {
                id: 'facturacion',
                number: '14',
                title: 'Facturación',
                content:
                    'El profesional emitirá la factura oficial correspondiente con liquidación formal de los tributos legalmente aplicables conforme a la legislación fiscal vigente (IVA al tipo general del 21% o retenciones de IRPF aplicables), derechos de procurador y suplementos acordados.',
            },
            {
                id: 'desistimiento',
                number: '15',
                title: 'Desistimiento y terminación',
                content:
                    'Se recabará autorización expresa para el inicio inmediato de las actuaciones de urgencia. La terminación anticipada no elimina los honorarios devengados por actuaciones ya realizadas.',
            },
            {
                id: 'sustitucion',
                number: '16',
                title: 'Sustitución o colaboración profesional',
                content:
                    'Cuando la asistencia urgente en guardia lo requiera, el profesional podrá coordinarse con otros letrados o procuradores garantizando la máxima calidad defensiva.',
            },
            {
                id: 'reclamaciones',
                number: '17',
                title: 'Reclamaciones y solución de controversias',
                content:
                    'Las consultas o reclamaciones profesionales podrán dirigirse ante el letrado y, en su caso, ante los servicios de información y arbitraje del Ilustre Colegio de la Abogacía de Barcelona (www.icab.cat).',
            },
            {
                id: 'aceptacion-firma',
                number: '18',
                title: 'Modelización de Aceptación',
                content:
                    'La Hoja de Encargo individualizada formalizada con cada cliente recoge expresamente la modalidad de pago elegida, el desglose final de suplementos aprobados y la liquidación formal de tributos aplicables.',
            },
            {
                id: 'firma',
                number: '19',
                title: 'Firma',
                content: 'En [lugar], a [fecha].',
                signatureBlock: {
                    professional: {
                        name: 'Santiago Giménez Olavarriaga',
                        icab: '31.389',
                    },
                    client: {
                        name: '[nombre completo]',
                        document: '[DNI/NIE/Pasaporte]',
                    },
                },
            },
        ],
    };
}

export const ACUERDO_HONORARIOS_CONFIG: AcuerdoHonorariosConfig = buildAcuerdoHonorariosConfig(
    createUnavailablePricingSnapshot()
);
