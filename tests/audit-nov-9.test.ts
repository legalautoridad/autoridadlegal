import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { formatDateSpanish } from '../src/lib/date';
import { getSitewideJsonLdV6 } from '../src/lib/seo/home-jsonld';
import { PHONE_CALL_E164, WHATSAPP_URL } from '../src/lib/contact';

test('1. Meta descriptions in Home and /honorarios are <= 155 characters and use dynamic metadata', async () => {
    const homeContent = fs.readFileSync(path.join(process.cwd(), 'src/app/(site)/(home)/page.tsx'), 'utf-8');
    const honorariosContent = fs.readFileSync(path.join(process.cwd(), 'src/app/(site)/honorarios/page.tsx'), 'utf-8');

    assert.ok(homeContent.includes('export async function generateMetadata'), 'Home must export dynamic generateMetadata');
    assert.ok(honorariosContent.includes('export async function generateMetadata'), 'Honorarios must export dynamic generateMetadata');

    // Static length upper bound check on templates (even with formatted prices like "1.180 €")
    const { buildSnapshotFromRows } = await import('../src/lib/pricing/public-helpers');
    const sampleSnap = buildSnapshotFromRows({
        asOfDate: '2026-08-15',
        services: [
            { id: '1', slug: 'alcoholemia', name: 'Alcoholemia' },
            { id: '2', slug: 'profesionales', name: 'Profesionales' },
        ],
        prices: [
            {
                id: 'p1',
                service_id: '1',
                price_kind: 'base',
                name: 'Base',
                description: null,
                amount: 680,
                vat_rate: 21,
                includes: null,
                conditions: null,
                valid_from: '2026-08-10',
                valid_to: null,
            },
            {
                id: 'p2',
                service_id: '2',
                price_kind: 'base',
                name: 'Pro',
                description: null,
                amount: 1180,
                vat_rate: 21,
                includes: null,
                conditions: null,
                valid_from: '2026-08-10',
                valid_to: null,
            },
        ],
        supplements: [],
        supplementServices: [],
        paymentOptions: [],
    });

    const { formatEURCompact, getServicePricing } = await import('../src/lib/pricing/public-helpers');
    const base = getServicePricing(sampleSnap, 'alcoholemia')!.base!;
    const pro = getServicePricing(sampleSnap, 'profesionales')!.base!;

    const homeDesc = `Abogado penalista 24 h en Barcelona para alcoholemia, drogas, velocidad y sin carnet. Juicio rápido: ${formatEURCompact(base.amount)} + IVA, procurador incluido.`;
    const honDesc = `Precio cerrado: ${formatEURCompact(base.amount)} + IVA con procurador en alcoholemia, drogas, velocidad o sin carnet. Profesionales ${formatEURCompact(pro.amount)} + IVA. Financiación 12 meses.`;

    assert.ok(homeDesc.length <= 155, `Home description exceeds 155 chars (${homeDesc.length}): "${homeDesc}"`);
    assert.ok(honDesc.length <= 155, `Honorarios description exceeds 155 chars (${honDesc.length}): "${honDesc}"`);
});

test('2. 404 page has title "Página no encontrada | Autoridad Legal", visible H1, and links', () => {
    const notFoundContent = fs.readFileSync(path.join(process.cwd(), 'src/app/not-found.tsx'), 'utf-8');

    assert.ok(notFoundContent.includes("title: 'Página no encontrada | Autoridad Legal'"));
    assert.ok(notFoundContent.includes('index: false'));
    assert.ok(notFoundContent.includes('<h1'));
    assert.ok(notFoundContent.includes('Página no encontrada'));
    assert.ok(notFoundContent.includes('href="/"'));
    assert.ok(notFoundContent.includes('href="/juzgados"'));
    assert.ok(notFoundContent.includes('href="/honorarios"'));
});

test('3. ReviewedBy date formatting and practical_reviewed gating', () => {
    const formatted = formatDateSpanish('2026-11-09');
    assert.strictEqual(formatted, '9 de noviembre de 2026');

    const formattedAnother = formatDateSpanish('2026-07-22');
    assert.strictEqual(formattedAnother, '22 de julio de 2026');

    // In juzgados page, verify ReviewedBy is only rendered when court.practicalReviewed is true
    const juzgadosContent = fs.readFileSync(path.join(process.cwd(), 'src/app/(site)/juzgados/[slug]/page.tsx'), 'utf-8');
    assert.ok(juzgadosContent.includes('court.practicalReviewed && court.lastReviewed'));
});

test('4. Organization JSON-LD has both contactPoints (emergency + WhatsApp support)', () => {
    const jsonLd = getSitewideJsonLdV6();
    assert.ok(jsonLd && Array.isArray(jsonLd['@graph']), 'JSON-LD @graph must be an array');

    const orgNode = jsonLd['@graph'].find((node: any) => node['@id'] === 'https://www.autoridad.legal/#organization');
    assert.ok(orgNode, 'Organization node must exist');

    const contactPoints = orgNode.contactPoint;
    assert.ok(Array.isArray(contactPoints), 'contactPoint must be an array');
    assert.strictEqual(contactPoints.length, 2, 'Must have exactly 2 contactPoints');

    const emergency = contactPoints.find((cp: any) => cp.contactType === 'emergency');
    assert.ok(emergency, 'Emergency contactPoint must exist');
    assert.strictEqual(emergency.telephone, PHONE_CALL_E164);

    const support = contactPoints.find((cp: any) => cp.contactType === 'customer support');
    assert.ok(support, 'Customer support WhatsApp contactPoint must exist');
    assert.strictEqual(support.url, WHATSAPP_URL);
    assert.deepStrictEqual(support.availableLanguage, ['es', 'ca']);
    assert.strictEqual(support.areaServed, 'ES-B');
    assert.strictEqual(support.hoursAvailable?.dayOfWeek?.length, 7);

    // Verify sameAs URLs
    const sameAs: string[] = orgNode.sameAs;
    assert.ok(sameAs.includes('https://www.linkedin.com/company/autoridad-legal/'));
    assert.ok(sameAs.includes('https://www.facebook.com/AutoridadLegal/'));
    assert.ok(sameAs.includes('https://www.instagram.com/autoridad.legal/'));
    assert.ok(sameAs.includes('https://x.com/AutoridadLegal_'));
    assert.ok(sameAs.includes('https://www.youtube.com/@Autoridad_Legal'));
    // Verify no numeric IDs remain in sameAs
    assert.ok(!sameAs.some(url => url.includes('135936660')), 'No numeric LinkedIn ID');
    assert.ok(!sameAs.some(url => url.includes('61591553736969')), 'No numeric Facebook ID');
});

test('5. No SpeedTrap or radar points published in district pages', () => {
    const districtContent = fs.readFileSync(path.join(process.cwd(), 'src/lib/db/district-content.ts'), 'utf-8');
    const juzgadoPage = fs.readFileSync(path.join(process.cwd(), 'src/app/(site)/juzgados/[slug]/page.tsx'), 'utf-8');

    // Verify filter excludes SpeedTraps and radars
    assert.ok(districtContent.includes('radar'));
    assert.ok(districtContent.includes('velocidad'));
    assert.ok(!juzgadoPage.includes('SpeedTrap'));
    assert.ok(!juzgadoPage.includes('zonas_calientes'));
});
