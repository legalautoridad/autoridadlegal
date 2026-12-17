import test from 'node:test';
import assert from 'node:assert/strict';
import {
    computeWithVat,
    endServicePriceSchema,
    formatEur,
    mapPricingPostgresError,
    parseDecimalInput,
    previousCalendarDay,
    savePaymentOptionSchema,
    saveSupplementSchema,
    setServicePriceSchema,
    slugifySupplementCode,
} from '../src/lib/pricing/admin-schemas';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

test('parseDecimalInput handles Spanish decimal comma, thousand dots, and invalid values', () => {
    assert.strictEqual(parseDecimalInput('680,50'), 680.5);
    assert.strictEqual(parseDecimalInput('1.180,50'), 1180.5);
    assert.strictEqual(parseDecimalInput(' 680 € '), 680);
    assert.strictEqual(parseDecimalInput('680.50'), 680.5);
    assert.strictEqual(parseDecimalInput('0'), 0);
    assert.strictEqual(parseDecimalInput(''), null);
    assert.strictEqual(parseDecimalInput('   '), null);
    assert.strictEqual(parseDecimalInput('abc'), null);
    assert.strictEqual(parseDecimalInput('10,20,30'), null);
});

test('formatEur, computeWithVat, slugifySupplementCode, and previousCalendarDay work accurately', () => {
    const formatted = formatEur(680.5);
    assert.ok(formatted.includes('680,50') && formatted.includes('€'));
    assert.strictEqual(computeWithVat(680, 21), 822.8);
    assert.strictEqual(computeWithVat(1180, 21), 1427.8);
    assert.strictEqual(
        slugifySupplementCode('Desplazamiento fuera de provincia (Urgente)'),
        'desplazamiento_fuera_de_provincia_urgente'
    );
    assert.strictEqual(
        slugifySupplementCode('Asistencia rápida / Alcoholemia nº 1'),
        'asistencia_rapida_alcoholemia_n_1'
    );
    assert.strictEqual(previousCalendarDay('2027-01-01'), '2026-12-31');
    assert.strictEqual(previousCalendarDay('2026-03-01'), '2026-02-28');
});

test('mapPricingPostgresError maps SQLSTATE codes cleanly', () => {
    assert.strictEqual(
        mapPricingPostgresError({ code: '42501', message: 'Forbidden' }),
        'No tienes permiso'
    );
    assert.strictEqual(
        mapPricingPostgresError({
            code: '22023',
            message: 'La fecha de inicio debe ser posterior a la del precio actual (2026-08-10)',
        }),
        'La fecha de inicio debe ser posterior a la del precio actual (2026-08-10)'
    );
    assert.strictEqual(
        mapPricingPostgresError({ code: '23505', message: 'dup' }, 'supplement'),
        'Ya existe un suplemento con ese código'
    );
    assert.strictEqual(
        mapPricingPostgresError({ code: '23514', message: 'check' }),
        'Importe no válido'
    );
});

test('setServicePriceSchema and endServicePriceSchema parse comma decimals and validate dates', () => {
    const priceRes = setServicePriceSchema.safeParse({
        serviceId: VALID_UUID,
        priceKind: 'base',
        amount: '750,50',
        validFrom: '2026-12-20',
        name: '  Nueva tarifa  ',
        description: '',
    });
    assert.strictEqual(priceRes.success, true);
    if (priceRes.success) {
        assert.strictEqual(priceRes.data.amount, 750.5);
        assert.strictEqual(priceRes.data.name, 'Nueva tarifa');
        assert.strictEqual(priceRes.data.description, null);
    }

    const negPrice = setServicePriceSchema.safeParse({
        serviceId: VALID_UUID,
        priceKind: 'base',
        amount: '-10',
        validFrom: '2026-12-20',
    });
    assert.strictEqual(negPrice.success, false);

    assert.strictEqual(
        endServicePriceSchema.safeParse({
            serviceId: VALID_UUID,
            priceKind: 'success_fee',
            lastDay: '2026-12-31',
        }).success,
        true
    );
});

test('saveSupplementSchema enforces amount for fixed and forces null for quote', () => {
    const fixedOk = saveSupplementSchema.safeParse({
        code: 'desplazamiento_provincia',
        name: 'Desplazamiento fuera de provincia',
        pricing_mode: 'fixed',
        amount: '100,00',
        sort_order: '70',
        is_active: true,
        service_ids: [VALID_UUID],
    });
    assert.strictEqual(fixedOk.success, true);
    if (fixedOk.success) {
        assert.strictEqual(fixedOk.data.amount, 100);
        assert.strictEqual(fixedOk.data.sort_order, 70);
    }

    const fixedMissingAmount = saveSupplementSchema.safeParse({
        code: 'desplazamiento_provincia',
        name: 'Desplazamiento',
        pricing_mode: 'fixed',
        amount: '',
    });
    assert.strictEqual(fixedMissingAmount.success, false);

    const quoteForcesNull = saveSupplementSchema.safeParse({
        code: 'accidente_grave',
        name: 'Accidente grave',
        pricing_mode: 'quote',
        amount: '500',
    });
    assert.strictEqual(quoteForcesNull.success, true);
    if (quoteForcesNull.success) {
        assert.strictEqual(quoteForcesNull.data.amount, null);
    }
});

test('savePaymentOptionSchema validates split, financing, and percentage bounds', () => {
    const splitOk = savePaymentOptionSchema.safeParse({
        isNew: true,
        code: 'split_50_50',
        name: '50/50 a 15 días',
        kind: 'split',
        first_payment_pct: '50',
        second_payment_days: '15',
        sort_order: 40,
    });
    assert.strictEqual(splitOk.success, true);

    const splitMissingDays = savePaymentOptionSchema.safeParse({
        isNew: false,
        code: 'split_50_50',
        name: '50/50',
        kind: 'split',
        first_payment_pct: '50',
        second_payment_days: '',
    });
    assert.strictEqual(splitMissingDays.success, false);

    const badPct = savePaymentOptionSchema.safeParse({
        isNew: true,
        code: 'bad_pct',
        name: 'Bad',
        kind: 'full',
        first_payment_pct: '120',
    });
    assert.strictEqual(badPct.success, false);
});
