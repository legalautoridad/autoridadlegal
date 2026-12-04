import test from 'node:test';
import assert from 'node:assert/strict';
import { DERECHO_PENAL_VIAL_CONTENT } from '../content/derecho-penal-vial';
import { buildDerechoPenalVialJsonLd } from '../src/lib/seo/derecho-penal-vial-jsonld';
import { metadata } from '../src/app/derecho-penal-vial/page';

test('1. Metadata of /derecho-penal-vial meets canonical, robots, and 150-160 char description', () => {
    assert.strictEqual(
        metadata.alternates?.canonical,
        'https://www.autoridad.legal/derecho-penal-vial'
    );
    const desc = metadata.description as string;
    assert.ok(desc, 'Description must exist');
    assert.ok(
        desc.length >= 150 && desc.length <= 160,
        `Description must be 150-160 chars, got ${desc.length}: "${desc}"`
    );
    const robots = metadata.robots as { index?: boolean; follow?: boolean };
    assert.strictEqual(robots.index, true);
    assert.strictEqual(robots.follow, true);
});

test('2. Unified JSON-LD graph reuses Person & Organization @id, has 1 FAQPage (5 Qs) and 2 Tables', () => {
    const jsonLd = buildDerechoPenalVialJsonLd();
    assert.strictEqual(jsonLd['@context'], 'https://schema.org');
    assert.ok(Array.isArray(jsonLd['@graph']));

    const graph = jsonLd['@graph'] as Record<string, any>[];
    assert.ok(!JSON.stringify(jsonLd).includes('"Dataset"'), 'Must NOT use Dataset');

    const personNodes = graph.filter(
        (n) => n['@id'] === 'https://www.gimenezolavarriaga.abogado/#person'
    );
    assert.strictEqual(personNodes.length, 1, 'Person node must appear once');

    const orgNodes = graph.filter(
        (n) => n['@id'] === 'https://www.autoridad.legal/#organization'
    );
    assert.strictEqual(orgNodes.length, 1, 'Organization node must appear once');

    const faqPages = graph.filter((n) => n['@type'] === 'FAQPage');
    assert.strictEqual(faqPages.length, 1, 'Exactly one FAQPage');
    assert.strictEqual(faqPages[0].mainEntity.length, 5, 'Exactly 5 Questions');

    faqPages[0].mainEntity.forEach((q: any, idx: number) => {
        assert.strictEqual(
            q.acceptedAnswer.text,
            DERECHO_PENAL_VIAL_CONTENT.faqsSection.items[idx].directAnswer
        );
        assert.ok(!q.acceptedAnswer.text.includes('Respuesta directa'));
        assert.strictEqual(
            q.acceptedAnswer.author['@id'],
            'https://www.gimenezolavarriaga.abogado/#person'
        );
    });

    const tableNodes = graph.filter((n) => n['@type'] === 'Table');
    assert.strictEqual(tableNodes.length, 2, 'Exactly 2 Table nodes');
    assert.deepStrictEqual(
        tableNodes.map((t) => t.cssSelector),
        ['#tabla-delitos-seguridad-vial', '#tabla-tramos-alcoholemia']
    );
});
