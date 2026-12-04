export interface LabeledTextItem {
    boldPrefix: string;
    text: string;
}

export interface DelitoSeguridadVialRow {
    delitoBold: string;
    delitoRest: string;
    penaPrision: string;
    multaOTbc: string;
    privacionConducir: string;
    penaMinimaConformidad: string;
}

export interface TramoAlcoholemiaRow {
    tasaAire: string;
    equivalenciaSangre: string;
    perfilConductor: string;
    viaJuridica: string;
    sancionOPena: string;
    puntosDgt: string;
}

export interface FaqTable {
    caption: string;
    headers: string[];
    rows: string[][];
}

export interface DerechoPenalVialFaq {
    number: number;
    question: string;
    directAnswer: string;
    analysis: {
        intro: string;
        table?: FaqTable;
        bullets?: LabeledTextItem[];
        closingParagraphs?: Array<
            | { type: 'plain'; text: string }
            | { type: 'labeled'; boldPrefix: string; text: string }
        >;
    };
}

export const DERECHO_PENAL_VIAL_CONTENT = {
    slug: 'derecho-penal-vial',
    canonicalUrl: 'https://www.autoridad.legal/derecho-penal-vial',
    dateModified: '2026-12-04',
    seo: {
        title: 'Delitos contra la Seguridad Vial: Penas y Tasas | Autoridad Legal',
        // 154 caracteres exactos, extraída de la introducción:
        description:
            'Qué penas fija el Código Penal en delitos de tráfico en España, cómo funciona la rebaja de un tercio por conformidad y cuándo la alcoholemia es delito.',
    },
    h1: 'Delitos contra la Seguridad Vial en España: Penas, Conformidad y Tasas de Alcoholemia',
    intro: {
        lead: 'Si has dado positivo en un control de alcoholemia, te han citado para un juicio rápido o necesitas saber qué consecuencias tiene un delito de tráfico en España, estas tablas resumen de forma clara qué penas fija el Código Penal, cómo funciona la rebaja de un tercio por conformidad y cuándo una tasa de alcoholemia pasa de multa administrativa a delito penal.',
        marcoNormativo: {
            boldPrefix: 'Marco normativo de referencia:',
            text: 'Ley Orgánica 10/1995 (Código Penal), Ley de Enjuiciamiento Criminal (art. 801), Real Decreto Legislativo 6/2015 (Ley sobre Tráfico, Circulación de Vehículos a Motor y Seguridad Vial), Orden ICT/155/2020 y jurisprudencia de la Sala Segunda del Tribunal Supremo y del Tribunal Constitucional.',
        },
    },
    tablaDelitos: {
        id: 'tabla-delitos-seguridad-vial',
        heading: 'Tabla 1: Delitos contra la seguridad vial y penas con conformidad en juicio rápido',
        caption: 'Tabla 1: Delitos contra la seguridad vial y penas con conformidad en juicio rápido',
        intro: 'En un juicio rápido, si el acusado reconoce los hechos ante el juzgado de guardia y se cumplen los requisitos del artículo 801 de la Ley de Enjuiciamiento Criminal (LECrim), la pena solicitada por la acusación se reduce automáticamente en un tercio.',
        headers: [
            'Delito y artículo del Código Penal',
            'Pena de prisión',
            'Multa o TBC (alternativa)',
            'Privación del derecho a conducir',
            'Pena mínima con conformidad (-1/3, art. 801 LECrim)',
        ],
        rows: [
            {
                delitoBold: 'Exceso de velocidad punible',
                delitoRest:
                    '(Art. 379.1 CP). Superar en más de 60 km/h (vía urbana) o más de 80 km/h (vía interurbana) el límite permitido.',
                penaPrision: '3 a 6 meses',
                multaOTbc: 'Multa de 6 a 12 meses o TBC de 31 a 90 días',
                privacionConducir: 'Superior a 1 año y hasta 4 años (preceptiva y acumulativa)',
                penaMinimaConformidad:
                    'Multa: 4 meses (120 días; cuota mínima legal de 2 €/día = 240 €) o 21 días de TBC. Retirada de carnet: 8 meses y 1 día. Si se pactan hasta 30 días de TBC y retirada de hasta 1 año, ambas penas son leves (cancelación en 6 meses, arts. 33.4 y 136 CP).',
            },
            {
                delitoBold: 'Conducción con alcohol o drogas',
                delitoRest:
                    '(Art. 379.2 CP). Tasa superior a 0,60 mg/l en aire espirado (superior a 1,2 g/l en sangre) o conducción bajo la influencia acreditada.',
                penaPrision: '3 a 6 meses',
                multaOTbc: 'Multa de 6 a 12 meses o TBC de 31 a 90 días',
                privacionConducir: 'Superior a 1 año y hasta 4 años (preceptiva y acumulativa)',
                penaMinimaConformidad:
                    'Multa: 4 meses (cuota mínima legal de 240 €) o 21 días de TBC. Retirada de carnet: 8 meses y 1 día (mínimo legal). Cabe condena penal con tasas iguales o inferiores a 0,60 mg/l si se acredita influencia efectiva en la conducción.',
            },
            {
                delitoBold: 'Conducción temeraria',
                delitoRest:
                    '(Art. 380 CP). Temeridad manifiesta que pone en peligro concreto la vida o integridad de las personas.',
                penaPrision: '6 meses a 2 años',
                multaOTbc: 'No contempla multa ni TBC alternativos',
                privacionConducir: 'Superior a 1 año y hasta 6 años (preceptiva y acumulativa)',
                penaMinimaConformidad:
                    'Prisión: 4 meses (susceptible de suspensión conforme a los arts. 80 y ss. CP si se cumplen los requisitos legales). Retirada de carnet: 8 meses y 1 día. Posible comiso del vehículo (art. 385 bis CP), sujeto a interpretación restrictiva y juicio de proporcionalidad (STS 8/2025, Sala Segunda, de 16 de enero de 2025, rec. 5623/2022, ECLI:ES:TS:2025:50).',
            },
            {
                delitoBold: 'Negativa a someterse a las pruebas',
                delitoRest:
                    '(Art. 383 CP). Negarse a realizar las pruebas legalmente establecidas de alcoholemia o drogas tras requerimiento legítimo.',
                penaPrision: '6 meses a 1 año',
                multaOTbc: 'No contempla multa ni TBC alternativos',
                privacionConducir: 'Superior a 1 año y hasta 4 años (preceptiva y acumulativa)',
                penaMinimaConformidad:
                    'Prisión: 4 meses (susceptible de suspensión ex arts. 80 y ss. CP). Retirada de carnet: 8 meses y 1 día. Si concurre con delito de conducción bajo la influencia del art. 379.2 CP, se sancionan en concurso real (se suman ambas penas).',
            },
            {
                delitoBold: 'Conducción sin permiso',
                delitoRest:
                    '(Art. 384 CP). Pérdida total de puntos, privación judicial del permiso o no haberlo obtenido nunca.',
                penaPrision: '3 a 6 meses',
                multaOTbc: 'Multa de 12 a 24 meses o TBC de 31 a 90 días',
                privacionConducir: 'No prevé privación de carnet',
                penaMinimaConformidad:
                    'Multa: 8 meses (240 días; cuota mínima legal de 2 €/día = 480 €) o 21 días de TBC. Retirada de carnet: ninguna. En pérdida de vigencia administrativa exige dolo: conocimiento efectivo por el conductor de que carece de permiso válido (STS 360/2025, Sala Segunda, de 10 de abril de 2025, rec. 7197/2022, ECLI:ES:TS:2025:1697).',
            },
        ] satisfies DelitoSeguridadVialRow[],
        clavesPracticas: {
            heading: 'Claves prácticas sobre la conformidad en juicio rápido (art. 801 LECrim)',
            items: [
                {
                    boldPrefix: 'Mínimo legal de retirada de carnet:',
                    text: 'El Código Penal fija la privación mínima del permiso en tiempo «superior a un año», lo que equivale a 1 año y 1 día (366 días). Al aplicar la reducción obligatoria de un tercio por conformidad, la retirada mínima queda fijada en 8 meses y 1 día (244 días), que se cumple de forma continua e ininterrumpida.',
                },
                {
                    boldPrefix: 'Cancelación de antecedentes en 6 meses:',
                    text: 'Si la conformidad se pacta con Trabajos en Beneficio de la Comunidad de 21 días (pena leve al no superar los 30 días) y retirada de carnet de 8 meses y 1 día (pena leve al no superar el año), el plazo sin delinquir para cancelar los antecedentes penales tras extinguir la condena es de 6 meses (arts. 33.4 y 136 CP). En cambio, la multa de 4 meses tiene consideración de pena menos grave y exige un plazo de 2 años.',
                },
                {
                    boldPrefix: 'Impacto frente a la aseguradora:',
                    text: 'Aceptar una sentencia de conformidad supone reconocer los hechos probados de la acusación. Si hubo un accidente de tráfico, ese reconocimiento puede facilitar que la compañía aseguradora ejercite posteriormente la acción de repetición para reclamar al conductor las indemnizaciones abonadas a terceros, dentro del plazo de prescripción de un año desde el pago (art. 10 LRCSCVM; SSTS 721/2014, rec. 2592/2012, y 727/2014, rec. 131/2013, ambas de la Sala Primera del Tribunal Supremo, de 17 de diciembre de 2014).',
                },
            ] satisfies LabeledTextItem[],
        },
    },
    tablaTramosAlcoholemia: {
        id: 'tabla-tramos-alcoholemia',
        heading: 'Tabla 2: Tasas de alcoholemia (vía administrativa frente a vía penal)',
        caption: 'Tabla 2: Tasas de alcoholemia (vía administrativa frente a vía penal)',
        intro: 'No todos los positivos en alcoholemia acaban en un juzgado. La diferencia entre una multa administrativa (con pérdida de puntos) y un delito penal depende de la tasa arrojada en el etilómetro evidencial —una vez aplicado el margen de error— y de si existían síntomas evidentes de afectación en la conducción.',
        headers: [
            'Tasa en aire espirado (mg/l)',
            'Equivalencia en sangre (g/l)',
            'Perfil del conductor',
            'Vía jurídica',
            'Sanción o pena habitual',
            'Puntos DGT',
        ],
        rows: [
            {
                tasaAire: '0,15 a 0,30 mg/l',
                equivalenciaSangre: '0,30 a 0,60 g/l',
                perfilConductor: 'Conductores noveles (menos de 2 años de carnet) y profesionales',
                viaJuridica: 'Administrativa (Art. 14.1 LTSV y art. 20 RGCir)',
                sancionOPena: 'Multa de 500 € (250 € con pronto pago del 50 % en 20 días naturales)',
                puntosDgt: '4 puntos',
            },
            {
                tasaAire: '0,25 a 0,50 mg/l',
                equivalenciaSangre: '0,50 a 1,00 g/l',
                perfilConductor: 'Conductores generales',
                viaJuridica: 'Administrativa (Art. 14.1 LTSV y art. 20 RGCir)',
                sancionOPena: 'Multa de 500 € (250 € con pronto pago del 50 % en 20 días naturales)',
                puntosDgt: '4 puntos',
            },
            {
                tasaAire: 'Más de 0,30 hasta 0,60 mg/l (noveles/pro); más de 0,50 hasta 0,60 mg/l (generales)',
                equivalenciaSangre: 'Más de 0,60 a 1,20 g/l (pro); más de 1,00 a 1,20 g/l (gen)',
                perfilConductor: 'Todos los conductores (sin afectación psicofísica acreditada para el tipo penal)',
                viaJuridica: 'Administrativa (Infracción muy grave, art. 77.c LTSV)',
                sancionOPena:
                    'Multa de 1.000 € (500 € con pronto pago del 50 %). También aplicable a reincidentes administrativos en alcoholemia.',
                puntosDgt: '6 puntos',
            },
            {
                tasaAire:
                    'Entre 0,25 y 0,60 mg/l (generales) o 0,15 y 0,60 mg/l (noveles/pro) con signos de influencia',
                equivalenciaSangre: '0,50 a 1,20 g/l (gen); 0,30 a 1,20 g/l (pro)',
                perfilConductor: 'Cualquier conductor con afectación psicofísica acreditada en la conducción',
                viaJuridica: 'PENAL. Art. 379.2 (primer inciso) CP',
                sancionOPena:
                    'Prisión de 3 a 6 meses, multa de 6 a 12 meses o TBC de 31 a 90 días; y retirada de carnet de más de 1 año hasta 4 años.',
                puntosDgt: '0 puntos (Retirada judicial)',
            },
            {
                tasaAire: 'Superior a 0,60 mg/l (cifra neta tras margen de error)',
                equivalenciaSangre: 'Superior a 1,20 g/l',
                perfilConductor: 'Cualquier conductor',
                viaJuridica: 'PENAL. Art. 379.2 (segundo inciso) CP',
                sancionOPena:
                    'Prisión de 3 a 6 meses, multa de 6 a 12 meses o TBC de 31 a 90 días; y retirada de carnet de más de 1 año hasta 4 años.',
                puntosDgt: '0 puntos (Retirada judicial)',
            },
        ] satisfies TramoAlcoholemiaRow[],
        margenError: {
            heading: 'Margen de error del etilómetro y doctrina del redondeo en tasas límite (0,61 a 0,65 mg/l)',
            summary: {
                boldPrefix: 'En palabras sencillas:',
                text: 'Si das hasta 0,65 mg/l en un etilómetro con más de un año de uso, al restar el margen de error legal del 7,5 % y redondear hacia abajo a dos decimales, la cifra queda en 0,60 mg/l exactos. Como el Código Penal exige superar los 0,60 mg/l, el delito automático por tasa decae y el caso pasa a ser una multa administrativa, salvo que la acusación pruebe en juicio síntomas claros de embriaguez al volante.',
            },
            items: [
                {
                    boldPrefix: 'Margen de Error Máximo Permitido (EMP):',
                    text: 'Conforme a la Orden ICT/155/2020 (Anexo XIII), los etilómetros evidenciales en servicio tras su primer año o después de una reparación tienen un margen de error máximo permitido del 7,5 % (y del 5 % cuando se trata de instrumentos nuevos en su primer año de puesta en servicio).',
                },
                {
                    boldPrefix: 'Doctrina del Tribunal Supremo sobre el redondeo:',
                    text: 'Al descontar el 7,5 % sobre una lectura bruta de 0,65 mg/l se obtiene un resultado de 0,60125 mg/l (en el caso resuelto por la STS 418/2025, el resultado corregido fue de 0,60142 mg/l). La Sala Segunda del Tribunal Supremo, en la STS 788/2023, de 25 de octubre de 2023 (rec. 6084/2021, ECLI:ES:TS:2023:4596) y en la STS 418/2025, de 7 de mayo de 2025 (rec. 8498/2022, ECLI:ES:TS:2025:1974), consolida que debe aplicarse el redondeo hacia abajo a dos decimales en virtud del principio in dubio pro reo y la normativa metrológica, fijando la tasa computable en 0,60 mg/l.',
                },
                {
                    boldPrefix: 'Consecuencia procesal y control de síntomas:',
                    text: 'Al no superarse el umbral objetivo de 0,60 mg/l, no procede condena por el segundo inciso del art. 379.2 CP (Circular 10/2011 de la Fiscalía General del Estado). Para condenar por el primer inciso (conducción bajo la influencia), los síntomas concretos de embriaguez deben quedar debidamente acreditados en juicio y recogidos en el relato de hechos probados de la sentencia, sin que puedan suplirse omisiones fácticas en perjuicio del acusado mediante los fundamentos jurídicos (STS 104/2026, Sala Segunda, de 9 de febrero de 2026, rec. 4218/2023, ECLI:ES:TS:2026:467).',
                },
            ] satisfies LabeledTextItem[],
        },
        observatorioLink: {
            beforeLink:
                'Para consultar la comparativa técnica sobre validez probatoria de alcoholímetros de muestreo, etilómetros evidenciales y análisis de sangre, visita el ',
            linkText: 'Observatorio de Seguridad Vial de Santiago Giménez Olavarriaga',
            href: 'https://www.gimenezolavarriaga.abogado/observatorio',
            afterLink: '.',
        },
    },
    faqsSection: {
        heading: 'Preguntas Frecuentes sobre Juicios Rápidos, Puntos, Prisión y Antecedentes',
        directAnswerLabel: 'Respuesta directa:',
        analysisLabel: 'Análisis jurídico:',
        items: [
            {
                number: 1,
                question: '¿Cómo funciona la rebaja de un tercio de la pena en un juicio rápido por alcoholemia?',
                directAnswer:
                    'Si reconoces los hechos en el juzgado de guardia durante un juicio rápido, la ley te garantiza una reducción automática de un tercio de la pena que pida el Fiscal. Así, las penas mínimas habituales por alcoholemia bajan de 6 a 4 meses de multa (o de 31 a 21 días de trabajos en beneficio de la comunidad) y la retirada del carnet se reduce de 1 año y 1 día a 8 meses y 1 día.',
                analysis: {
                    intro: 'El artículo 801 de la Ley de Enjuiciamiento Criminal regula esta conformidad premial en la fase de diligencias urgentes ante el juzgado de guardia:',
                    table: {
                        caption: 'Reducción de un tercio de la pena en juicio rápido por alcoholemia (art. 801 LECrim)',
                        headers: [
                            'Concepto de pena',
                            'Petición mínima ordinaria del Fiscal (art. 379.2 CP)',
                            'Reducción legal de un tercio (art. 801 LECrim)',
                            'Pena definitiva en sentencia de conformidad',
                        ],
                        rows: [
                            [
                                'Multa económica',
                                '6 meses (180 cuotas diarias)',
                                'Reducción de 60 cuotas',
                                '4 meses (120 cuotas diarias)',
                            ],
                            [
                                'Trabajos en Beneficio de la Comunidad (TBC)',
                                '31 días',
                                'Reducción de 10 días',
                                '21 días',
                            ],
                            [
                                'Privación del derecho a conducir',
                                '1 año y 1 día (366 días)',
                                'Reducción de 122 días',
                                '8 meses y 1 día (244 días)',
                            ],
                        ],
                    },
                    closingParagraphs: [
                        {
                            type: 'plain',
                            text: 'Para que la conformidad premial sea aplicable deben concurrir los requisitos del artículo 801 LECrim: tramitación como diligencias urgentes (art. 795 LECrim), inexistencia de acusación particular (o adhesión de esta a la calificación del Fiscal) y que la pena de prisión solicitada, reducida en un tercio, no supere los dos años. Esta reducción obligatoria solo se garantiza en la comparecencia ante el juzgado de guardia; si el asunto pasa a juicio oral ante el Juzgado de lo Penal, la rebaja deja de ser automática.',
                        },
                    ],
                },
            },
            {
                number: 2,
                question: '¿Me quitan puntos del carnet si me condenan por vía penal por alcoholemia?',
                directAnswer:
                    'No. Una condena penal por alcoholemia nunca resta puntos del carnet de conducir. En lugar de quitarte puntos, el juez te impone directamente una pena de retirada del permiso (como mínimo 8 meses y 1 día en conformidad). La DGT no puede además descontarte puntos por los mismos hechos porque sería castigarte dos veces por lo mismo.',
                analysis: {
                    intro: 'La pérdida de puntos es una consecuencia exclusivamente administrativa regulada en el Real Decreto Legislativo 6/2015 (LTSV):',
                    table: {
                        caption: 'Diferencia de puntos DGT entre vía administrativa y vía penal por alcoholemia',
                        headers: [
                            'Tasa acreditada',
                            'Vía de tramitación',
                            'Consecuencia principal',
                            'Puntos DGT',
                        ],
                        rows: [
                            [
                                '0,25 a 0,50 mg/l (generales)',
                                'Administrativa',
                                'Multa de 500 € (art. 14.1 LTSV)',
                                '4 puntos',
                            ],
                            [
                                'Más de 0,50 hasta 0,60 mg/l',
                                'Administrativa',
                                'Multa de 1.000 € (art. 77.c LTSV)',
                                '6 puntos',
                            ],
                            [
                                'Más de 0,60 mg/l o influencia probada',
                                'Penal',
                                'Retirada judicial del carnet y pena principal (art. 379.2 CP)',
                                '0 puntos',
                            ],
                        ],
                    },
                    closingParagraphs: [
                        {
                            type: 'plain',
                            text: 'Por aplicación del artículo 85 de la Ley de Seguridad Vial y del principio constitucional non bis in idem, la apertura del proceso penal suspende el expediente administrativo sancionador y, una vez recaída sentencia penal condenatoria, el expediente administrativo se archiva sin detracción de puntos.',
                        },
                    ],
                },
            },
            {
                number: 3,
                question: '¿Cuándo puede implicar cárcel efectiva una condena por un delito contra la seguridad vial?',
                directAnswer:
                    'Lo habitual en una primera condena por alcoholemia es que se imponga multa o trabajos comunitarios, no cárcel. El riesgo real de ingresar en prisión aparece cuando la pena impuesta es de cárcel (por ejemplo, por conducción temeraria, negativa a soplar o reincidencia) y el juez deniega la suspensión de la condena porque tienes antecedentes penales previos relevantes sin cancelar, eres considerado reo habitual o no satisfaces las indemnizaciones a las víctimas del accidente pudiendo hacerlo.',
                analysis: {
                    intro: 'El artículo 80 del Código Penal permite suspender las penas privativas de libertad no superiores a dos años cuando sea razonable esperar que la ejecución de la prisión no resulta necesaria para evitar futuros delitos. Los factores que pueden llevar a denegar la suspensión son:',
                    bullets: [
                        {
                            boldPrefix: 'Antecedentes penales previos no cancelados (art. 80.2.1.ª CP):',
                            text: 'Para la suspensión ordinaria se exige haber delinquido por primera vez. No computan las condenas anteriores por delitos imprudentes o leves, los antecedentes ya cancelados o que debieran estarlo, ni aquellos que por su naturaleza o circunstancias carezcan de relevancia para valorar la probabilidad de comisión de delitos futuros (el precepto no limita los antecedentes computables únicamente a delitos «de la misma naturaleza»).',
                        },
                        {
                            boldPrefix: 'Reo habitual (art. 94 CP):',
                            text: 'Quien haya cometido tres o más delitos comprendidos en un mismo capítulo en un plazo no superior a cinco años queda fuera de la suspensión ordinaria.',
                        },
                        {
                            boldPrefix: 'Responsabilidad civil (art. 80.2.3.ª CP):',
                            text: 'Es requisito haber satisfecho las responsabilidades civiles derivadas del delito o haber asumido un compromiso realista de pago acorde con la capacidad económica.',
                        },
                        {
                            boldPrefix: 'Condiciones de la suspensión:',
                            text: 'Queda condicionada a no volver a delinquir durante el plazo fijado (normalmente de 2 a 5 años) y, con frecuencia en materia vial, a realizar programas formativos de seguridad vial o deshabituación.',
                        },
                    ],
                },
            },
            {
                number: 4,
                question:
                    '¿Es obligatorio hacer un curso de sensibilización para recuperar el carnet tras una retirada judicial?',
                directAnswer:
                    'Sí, el curso es obligatorio en todos los casos para volver a conducir legalmente tras una condena penal. Si la retirada es de 2 años o menos, basta con superar el curso de sensibilización de 24 horas y esperar a que termine el plazo de condena. Si supera los 2 años, pierdes la vigencia del permiso y, además del curso, debes aprobar un examen teórico en la DGT. Ahora bien, si ya has cumplido íntegramente el tiempo de retirada judicial y conduces sin haber hecho todavía el curso, el Tribunal Supremo ha declarado que no es delito, sino una infracción administrativa.',
                analysis: {
                    intro: 'El artículo 73 de la Ley sobre Tráfico y el artículo 47.3 del Código Penal establecen dos regímenes según la duración de la privación impuesta en sentencia:',
                    table: {
                        caption:
                            'Requisitos de recuperación del permiso según la duración de la retirada judicial (art. 73 LTSV y art. 47.3 CP)',
                        headers: [
                            'Duración de la condena penal',
                            'Efecto sobre el permiso',
                            'Requisito formativo',
                            'Examen teórico en la DGT',
                        ],
                        rows: [
                            [
                                'Igual o inferior a 2 años (hasta 24 meses)',
                                'Suspensión temporal del derecho a conducir (art. 73.2 LTSV).',
                                'Curso de sensibilización y reeducación vial de 24 horas.',
                                'No. Cumplido el plazo y acreditado el curso, se recupera el permiso.',
                            ],
                            [
                                'Superior a 2 años (más de 24 meses)',
                                'Pérdida de vigencia del permiso (art. 47.3 CP y art. 73.1 LTSV).',
                                'Curso de sensibilización y reeducación vial de 24 horas.',
                                'Sí. Examen teórico de aptitud y pruebas exigidas ante la Jefatura de Tráfico.',
                            ],
                        ],
                    },
                    closingParagraphs: [
                        {
                            type: 'labeled',
                            boldPrefix: 'Conducir tras cumplir toda la condena pero sin haber hecho el curso:',
                            text: 'La STS 850/2025, de la Sala Segunda del Tribunal Supremo, de 16 de octubre de 2025 (rec. 29/2023, ECLI:ES:TS:2025:4387) —criterio recogido por la Fiscalía General del Estado en su Consulta 1/2026 (BOE FIS-Q-2026-00001, de 5 de marzo de 2026)— ha fijado que conducir una vez extinguida por completo la pena de privación del derecho a conducir (incluso cuando la condena fue superior a dos años y conllevó la pérdida de vigencia del permiso) sin haber superado todavía el curso de sensibilización es una conducta penalmente atípica: no constituye delito del artículo 384 CP ni quebrantamiento de condena del artículo 468 CP, sin perjuicio de la correspondiente sanción administrativa conforme a la Ley de Seguridad Vial.',
                        },
                    ],
                },
            },
            {
                number: 5,
                question:
                    '¿Cuándo y cómo se cancelan los antecedentes penales por un delito contra la seguridad vial?',
                directAnswer:
                    'El tiempo que debes esperar sin volver a delinquir depende del tipo de pena impuesta: 6 meses si todas tus penas son leves (por ejemplo, 21 días de trabajos comunitarios y 8 meses y 1 día de retirada), 2 años si te impusieron una multa de 4 meses o prisión de hasta un año, y 3 años para penas menos graves superiores a 12 meses. El reloj empieza a contar cuando terminas de cumplir por completo todas las penas, no el día del juicio. El Ministerio de Justicia cancela los antecedentes de oficio (con un sistema automatizado desde 2021), aunque también puedes solicitarlo tú mismo para asegurarte de que consten borrados cuanto antes.',
                analysis: {
                    intro: 'El régimen de cancelación se regula en el artículo 136 del Código Penal:',
                    table: {
                        caption:
                            'Plazos de cancelación de antecedentes penales en delitos contra la seguridad vial (art. 136 CP)',
                        headers: [
                            'Clasificación de la pena (art. 33 CP)',
                            'Ejemplos habituales en seguridad vial',
                            'Plazo sin delinquir (art. 136.1 CP)',
                        ],
                        rows: [
                            [
                                'Penas leves',
                                'Retirada de carnet de 3 meses a 1 año; TBC de 1 a 30 días; multa de hasta 3 meses.',
                                '6 meses',
                            ],
                            [
                                'Penas menos graves (hasta 12 meses)',
                                'Multa superior a 3 meses (como la habitual de 4 meses en conformidad); prisión de hasta 12 meses.',
                                '2 años',
                            ],
                            [
                                'Penas menos graves (más de 12 meses y menos de 3 años)',
                                'Prisión o retirada de carnet superiores a 12 meses e inferiores a 3 años.',
                                '3 años',
                            ],
                        ],
                    },
                    closingParagraphs: [
                        {
                            type: 'labeled',
                            boldPrefix: 'Inicio del cómputo (dies a quo):',
                            text: 'Conforme al artículo 136.2 CP, el plazo comienza a computarse desde el día siguiente a aquel en que quede totalmente extinguida la pena. Cuando en una misma sentencia concurren varias penas (por ejemplo, retirada de carnet y multa fraccionada), el cómputo no se inicia hasta que se extingue la última pena pendiente; la STS 933/2023, de la Sala Segunda del Tribunal Supremo, de 18 de diciembre de 2023 (rec. 7409/2021, ECLI:ES:TS:2023:5569) precisa que, existiendo varias penas impuestas en la misma sentencia, debe atenderse a la pena más duradera mientras subsistan penas en cumplimiento.',
                        },
                        {
                            type: 'labeled',
                            boldPrefix: 'Tramitación:',
                            text: 'Según el Ministerio de Justicia, la cancelación en el Registro Central de Penados se practica de oficio (mediante un procedimiento automatizado implantado desde marzo de 2021), por comunicación del órgano judicial o a instancia del interesado. Si necesitas acreditar la ausencia de antecedentes con urgencia (oposiciones, colegiación, residencia o empleo), conviene solicitarla expresamente en la Sede Electrónica del Ministerio de Justicia —acompañando, si es necesario, el certificado o auto de extinción de responsabilidad penal del juzgado—, cuyo plazo ordinario de tramitación es de tres meses.',
                        },
                    ],
                },
            },
        ] satisfies DerechoPenalVialFaq[],
    },
} as const;
