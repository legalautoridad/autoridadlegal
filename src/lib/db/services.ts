import { createStaticClient } from '@/lib/supabase/server';

export interface DbService {
    id: string;
    slug: string;
    name: string;
    theme?: string;
    seo?: {
        title: string;
        description: string;
    };
    hero?: {
        cta: string;
        title: string;
        subtitle: string;
        specialty: string;
        badge_text: string;
    };
    created_at?: string;
    updated_at?: string;
    last_reviewed?: string | null;
}

export interface ServiceFaq {
    id?: string;
    question: string;
    answer: string;
    topic?: string;
}

/**
 * Normalizes service slug (e.g. sin_carnet -> sin-carnet)
 */
export function normalizeServiceSlug(slug: string): string {
    const s = slug.toLowerCase().trim();
    if (s === 'sin-carnet' || s === 'sin_carnet') return 'sin-carnet';
    return s;
}

/**
 * Localizes generic FAQ text for provincial root service pages (e.g. /alcoholemia).
 * Replaces "tu municipio" with "Cataluña" and adjusts court references to provincial scope with strict grammar normalizations.
 */
export function localizeProvincialFaqText(text: string): string {
    if (!text) return '';

    let result = text
        // Specific phrase replacements to preserve natural Spanish grammar
        .replace(/Juzgado de Guardia de tu municipio/gi, 'Juzgado de Guardia de su partido judicial')
        .replace(/juzgado competente de tu municipio/gi, 'el juzgado competente')
        .replace(/en el partido judicial de tu municipio/gi, 'en su partido judicial')
        .replace(/en el partido judicial en Cataluña/gi, 'en su partido judicial')
        .replace(/el hospital de tu municipio/gi, 'un hospital de Cataluña')
        .replace(/el hospital en Cataluña/gi, 'un hospital de Cataluña')
        .replace(/de urgencias en Cataluña/gi, 'de urgencias')
        .replace(/en tu municipio/gi, 'en Cataluña')
        .replace(/\s+de tu municipio/gi, ' en Cataluña')
        .replace(/tu municipio/gi, 'Cataluña')
        .replace(/\bX\s*mg\/l\b/gi, '0,60 mg/l o más');

    // Grammar & Duplication Cleanup Rules
    result = result
        // Rule 1: "al el" -> "al"
        .replace(/\bal\s+el\b/gi, 'al')
        // Rule 2: "del el" -> "del"
        .replace(/\bdel\s+el\b/gi, 'del')
        // Rule 3: "ante el el" -> "ante el"
        .replace(/\bante\s+el\s+el\b/gi, 'ante el')
        // Collapsing duplicated prepositions
        .replace(/\ben Cataluña\s+en Cataluña\b/gi, 'en Cataluña')
        .replace(/\bde Cataluña\s+de Cataluña\b/gi, 'de Cataluña')
        .replace(/\ben su partido judicial\s+en Cataluña\b/gi, 'en su partido judicial')
        .replace(/\bde su partido judicial\s+en Cataluña\b/gi, 'de su partido judicial')
        .replace(/\bel\s+el\b/gi, 'el')
        .replace(/\bgarantizan\b/gi, 'aseguran')
        .replace(/\bgarantiza\b/gi, 'asegura')
        .replace(/\bgarantizar\b/gi, 'asegurar')
        .replace(/\s+/g, ' ')
        .trim();

    // Rule 4: Capitalize first letter if needed
    if (result.length > 0) {
        result = result.charAt(0).toUpperCase() + result.slice(1);
    }

    return result;
}

/**
 * Fetches all 5 services from Supabase.
 */
export async function getAllServicesFromDb(): Promise<DbService[]> {
    const supabase = createStaticClient();
    const { data, error } = await supabase.from('services').select('*');

    if (error || !data) {
        console.error('Error fetching services from Supabase:', error);
        return [];
    }

    return data.map(item => ({
        ...item,
        slug: item.slug === 'sin_carnet' ? 'sin-carnet' : item.slug,
    }));
}

/**
 * Fetches a single service by slug from Supabase.
 */
export async function getServiceBySlugFromDb(slug: string): Promise<DbService | null> {
    const normSlug = normalizeServiceSlug(slug);
    const services = await getAllServicesFromDb();
    return services.find(s => normalizeServiceSlug(s.slug) === normSlug) || null;
}

/**
 * Fetches FAQs for a service from public.service_faqs table in Supabase and localizes them to provincial scope.
 */
export async function getServiceFaqs(serviceSlug: string): Promise<ServiceFaq[]> {
    const normSlug = normalizeServiceSlug(serviceSlug);
    const supabase = createStaticClient();
    const { data, error } = await supabase
        .from('service_faqs')
        .select('question, answer, topic')
        .or(`service_slug.eq.${normSlug},service_slug.eq.${normSlug === 'sin-carnet' ? 'sin_carnet' : normSlug}`)
        .order('position', { ascending: true });

    if (error || !data) {
        return [];
    }

    return data.map((f: any) => ({
        question: localizeProvincialFaqText(f.question),
        answer: localizeProvincialFaqText(f.answer),
        topic: f.topic || undefined,
    })) as ServiceFaq[];
}

const SERVICE_JSONLD_LABELS: Record<string, { name: string; serviceType: string; description: string }> = {
    alcoholemia: {
        name: 'Defensa Penal por Delito de Alcoholemia',
        serviceType: 'Defensa penal por alcoholemia al volante (art. 379.2 CP)',
        description:
            'Defensa penal integral en juicio rápido y procedimiento abreviado por delito de alcoholemia al volante en Cataluña.',
    },
    drogas: {
        name: 'Defensa Penal por Drogas al Volante',
        serviceType: 'Defensa penal por positivo en drogas (art. 379.2 CP)',
        description:
            'Defensa penal especializada en atestados y pruebas indiciarias de drogas al volante en Cataluña.',
    },
    velocidad: {
        name: 'Defensa Penal por Exceso de Velocidad',
        serviceType: 'Defensa penal por exceso de velocidad (art. 379.1 CP)',
        description:
            'Defensa penal y revisión metrológica de cinemómetros en juicios rápidos por exceso de velocidad en Cataluña.',
    },
    'sin-carnet': {
        name: 'Defensa Penal por Conducción sin Carnet',
        serviceType: 'Defensa penal por conducción sin permiso (art. 384 CP)',
        description:
            'Defensa penal urgente por conducción sin permiso o con pérdida total de puntos en Cataluña.',
    },
    profesionales: {
        name: 'Defensa Penal para Conductores Profesionales (C, D, E)',
        serviceType: 'Defensa penal especializada para conductores profesionales',
        description:
            'Defensa penal integral para transportistas y conductores profesionales (CAP y tacógrafo digital) en Cataluña.',
    },
};

export interface ServiceJsonLdConfig {
    name: string;
    serviceType: string;
    description: string;
}

export function getServiceJsonLdConfig(slug: string): ServiceJsonLdConfig {
    const norm = normalizeServiceSlug(slug);
    return (
        SERVICE_JSONLD_LABELS[norm] ?? {
            name: 'Defensa Penal en Delitos contra la Seguridad Vial',
            serviceType: 'Defensa penal de tráfico',
            description:
                'Defensa penal y asistencia urgente 24h en juicios rápidos en Cataluña.',
        }
    );
}
