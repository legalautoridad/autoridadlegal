export interface VideoChapter {
    start: number; // in seconds
    end: number;   // in seconds
    name: string;
}

export interface VideoLocation {
    name: string;
    streetAddress: string;
    postalCode: string;
    addressLocality: string;
    addressRegion: string;
    addressCountry: string;
}

export interface VideoData {
    youtubeId: string;
    /** Custom JSON-LD @id (e.g. 'https://www.autoridad.legal/#video-hero'). Defaults to `${canonicalPageUrl}#video-${youtubeId}` */
    customJsonLdId?: string;
    title: string;
    /** Short title used for the H2 heading "Vídeo: {shortTitle}". If omitted, uses the default Hospitalet heading. */
    shortTitle?: string;
    description: string;
    uploadDate: string;
    duration: string;
    durationSeconds: number;
    thumbnailUrl: string;
    hqThumbnailUrl?: string;
    localThumbnail?: string;
    embedUrl: string;
    contentUrl: string;
    inLanguage: string;
    /** Exact route path where this video is embedded (e.g. '/', '/alcoholemia', '/juzgados/barcelona') */
    pagePath: string;
    partidoJudicial?: string;
    partidosJudiciales?: string[];
    services: string[];
    chapters: VideoChapter[];
    transcript: string;
    location?: VideoLocation;
}

export const DEFAULT_VIDEO_LOCATION: VideoLocation = {
    name: "Ciutat de la Justícia - Tribunal de Instancia de L'Hospitalet de Llobregat",
    streetAddress: 'Av. del Carrilet, 2',
    postalCode: '08902',
    addressLocality: "L'Hospitalet de Llobregat",
    addressRegion: 'Barcelona',
    addressCountry: 'ES',
};

export const VIDEOS: VideoData[] = [
    {
        youtubeId: 'DwJMpDn_URY',
        customJsonLdId: 'https://www.autoridad.legal/#video-hero',
        title: 'CITACIÓN A JUICIO RÁPIDO: Cómo defender tu carné y tu empleo',
        shortTitle: 'citación a juicio rápido: cómo defender tu carné y tu empleo',
        description:
            'Santiago Giménez Olavarriaga detalla el protocolo de defensa urgente 24h ante citaciones de tráfico y juicios rápidos por alcoholemia, drogas, exceso de velocidad o conducción sin carnet.',
        uploadDate: '2026-08-06T20:33:53Z',
        duration: 'PT1M45S',
        durationSeconds: 105,
        thumbnailUrl: 'https://i.ytimg.com/vi/DwJMpDn_URY/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/DwJMpDn_URY/hqdefault.jpg',
        localThumbnail: '/images/video-citacion-thumbnail.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/DwJMpDn_URY',
        contentUrl: 'https://www.youtube.com/watch?v=DwJMpDn_URY',
        inLanguage: 'es-ES',
        pagePath: '/',
        services: [],
        chapters: [
            {
                start: 3,
                end: 29,
                name: 'Citación a Juicio Rápido: Tu situación de urgencia',
            },
            {
                start: 29,
                end: 53,
                name: 'El peligro de ir con Abogado de Oficio de madrugada',
            },
            {
                start: 53,
                end: 71,
                name: 'Honorarios cerrados y transparentes (Acuerdo por escrito)',
            },
            {
                start: 71,
                end: 105,
                name: 'Sistema de Pago Seguro: Tu dinero retenido y garantizado',
            },
        ],
        transcript:
            'Soy Santiago Giménez Olavarriaga, abogado penalista y director de Autoridad Legal. Si estás viendo este vídeo es porque has sido citado a un juicio rápido por alguno de los delitos contra la seguridad vial; Alcoholemia, Conducción bajo los efectos de las drogas, Conducción sin carnet o Exceso de velocidad. Es posible que en este momento tu economía, tu carnet, tu trabajo y tu reputación se vean seriamente amenazadas. La situación es la siguiente: Si no haces nada, por defecto, se te asigna un abogado de oficio al cual conocerás el mismo día del juicio y en la misma sede del juzgado. Nosotros en Autoridad Legal, trabajamos de forma distinta: preparamos tu estrategia con antelación. Te representa siempre un especialista que conoce perfectamente los juzgados y los criterios de jueces y fiscales, aquellos que conocerán de tu asunto. En Autoridad Legal nuestros compromisos quedan plasmados por escrito en un acuerdo de honorarios. En ellos se refleja que serás representado por un abogado especializado, que el precio es cerrado e incluye también los costes de Procurador y el IVA. Si lo necesitas, disponemos de diferentes fórmulas de financiación. En cuanto al pago disponemos de un sistema de Pago Seguro; tu dinero queda retenido de forma segura en tu cuenta: y solo tras el servicio prestado por el abogado en el juzgado, ese dinero se libera.',
    },
    {
        youtubeId: 'jYq3WdDtN5U',
        title: "Juicio Rápido Seguridad Vial en L'Hospitalet: Multas, Retirada de Carné, TBC y Conformidad",
        description:
            "Santiago Giménez Olavarriaga, Director Jurídico de Autoridad Legal, explica desde el Tribunal de Instancia de L'Hospitalet de Llobregat (Av. del Carrilet, 2) los cuatro aspectos procesales comunes a cualquier juicio rápido por un delito contra la seguridad vial: la adaptación de la multa a tus ingresos, la entrega física del carné el mismo día del juicio, los Trabajos en Beneficio de la Comunidad y la rebaja de un tercio por conformidad.",
        uploadDate: '2026-09-13T13:07:08-07:00',
        duration: 'PT5M46S',
        durationSeconds: 346,
        thumbnailUrl: 'https://i.ytimg.com/vi/jYq3WdDtN5U/maxresdefault.jpg',
        localThumbnail: '/images/videos/jYq3WdDtN5U.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/jYq3WdDtN5U',
        contentUrl: 'https://www.youtube.com/watch?v=jYq3WdDtN5U',
        inLanguage: 'es-ES',
        pagePath: '/juzgados/hospitalet-de-llobregat',
        partidoJudicial: 'hospitalet-de-llobregat',
        services: [
            'alcoholemia',
            'drogas',
            'velocidad',
            'sin-carnet',
            'conductores-profesionales',
        ],
        location: {
            name: "Tribunal de Instancia de L'Hospitalet de Llobregat",
            streetAddress: 'Av. del Carrilet, 2',
            postalCode: '08902',
            addressLocality: "L'Hospitalet de Llobregat",
            addressRegion: 'Barcelona',
            addressCountry: 'ES',
        },
        chapters: [
            {
                start: 0,
                end: 35,
                name: "Ubicación: Tribunal de Instancia de L'Hospitalet de Llobregat (Av. del Carrilet, 2)",
            },
            {
                start: 35,
                end: 130,
                name: '1. Adaptación de la multa a tu situación económica',
            },
            {
                start: 130,
                end: 175,
                name: '2. Retirada de carné y entrega física el mismo día del juicio',
            },
            {
                start: 175,
                end: 235,
                name: '3. Trabajos en Beneficio de la Comunidad (TBC) y riesgo de quebrantamiento',
            },
            {
                start: 235,
                end: 336,
                name: '4. La conformidad: rebaja de un tercio en multa y retirada',
            },
            {
                start: 336,
                end: 346,
                name: 'La decisión final es del cliente',
            },
        ],
        transcript: `Si has sido citado para un juicio rápido por cualquiera de los delitos contra la seguridad vial en L'Hospitalet de Llobregat, este que te voy a mostrar es el Tribunal de Instancia de L'Hospitalet de Llobregat, ubicado en la Avenida del Carrilet número 2. La Avenida del Carrilet es la calle que lo separa del Tribunal de Instancia de Barcelona, así que los dos tribunales están muy cerca el uno del otro.

Si te encuentras ante una citación en el Tribunal de Instancia de L'Hospitalet de Llobregat por cualquiera de los delitos contra la seguridad vial, hay una serie de cuestiones que debes tener en cuenta y que son comunes a todos ellos.

1. La multa se adapta a tu situación económica. Todos los delitos contra la seguridad vial llevan aparejadas unas penas comunes. Una de ellas es la multa, que podría ser sustituida por trabajos en beneficio de la comunidad. En Autoridad Legal te representaré yo o cualquier persona de mi equipo y prepararemos la estrategia. Pero, en general, aunque hay unos mínimos y unos baremos que sigue la Fiscalía a la hora de pedir las multas, la multa se tiene que adaptar a la situación económica de cada persona. Por eso es muy útil que traigas documentación que la acredite: tu situación laboral, tu nómina y cuánto ganas, si estás en desempleo, si recibes algún tipo de ayuda o tienes alguna discapacidad. También si pagas una pensión de alimentos, si tienes hijos a cargo o si tienes que hacer frente a una medicación cuyo coste puedas acreditar. Todas estas circunstancias pueden hacer que el fiscal ajuste la pena de multa a tu situación concreta, y eso va a ser muy beneficioso para ti.

2. La retirada del carné empieza el mismo día del juicio. Todos los delitos contra la seguridad vial, salvo el de conducción sin carné, llevan aparejada la retirada del carné. Esa retirada se puede empezar a cumplir en el mismo momento del juicio: si hay conformidad, se te pedirá que entregues el carné de conducir y desde ese mismo día empiezas a cumplir la pena. Esto importa por dos motivos. Primero, debes traer el carné de conducir al juicio. Segundo, si vienes en coche al Tribunal de Instancia de L'Hospitalet de Llobregat y entregas el carné, ya no podrás conducirlo de vuelta: necesitarás que otra persona lo conduzca o volver a recogerlo en otro momento.

3. Trabajos en Beneficio de la Comunidad (TBC). Es una pena que se impone en sustitución de la multa, y solo si la pide la persona acusada: no te la pueden imponer si tú no la solicitas. Consiste en realizar labores, normalmente en fin de semana para que no interfieran con tu trabajo. Para muchas personas resulta más engorroso que pagar la multa, pero otras lo prefieren. Ten siempre en cuenta que incumplir o no asistir a los trabajos una vez concretados supone un quebrantamiento de condena, y eso tiene consecuencias. No se puede tomar a broma.

4. La conformidad: rebaja de un tercio. En cualquier juicio rápido en el Tribunal de Instancia de L'Hospitalet, por ejemplo por alcoholemia, tienes acceso a la conformidad. El fiscal revisa el atestado y hace una petición de pena: un tiempo de retirada y un importe de multa, o incluso meses de prisión si el caso fuera muy grave. Como persona acusada, tienes derecho a aceptar los hechos y la pena que pide el fiscal y, solo por esa aceptación, se te aplica una rebaja de un tercio. Si el fiscal pide un año de retirada, con la reducción se queda en ocho meses, y la multa también se reduce en un tercio. Por eso hay que pensárselo muy bien antes de renunciar a la conformidad e ir a juicio, porque en juicio hay más incertidumbre. La excepción son casos como el de los transportistas, que no pueden permitirse entregar el carné de inmediato. Salvo que lo tengas muy claro, ir a juicio es un riesgo alto: aunque haya motivos para pensar que nos pueden dar la razón, también nos la pueden quitar, y si vas a juicio pierdes la opción de la reducción.

La decisión es tuya. Yo te pondré sobre la mesa todas las opciones, pero la decisión te corresponde a ti como persona acusada y no la puedo tomar yo por ti.`,
    },
    {
        youtubeId: 'B8zAuDSJxdc',
        title: "Juicio Rápido a Transportistas en L'Hospitalet | Estrategia de 'Comprar Tiempo' y Carné",
        shortTitle: "juicio rápido a transportistas en L'Hospitalet",
        description:
            "Explicación sobre la estrategia procesal en juicios rápidos para transportistas y conductores profesionales en L'Hospitalet de Llobregat para evitar la entrega inmediata del carné.",
        uploadDate: '2026-09-13T15:23:39-07:00',
        duration: 'PT2M17S',
        durationSeconds: 137,
        thumbnailUrl: 'https://i.ytimg.com/vi/B8zAuDSJxdc/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/B8zAuDSJxdc/hqdefault.jpg',
        localThumbnail: '/images/videos/B8zAuDSJxdc.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/B8zAuDSJxdc',
        contentUrl: 'https://www.youtube.com/watch?v=B8zAuDSJxdc',
        inLanguage: 'es-ES',
        pagePath: '/profesionales',
        services: ['conductores-profesionales'],
        location: DEFAULT_VIDEO_LOCATION,
        chapters: [
            {
                start: 0,
                end: 39,
                name: 'El carné como medio de vida y el impacto económico de la retirada',
            },
            {
                start: 39,
                end: 78,
                name: "La estrategia de 'comprar tiempo': renuncia a la conformidad y al descuento del tercio",
            },
            {
                start: 78,
                end: 118,
                name: 'Juicio ordinario, apelación y suspensión de la condena',
            },
            {
                start: 118,
                end: 137,
                name: 'Mantenimiento del carné y margen laboral para el transportista',
            },
        ],
        transcript: '',
    },
    {
        youtubeId: 'mmul9RwZgh4',
        title: "Juicio Rápido por Exceso de Velocidad en L'Hospitalet | Radares e Identificación del Conductor",
        shortTitle: "juicio rápido por exceso de velocidad en L'Hospitalet",
        description:
            "Análisis sobre la defensa en juicios rápidos por exceso de velocidad en L'Hospitalet de Llobregat, centrada en el control metrológico de radares y la identificación del conductor.",
        uploadDate: '2026-09-13T14:35:32-07:00',
        duration: 'PT2M43S',
        durationSeconds: 163,
        thumbnailUrl: 'https://i.ytimg.com/vi/mmul9RwZgh4/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/mmul9RwZgh4/hqdefault.jpg',
        localThumbnail: '/images/videos/mmul9RwZgh4.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/mmul9RwZgh4',
        contentUrl: 'https://www.youtube.com/watch?v=mmul9RwZgh4',
        inLanguage: 'es-ES',
        pagePath: '/velocidad',
        services: ['velocidad'],
        location: DEFAULT_VIDEO_LOCATION,
        chapters: [
            {
                start: 0,
                end: 38,
                name: 'Tipos de radares y atestados por velocidad',
            },
            {
                start: 38,
                end: 79,
                name: 'Revisión del atestado, metrología del cinemómetro y márgenes de error',
            },
            {
                start: 79,
                end: 110,
                name: 'Radares fijos vs. móviles e identificación del conductor',
            },
            {
                start: 110,
                end: 152,
                name: 'Vehículos de empresa o familiares: dificultad probatoria y absolución',
            },
            {
                start: 152,
                end: 163,
                name: 'Comprobación del funcionamiento del aparato como eje defensivo',
            },
        ],
        transcript: '',
    },
    {
        youtubeId: '4MFmQ3xau2U',
        title: "Juicio Rápido por Drogas en L'Hospitalet: Cómo Impugnar el Atestado y el Drogotest",
        shortTitle: "juicio rápido por drogas en L'Hospitalet",
        description:
            "Claves sobre el juicio rápido por conducción bajo la influencia de drogas en L'Hospitalet de Llobregat, el análisis del drogotest y la relevancia del acta de sintomatología.",
        uploadDate: '2026-09-13T13:59:28-07:00',
        duration: 'PT1M16S',
        durationSeconds: 76,
        thumbnailUrl: 'https://i.ytimg.com/vi/4MFmQ3xau2U/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/4MFmQ3xau2U/hqdefault.jpg',
        localThumbnail: '/images/videos/4MFmQ3xau2U.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/4MFmQ3xau2U',
        contentUrl: 'https://www.youtube.com/watch?v=4MFmQ3xau2U',
        inLanguage: 'es-ES',
        pagePath: '/drogas',
        services: ['drogas'],
        location: DEFAULT_VIDEO_LOCATION,
        chapters: [
            {
                start: 0,
                end: 23,
                name: 'Drogotest y prueba indiciaria',
            },
            {
                start: 23,
                end: 36,
                name: 'Requisito del delito: presencia de sustancia y acta de sintomatología',
            },
            {
                start: 36,
                end: 64,
                name: 'Discrepancias entre test inicial, laboratorio de contraste e informe de síntomas',
            },
            {
                start: 64,
                end: 76,
                name: 'Auditoría del atestado, nulidad y mitigación procesal',
            },
        ],
        transcript: '',
    },
    {
        youtubeId: 'pCDfV5jZ4MM',
        title: "¿Positivo por Alcoholemia en L'Hospitalet? | Nulidad del Etilómetro y Sintomatología",
        shortTitle: "positivo por alcoholemia en L'Hospitalet",
        description:
            "Descripción de los pilares de defensa en un juicio rápido por alcoholemia en L'Hospitalet de Llobregat, incluyendo la revisión del etilómetro y del acta de sintomatología.",
        uploadDate: '2026-09-13T12:24:52-07:00',
        duration: 'PT2M52S',
        durationSeconds: 172,
        thumbnailUrl: 'https://i.ytimg.com/vi/pCDfV5jZ4MM/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/pCDfV5jZ4MM/hqdefault.jpg',
        localThumbnail: '/images/videos/pCDfV5jZ4MM.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/pCDfV5jZ4MM',
        contentUrl: 'https://www.youtube.com/watch?v=pCDfV5jZ4MM',
        inLanguage: 'es-ES',
        pagePath: '/alcoholemia',
        services: ['alcoholemia'],
        location: DEFAULT_VIDEO_LOCATION,
        chapters: [
            {
                start: 0,
                end: 15,
                name: "Estrategia de defensa en el Tribunal de Instancia de L'Hospitalet",
            },
            {
                start: 15,
                end: 50,
                name: 'Pilar 1: atestado, calibración del etilómetro y márgenes de error',
            },
            {
                start: 50,
                end: 70,
                name: 'Pilar 2: acta de sintomatología externa',
            },
            {
                start: 70,
                end: 90,
                name: 'Justificaciones médicas, bodycams y vídeos de descargo',
            },
            {
                start: 90,
                end: 172,
                name: 'Tasa por debajo del límite penal y absolución',
            },
        ],
        transcript: '',
    },
    {
        youtubeId: 'HI4LHq8VXNo',
        title: 'Turno de Oficio y Juicios Rápidos',
        shortTitle: 'turno de oficio y juicios rápidos',
        description:
            'Explicación sobre el funcionamiento del turno de oficio en juicios rápidos por delitos de tráfico en la Ciudad de la Justicia frente a la preparación anticipada de la defensa privada.',
        uploadDate: '2026-08-19T09:59:29-07:00',
        duration: 'PT3M15S',
        durationSeconds: 195,
        thumbnailUrl: 'https://i.ytimg.com/vi/HI4LHq8VXNo/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/HI4LHq8VXNo/hqdefault.jpg',
        localThumbnail: '/images/videos/HI4LHq8VXNo.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/HI4LHq8VXNo',
        contentUrl: 'https://www.youtube.com/watch?v=HI4LHq8VXNo',
        inLanguage: 'es-ES',
        pagePath: '/honorarios',
        services: [],
        location: DEFAULT_VIDEO_LOCATION,
        chapters: [
            {
                start: 0,
                end: 29,
                name: 'Introducción desde la Ciudad de la Justicia',
            },
            {
                start: 29,
                end: 49,
                name: '¿Cuándo se asigna el abogado de oficio?',
            },
            {
                start: 49,
                end: 83,
                name: 'Por qué el abogado de oficio llega tarde al caso',
            },
            {
                start: 83,
                end: 99,
                name: 'El primer contacto en el juzgado de Hospitalet o Barcelona',
            },
            {
                start: 99,
                end: 123,
                name: 'Ventajas de la defensa privada en delitos de tráfico',
            },
            {
                start: 123,
                end: 171,
                name: 'Estrategias: nulidad de radar, etilómetro y sintomatología',
            },
            {
                start: 171,
                end: 195,
                name: 'Conclusión: el sistema frente a la estrategia de defensa',
            },
        ],
        transcript: '',
    },
    {
        youtubeId: 'CLOdyccVwKw',
        title: "¿El Abogado de Oficio es Gratis? | Juicio Rápido Ciutat de la Justícia (Barcelona y L'Hospitalet)",
        shortTitle: '¿el abogado de oficio es gratis? Juicio rápido en Ciutat de la Justícia',
        description:
            "Explicación sobre la diferencia entre abogado de oficio y justicia gratuita en juicios rápidos celebrados en la Ciutat de la Justícia de Barcelona y L'Hospitalet.",
        uploadDate: '2026-08-18T15:56:03-07:00',
        duration: 'PT3M28S',
        durationSeconds: 208,
        thumbnailUrl: 'https://i.ytimg.com/vi/CLOdyccVwKw/maxresdefault.jpg',
        hqThumbnailUrl: 'https://i.ytimg.com/vi/CLOdyccVwKw/hqdefault.jpg',
        localThumbnail: '/images/videos/CLOdyccVwKw.webp',
        embedUrl: 'https://www.youtube-nocookie.com/embed/CLOdyccVwKw',
        contentUrl: 'https://www.youtube.com/watch?v=CLOdyccVwKw',
        inLanguage: 'es-ES',
        pagePath: '/juzgados/barcelona',
        partidoJudicial: 'barcelona',
        services: [],
        location: DEFAULT_VIDEO_LOCATION,
        chapters: [
            {
                start: 8,
                end: 23,
                name: 'Introducción desde la Ciudad de la Justicia',
            },
            {
                start: 23,
                end: 60,
                name: 'Abogado de oficio vs. justicia gratuita',
            },
            {
                start: 60,
                end: 79,
                name: '¿Cuándo te puede cobrar un abogado de oficio?',
            },
            {
                start: 79,
                end: 105,
                name: 'Juicios rápidos por alcoholemia: asistencia 24h',
            },
            {
                start: 105,
                end: 160,
                name: 'Quién es Santiago Giménez y Autoridad Legal',
            },
            {
                start: 160,
                end: 208,
                name: 'Precio cerrado y financiación',
            },
        ],
        transcript: '',
    },
];

/**
 * Get video assigned to a judicial district by slug.
 */
export function getVideoForPartido(slug: string): VideoData | undefined {
    return VIDEOS.find(
        v => v.partidoJudicial === slug || (v.partidosJudiciales && v.partidosJudiciales.includes(slug))
    );
}

/**
 * Get video assigned to a specific page path (e.g. '/', '/alcoholemia', '/honorarios', '/juzgados/barcelona').
 */
export function getVideoForPage(pagePath: string): VideoData | undefined {
    return VIDEOS.find(v => v.pagePath === pagePath);
}

/**
 * Get all videos.
 */
export function getAllVideos(): VideoData[] {
    return VIDEOS;
}
