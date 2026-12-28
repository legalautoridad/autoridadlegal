import test from 'node:test';
import assert from 'node:assert/strict';
import {
    buildSnapshotFromRows,
    createUnavailablePricingSnapshot,
    formatEUR,
    formatEURCompact,
    getServicePricing,
    splitPayment,
    withVat,
} from '../src/lib/pricing/public-helpers';
import { renderPriceTokens } from '../src/lib/pricing/tokens';

function buildFixtureSnapshot(asOfDate = '2026-08-15') {
    return buildSnapshotFromRows({
        asOfDate,
        showVatInclusivePrice: true,
        services: [
            { id: 's-alc', slug: 'alcoholemia', name: 'Alcoholemia' },
            { id: 's-sin', slug: 'sin_carnet', name: 'Sin Carnet' },
            { id: 's-pro', slug: 'profesionales', name: 'Conductores Profesionales' },
            { id: 's-pun', slug: 'defensa-puntos-carnet', name: 'Multas y Puntos' },
        ],
        prices: [
            {
                id: 'p-alc-old',
                service_id: 's-alc',
                price_kind: 'base',
                name: 'Defensa por alcoholemia (antigua)',
                description: null,
                amount: 550,
                vat_rate: 21,
                includes: null,
                conditions: null,
                valid_from: '2026-01-01',
                valid_to: '2026-08-09',
            },
            {
                id: 'p-alc-curr',
                service_id: 's-alc',
                price_kind: 'base',
                name: 'Defensa por alcoholemia',
                description: 'Juicio rápido con conformidad',
                amount: 680,
                vat_rate: 21,
                includes: 'Precio cerrado. Procurador incluido.',
                conditions: null,
                valid_from: '2026-08-10',
                valid_to: '2026-09-30',
            },
            {
                id: 'p-alc-next',
                service_id: 's-alc',
                price_kind: 'base',
                name: 'Defensa por alcoholemia (futuro)',
                description: null,
                amount: 750,
                vat_rate: 21,
                includes: null,
                conditions: null,
                valid_from: '2026-10-01',
                valid_to: null,
            },
            {
                id: 'p-sin-curr',
                service_id: 's-sin',
                price_kind: 'base',
                name: 'Defensa por conducir sin carné',
                description: null,
                amount: 680,
                vat_rate: 21,
                includes: 'Procurador incluido.',
                conditions: null,
                valid_from: '2026-08-10',
                valid_to: null,
            },
            {
                id: 'p-pro-curr',
                service_id: 's-pro',
                price_kind: 'base',
                name: 'Defensa conductor profesional',
                description: null,
                amount: 1180,
                vat_rate: 21,
                includes: 'CAP y tacógrafo.',
                conditions: null,
                valid_from: '2026-08-10',
                valid_to: null,
            },
            {
                id: 'p-pun-base',
                service_id: 's-pun',
                price_kind: 'base',
                name: 'Provisión base de defensa técnica',
                description: null,
                amount: 350,
                vat_rate: 21,
                includes: 'Vía administrativa completa.',
                conditions: null,
                valid_from: '2026-08-10',
                valid_to: null,
            },
            {
                id: 'p-pun-bonus',
                service_id: 's-pun',
                price_kind: 'success_fee',
                name: 'Bono de éxito',
                description: null,
                amount: 150,
                vat_rate: 21,
                includes: null,
                conditions: 'Solo si conserva el permiso.',
                valid_from: '2026-08-10',
                valid_to: null,
            },
        ],
        supplements: [
            {
                id: 'sup-pro',
                code: 'conductor_profesional',
                name: 'Conductor profesional / CAP y tacógrafo',
                description: 'Permisos C, D, E',
                pricing_mode: 'fixed',
                amount: 500,
                vat_rate: 21,
                sort_order: 10,
                is_active: true,
            },
            {
                id: 'sup-reinc',
                code: 'reincidencia',
                name: 'Reincidencia',
                description: null,
                pricing_mode: 'fixed',
                amount: 200,
                vat_rate: 21,
                sort_order: 20,
                is_active: true,
            },
            {
                id: 'sup-acc',
                code: 'accidente_lesiones',
                name: 'Accidentes y lesiones',
                description: 'Presupuesto específico por escrito',
                pricing_mode: 'quote',
                amount: null,
                vat_rate: 21,
                sort_order: 60,
                is_active: true,
            },
            {
                id: 'sup-off',
                code: 'legacy_off',
                name: 'Desactivado',
                description: null,
                pricing_mode: 'fixed',
                amount: 99,
                vat_rate: 21,
                sort_order: 99,
                is_active: false,
            },
        ],
        supplementServices: [
            { supplement_id: 'sup-pro', service_id: 's-alc' },
            { supplement_id: 'sup-reinc', service_id: 's-alc' },
            { supplement_id: 'sup-acc', service_id: 's-alc' },
            { supplement_id: 'sup-off', service_id: 's-alc' },
        ],
        paymentOptions: [
            {
                code: 'split_60_40',
                name: 'Modalidad híbrida 60/40',
                description: '60 % a la firma y 40 % a 30 días',
                kind: 'split',
                first_payment_pct: 60,
                second_payment_days: 30,
                max_months: null,
                provider: null,
                is_active: true,
                sort_order: 30,
            },
        ],
    });
}

test('formatEUR, formatEURCompact, withVat and splitPayment compute exact amounts', () => {
    assert.strictEqual(withVat(680, 21), 822.8);
    assert.strictEqual(withVat(1180, 21), 1427.8);
    assert.strictEqual(withVat(350, 21), 423.5);
    assert.strictEqual(withVat(150, 21), 181.5);

    const fDec = formatEUR(822.8).replace(/\u00a0/g, ' ');
    assert.strictEqual(fDec, '822,80 €');
    assert.strictEqual(formatEURCompact(680).replace(/\u00a0/g, ' '), '680 €');
    assert.strictEqual(formatEURCompact(822.8).replace(/\u00a0/g, ' '), '822,80 €');

    const splitInc = splitPayment(680, { firstPaymentPct: 60 }, 21, true);
    assert.strictEqual(splitInc.firstWithoutVat, 408);
    assert.strictEqual(splitInc.secondWithoutVat, 272);
    assert.strictEqual(splitInc.totalWithVat, 822.8);
    assert.strictEqual(splitInc.firstWithVat, 493.68);
    assert.strictEqual(splitInc.secondWithVat, 329.12);
    assert.strictEqual(splitInc.firstDisplayAmount, 493.68);
    assert.strictEqual(splitInc.secondDisplayAmount, 329.12);

    const splitExcl = splitPayment(680, { firstPaymentPct: 60 }, 21, false);
    assert.strictEqual(splitExcl.firstDisplayAmount, 408);
    assert.strictEqual(splitExcl.secondDisplayAmount, 272);
});

test('buildSnapshotFromRows respects date windowing, scheduled price, active flags and sin_carnet alias', () => {
    const aug = buildFixtureSnapshot('2026-08-15');
    const alcAug = getServicePricing(aug, 'alcoholemia');
    assert.strictEqual(alcAug?.base?.amount, 680);
    assert.strictEqual(alcAug?.base?.validFromDisplay, '10/08/2026');
    assert.strictEqual(alcAug?.scheduledBase?.amount, 750);
    assert.strictEqual(alcAug?.scheduledBase?.validFromDisplay, '01/10/2026');
    assert.strictEqual(alcAug?.supplements.some((s) => s.code === 'legacy_off'), false);
    assert.strictEqual(alcAug?.supplements.length, 3);

    // Alias mapping between sin_carnet and sin-carnet
    assert.strictEqual(getServicePricing(aug, 'sin-carnet')?.base?.amount, 680);
    assert.strictEqual(getServicePricing(aug, 'sin_carnet')?.base?.amount, 680);

    // Date on or after scheduled effective date activates 750 EUR
    const oct = buildFixtureSnapshot('2026-10-01');
    const alcOct = getServicePricing(oct, 'alcoholemia');
    assert.strictEqual(alcOct?.base?.amount, 750);
    assert.strictEqual(alcOct?.scheduledBase, null);
});

test('renderPriceTokens resolves every supported token accurately', () => {
    const pricing = buildFixtureSnapshot('2026-08-15');
    const normalizeSpace = (s: string) => s.replace(/\u00a0/g, ' ');

    assert.strictEqual(
        normalizeSpace(renderPriceTokens('Base {{precio:alcoholemia}} (+ IVA, total {{precio_iva:alcoholemia}})', pricing)),
        'Base 680 € (+ IVA, total 822,80 €)'
    );
    assert.strictEqual(
        normalizeSpace(renderPriceTokens('Sin carnet: {{precio:sin-carnet}} desde {{desde:sin-carnet}}', pricing)),
        'Sin carnet: 680 € desde 10/08/2026'
    );
    assert.strictEqual(
        normalizeSpace(renderPriceTokens('Puntos: {{precio:defensa-puntos-carnet}} + bono {{bono:defensa-puntos-carnet}} ({{bono_iva:defensa-puntos-carnet}} IVA inc.)', pricing)),
        'Puntos: 350 € + bono 150 € (181,50 € IVA inc.)'
    );
    assert.strictEqual(
        normalizeSpace(renderPriceTokens('Sup: {{suplemento:conductor_profesional}} / {{suplemento_iva:reincidencia}} / {{suplemento:accidente_lesiones}}', pricing)),
        'Sup: 500 € / 242 € / presupuesto a medida'
    );
});

test('renderPriceTokens handles unavailable snapshot and unknown tokens properly', () => {
    const pricing = buildFixtureSnapshot('2026-08-15');
    const unavailable = createUnavailablePricingSnapshot('2026-08-15');

    assert.strictEqual(
        renderPriceTokens('Tarifa {{precio:alcoholemia}} desde {{desde:alcoholemia}}.', unavailable, {
            isDev: true,
        }),
        'Tarifa Consultar honorarios desde .'
    );

    assert.throws(
        () => renderPriceTokens('Oops {{precio:no-existe}}', pricing, { isDev: true }),
        /Unknown service slug/
    );
    assert.throws(
        () => renderPriceTokens('Oops {{inventado:alcoholemia}}', pricing, { isDev: true }),
        /Unknown token type/
    );
    assert.throws(
        () => renderPriceTokens('Oops {{malformed}}', pricing, { isDev: true }),
        /Unknown price token syntax/
    );

    // Production fallback logs error and renders empty string without crashing
    const origError = console.error;
    const logged: string[] = [];
    console.error = (...args: unknown[]) => {
        logged.push(args.map(String).join(' '));
    };
    try {
        const rendered = renderPriceTokens('A[{{precio:no-existe}}]B[{{inventado:x}}]', pricing, {
            isDev: false,
        });
        assert.strictEqual(rendered, 'A[]B[]');
        assert.strictEqual(logged.length, 2);
    } finally {
        console.error = origError;
    }
});
