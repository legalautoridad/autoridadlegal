import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const SCRATCH_DIR =
    process.env.PRICE_CLEANUP_OUTPUT_DIR ||
    '/Users/domingoimperatori/.gemini/antigravity/brain/76fb27e0-4622-4213-aa25-e0f6091d3754/scratch';

const CSV_PATH = path.join(SCRATCH_DIR, 'price-cleanup-dry-run.csv');
const REVIEW_PATH = path.join(SCRATCH_DIR, 'price-cleanup-review.md');

interface ProposedChange {
    source: string;
    id: string;
    field: string;
    oldSnippet: string;
    newSnippet: string;
    newFullValue: unknown;
}

interface FlaggedItem {
    source: string;
    id: string;
    field: string;
    match: string;
    snippet: string;
}

const FEE_CONTEXT_REGEX =
    /honorarios|defensa|tarifa|precio\s*cerrado|importe|provisi[oó]n|bono|suplemento|procurador|coste|cuesta|arancel|presupuesto/i;

const EURO_AMOUNT_REGEX = /\+?\s*\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\s*(?:€|euros?)/gi;
const IVA_INCLUIDO_REGEX = /IVA\s+incluidos?|con\s+IVA\s+incluido|IVA\s+e\s+Inclusiones/gi;
const GARANTIZADO_REGEX = /garantizad[oa]s?/i;

function csvEscape(value: string): string {
    const normalized = value.replace(/\r?\n/g, '\\n');
    return `"${normalized.replace(/"/g, '""')}"`;
}

function extractSnippet(text: string, index: number, length = 80): string {
    const start = Math.max(0, index - length);
    const end = Math.min(text.length, index + length);
    return (start > 0 ? '…' : '') + text.slice(start, end).replace(/\r?\n/g, ' ') + (end < text.length ? '…' : '');
}

function extractSentencesWithGarantizado(text: string): string[] {
    if (!GARANTIZADO_REGEX.test(text)) return [];
    const sentences = text.split(/(?<=[.!?])\s+|\r?\n+/);
    return sentences
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && GARANTIZADO_REGEX.test(s));
}

function transformFeeText(
    text: string,
    opts: { defaultSlug?: string; serviceSlug?: string }
): { updated: string; ambiguous: { match: string; snippet: string }[] } {
    let updated = text;
    const ambiguous: { match: string; snippet: string }[] = [];

    // 1. Replace combined "680 € + 500 € de suplemento por conductor profesional"
    updated = updated.replace(
        /680(?:,00)?\s*€\s*\+\s*500(?:,00)?\s*€\s*(?:de\s+suplemento\s*(?:por|para)\s*conductor(?:es)?\s*profesional(?:es)?)?/gi,
        (full) => {
            if (full.toLowerCase().includes('suplemento')) {
                return '{{precio:alcoholemia}} + {{suplemento:conductor_profesional}} de suplemento por conductor profesional';
            }
            return '{{precio:profesionales}}';
        }
    );

    // 2. Replace explicit "IVA incluido(s)" claims
    updated = updated.replace(/\(?\s*procurador\s+e\s+IVA\s+incluidos?\s*\)?/gi, '(procurador incluido, + IVA)');
    updated = updated.replace(/,?\s*IVA\s+incluidos?\b/gi, ' (+ IVA)');
    updated = updated.replace(/\bcon\s+IVA\s+incluido\b/gi, '+ IVA');
    updated = updated.replace(/IVA\s+e\s+Inclusiones/gi, 'Honorarios (+ IVA) e inclusiones');

    // 3. Points service (defensa-puntos-carnet): 350 and 150
    if (opts.serviceSlug === 'defensa-puntos-carnet') {
        updated = updated.replace(/350(?:,00)?\s*€/g, '{{precio:defensa-puntos-carnet}}');
        updated = updated.replace(/150(?:,00)?\s*€/g, '{{bono:defensa-puntos-carnet}}');
    }

    // 4. Contextual supplement replacements
    updated = updated.replace(/\+?\s*500(?:,00)?\s*€/g, (match, offset, fullStr) => {
        const ctx = fullStr.slice(Math.max(0, offset - 90), Math.min(fullStr.length, offset + 90));
        if (/profesional|transportista|cap|tac[oó]grafo/i.test(ctx)) {
            return (match.trim().startsWith('+') ? '+' : '') + '{{suplemento:conductor_profesional}}';
        }
        if (/detenido|comisar[ií]a/i.test(ctx)) {
            return (match.trim().startsWith('+') ? '+' : '') + '{{suplemento:asistencia_detenido}}';
        }
        if (FEE_CONTEXT_REGEX.test(ctx)) {
            ambiguous.push({ match, snippet: extractSnippet(fullStr, offset) });
        }
        return match;
    });

    updated = updated.replace(/\+?\s*200(?:,00)?\s*€/g, (match, offset, fullStr) => {
        const ctx = fullStr.slice(Math.max(0, offset - 90), Math.min(fullStr.length, offset + 90));
        if (/reincidencia|antecedentes/i.test(ctx)) {
            return (match.trim().startsWith('+') ? '+' : '') + '{{suplemento:reincidencia}}';
        }
        // Traffic fines can be 200 € (do not replace if multa/sancion/alcoholemia administrativa)
        if (FEE_CONTEXT_REGEX.test(ctx) && !/multa|sanci[oó]n|administrativa/i.test(ctx)) {
            ambiguous.push({ match, snippet: extractSnippet(fullStr, offset) });
        }
        return match;
    });

    updated = updated.replace(/\+?\s*300(?:,00)?\s*€/g, (match, offset, fullStr) => {
        const ctx = fullStr.slice(Math.max(0, offset - 90), Math.min(fullStr.length, offset + 90));
        if (/prisi[oó]n|multirreincidencia/i.test(ctx)) {
            return (match.trim().startsWith('+') ? '+' : '') + '{{suplemento:riesgo_prision}}';
        }
        if (/no\s+conformidad|juicio\s+oral|conform/i.test(ctx)) {
            return (match.trim().startsWith('+') ? '+' : '') + '{{suplemento:no_conformidad}}';
        }
        if (FEE_CONTEXT_REGEX.test(ctx)) {
            ambiguous.push({ match, snippet: extractSnippet(fullStr, offset) });
        }
        return match;
    });

    // 5. Base penal amounts (680 and 1.180 / 1180) only when fee context applies
    updated = updated.replace(/\b1\.?180(?:,00)?\s*€/g, (match, offset, fullStr) => {
        const ctx = fullStr.slice(Math.max(0, offset - 100), Math.min(fullStr.length, offset + 100));
        if (FEE_CONTEXT_REGEX.test(ctx) || /profesional/i.test(ctx)) {
            return '{{precio:profesionales}}';
        }
        ambiguous.push({ match, snippet: extractSnippet(fullStr, offset) });
        return match;
    });

    updated = updated.replace(/\b680(?:,00)?\s*€/g, (match, offset, fullStr) => {
        const ctx = fullStr.slice(Math.max(0, offset - 120), Math.min(fullStr.length, offset + 120));
        const slug = opts.defaultSlug || 'alcoholemia';
        if (FEE_CONTEXT_REGEX.test(ctx) || /juicio\s+r[aá]pido/i.test(ctx)) {
            return `{{precio:${slug}}}`;
        }
        ambiguous.push({ match, snippet: extractSnippet(fullStr, offset) });
        return match;
    });

    // 6. Check any leftover fee amounts (excluding already tokenized {{...}} and clear traffic fines)
    let m: RegExpExecArray | null;
    const leftoverCheck = new RegExp(EURO_AMOUNT_REGEX.source, 'gi');
    while ((m = leftoverCheck.exec(updated)) !== null) {
        const ctx = updated.slice(Math.max(0, m.index - 80), Math.min(updated.length, m.index + 80));
        if (ctx.includes('{{')) continue;
        if (FEE_CONTEXT_REGEX.test(ctx) && !/multa|sanci[oó]n|pena\s+de\s+multa|cuota\s+diaria|salario/i.test(ctx)) {
            ambiguous.push({ match: m[0], snippet: extractSnippet(updated, m.index) });
        }
    }

    return { updated, ambiguous };
}

async function fetchAllRows(
    supabase: ReturnType<typeof createClient>,
    table: string,
    columns: string
): Promise<Record<string, any>[]> {
    const pageSize = 1000;
    const rows: Record<string, any>[] = [];
    let from = 0;

    while (true) {
        const { data, error } = await supabase
            .from(table)
            .select(columns)
            .range(from, from + pageSize - 1);

        if (error) {
            throw new Error(`Failed to fetch ${table}: ${error.message}`);
        }
        const batch = (data ?? []) as Record<string, any>[];
        rows.push(...batch);
        if (batch.length < pageSize) break;
        from += pageSize;
    }

    return rows;
}

async function main() {
    const args = process.argv.slice(2);
    const apply = args.includes('--apply');

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
        console.error('Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key in .env.local');
        process.exit(1);
    }

    const supabase = createClient(url, key, { auth: { persistSession: false } });

    const changes: ProposedChange[] = [];
    const ambiguousList: FlaggedItem[] = [];
    const garantizadoList: FlaggedItem[] = [];

    const inspectTextField = (
        source: string,
        id: string,
        field: string,
        raw: string | null | undefined,
        opts: { defaultSlug?: string; serviceSlug?: string } = {}
    ) => {
        if (!raw || typeof raw !== 'string') return;

        for (const s of extractSentencesWithGarantizado(raw)) {
            garantizadoList.push({ source, id, field, match: 'garantizad*', snippet: s });
        }

        const { updated, ambiguous } = transformFeeText(raw, opts);
        for (const a of ambiguous) {
            ambiguousList.push({ source, id, field, match: a.match, snippet: a.snippet });
        }

        if (updated !== raw) {
            // Find compact diff snippet around first changed index
            let diffIdx = 0;
            while (diffIdx < raw.length && diffIdx < updated.length && raw[diffIdx] === updated[diffIdx]) {
                diffIdx++;
            }
            changes.push({
                source,
                id,
                field,
                oldSnippet: extractSnippet(raw, diffIdx, 70),
                newSnippet: extractSnippet(updated, diffIdx, 70),
                newFullValue: updated,
            });
        }
    };

    // 1. homepage_faqs
    const homepageFaqs = await fetchAllRows(supabase, 'homepage_faqs', 'id, question, answer');
    for (const row of homepageFaqs) {
        inspectTextField('homepage_faqs', row.id, 'question', row.question);
        inspectTextField('homepage_faqs', row.id, 'answer', row.answer);
    }

    // 2. services
    const services = await fetchAllRows(supabase, 'services', 'id, slug, name, stats');
    const serviceSlugById = new Map<string, string>();
    for (const s of services) {
        serviceSlugById.set(s.id, s.slug);
        if (s.slug === 'defensa-puntos-carnet' && Array.isArray(s.stats)) {
            const oldStatsStr = JSON.stringify(s.stats);
            let modified = false;
            const newStats = s.stats.map((item: any) => {
                if (item && typeof item === 'object' && typeof item.value === 'string') {
                    if (/350\s*€/.test(item.value)) {
                        modified = true;
                        return { ...item, value: '{{precio:defensa-puntos-carnet}}' };
                    }
                    if (/150\s*€/.test(item.value)) {
                        modified = true;
                        return { ...item, value: '{{bono:defensa-puntos-carnet}}' };
                    }
                }
                return item;
            });
            if (modified) {
                changes.push({
                    source: 'services',
                    id: s.id,
                    field: 'stats',
                    oldSnippet: oldStatsStr,
                    newSnippet: JSON.stringify(newStats),
                    newFullValue: newStats,
                });
            }
        }
    }

    // 3. service_faqs
    const serviceFaqs = await fetchAllRows(
        supabase,
        'service_faqs',
        'id, service_slug, question, answer'
    );
    for (const row of serviceFaqs) {
        const slug = row.service_slug === 'sin_carnet' ? 'sin-carnet' : row.service_slug;
        inspectTextField('service_faqs', row.id, 'question', row.question, {
            defaultSlug: slug,
            serviceSlug: slug,
        });
        inspectTextField('service_faqs', row.id, 'answer', row.answer, {
            defaultSlug: slug,
            serviceSlug: slug,
        });
    }

    // 4. location_services (all text columns)
    const locationServices = await fetchAllRows(supabase, 'location_services', '*');
    for (const row of locationServices) {
        const svcSlug = serviceSlugById.get(row.service_id);
        const normSlug = svcSlug === 'sin_carnet' ? 'sin-carnet' : svcSlug || 'alcoholemia';
        for (const [col, val] of Object.entries(row)) {
            if (typeof val === 'string' && val.length > 0 && !col.endsWith('_id') && col !== 'id') {
                inspectTextField('location_services', row.id, col, val, {
                    defaultSlug: normSlug,
                    serviceSlug: normSlug,
                });
            }
        }
    }

    // 5. location_services_faq
    const locFaqs = await fetchAllRows(supabase, 'location_services_faq', 'id, question, answer');
    for (const row of locFaqs) {
        inspectTextField('location_services_faq', row.id, 'question', row.question);
        inspectTextField('location_services_faq', row.id, 'answer', row.answer);
    }

    // 6. courts
    const courts = await fetchAllRows(
        supabase,
        'courts',
        'id, slug, local_notes_md, protocolo_guardia, prosecutor_criteria, atestado_info, hospital_contraste, deposito_vehiculos'
    );
    for (const row of courts) {
        for (const col of [
            'local_notes_md',
            'protocolo_guardia',
            'prosecutor_criteria',
            'atestado_info',
            'hospital_contraste',
            'deposito_vehiculos',
        ]) {
            inspectTextField('courts', row.id, col, row[col]);
        }
    }

    // 7. service_prices text check (read-only audit for hardcoded amounts in DB description)
    const servicePrices = await fetchAllRows(
        supabase,
        'service_prices',
        'id, name, description, includes, conditions'
    );
    for (const row of servicePrices) {
        for (const col of ['name', 'description', 'includes', 'conditions']) {
            const val = row[col];
            if (typeof val === 'string' && /\d+\s*€/.test(val)) {
                ambiguousList.push({
                    source: 'service_prices',
                    id: row.id,
                    field: col,
                    match: 'embedded_amount',
                    snippet: val,
                });
            }
        }
    }

    // Write CSV
    fs.mkdirSync(SCRATCH_DIR, { recursive: true });
    const csvLines = [
        'source,id,field,old_snippet,new_snippet',
        ...changes.map((c) =>
            [
                csvEscape(c.source),
                csvEscape(c.id),
                csvEscape(c.field),
                csvEscape(c.oldSnippet),
                csvEscape(c.newSnippet),
            ].join(',')
        ),
    ];
    fs.writeFileSync(CSV_PATH, csvLines.join('\n') + '\n', 'utf-8');

    // Summary counts by table
    const countsBySource = new Map<string, number>();
    for (const c of changes) {
        countsBySource.set(c.source, (countsBySource.get(c.source) ?? 0) + 1);
    }

    const reviewLines: string[] = [
        '# Dry-run de limpieza de precios en BD (`migrate-price-tokens.ts`)',
        '',
        `- Modo: **${apply ? 'APPLY' : 'DRY RUN (sin cambios en BD)'}**`,
        `- Propuestas de cambio totales (filas × campos): **${changes.length}**`,
        `- Tabla \`thematic_faqs\`: **omitida** explícitamente (multas y sanciones de tráfico, no honorarios).`,
        '',
        '## Resumen por tabla',
        ...Array.from(countsBySource.entries()).map(([tbl, count]) => `- \`${tbl}\`: ${count} campos`),
        '',
        `## Importes ambiguos o texto en catálogo (${ambiguousList.length})`,
        ...(ambiguousList.length === 0
            ? ['- Ninguno detectado.']
            : ambiguousList.map(
                  (a) => `- [${a.source}] \`${a.id}\` (${a.field}) \`${a.match}\`: ${a.snippet}`
              )),
        '',
        `## Frases con "garantizad*" para revisión manual (${garantizadoList.length})`,
        ...(garantizadoList.length === 0
            ? ['- Ninguna detectada.']
            : garantizadoList.slice(0, 100).map(
                  (g) => `- [${g.source}] \`${g.id}\` (${g.field}): ${g.snippet}`
              )),
    ];

    if (garantizadoList.length > 100) {
        reviewLines.push(`- ... y ${garantizadoList.length - 100} ocurrencias más.`);
    }

    fs.writeFileSync(REVIEW_PATH, reviewLines.join('\n') + '\n', 'utf-8');

    console.log(`Dry-run completed.`);
    console.log(`Proposed updates: ${changes.length}`);
    for (const [tbl, count] of countsBySource.entries()) {
        console.log(`  - ${tbl}: ${count}`);
    }
    console.log(`Ambiguous items: ${ambiguousList.length}`);
    console.log(`Garantizado sentences: ${garantizadoList.length}`);
    console.log(`CSV written to: ${CSV_PATH}`);
    console.log(`Review report written to: ${REVIEW_PATH}`);

    if (!apply) {
        console.log('Dry-run mode: no database writes performed.');
        return;
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error('SUPABASE_SERVICE_ROLE_KEY required for --apply');
        process.exit(1);
    }

    for (const c of changes) {
        const { error } = await supabase
            .from(c.source)
            .update({ [c.field]: c.newFullValue })
            .eq('id', c.id);
        if (error) {
            console.error(`Error updating ${c.source} ${c.id}.${c.field}:`, error.message);
        }
    }
    console.log(`Applied ${changes.length} updates.`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
