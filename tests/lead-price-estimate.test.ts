import test from 'node:test';
import assert from 'node:assert/strict';
import type { LeadPriceEstimate } from '../src/types/database.types';
import {
    formatEstimateDateEs,
    formatEstimateEur,
    isProfessionalWorkStatus,
    isSupplementCheckedInEstimate,
    isSupplementCheckedSynced,
    mapIncidentTypeToServiceSlug,
    mapPricingEstimateError,
    previewLeadPriceSchema,
    recalculateLeadPriceSchema,
    toggleManualSupplement,
} from '../src/lib/crm/pricing-estimate-helpers';

const BASE_ESTIMATE: LeadPriceEstimate = {
    status: 'ok',
    service_slug: 'alcoholemia',
    service_name: 'Alcoholemia',
    valid_from: '2026-08-10',
    lines: [
        {
            kind: 'base',
            code: null,
            name: 'Defensa por alcoholemia',
            amount: 680,
            vat_rate: 21,
            vat: 142.8,
            total: 822.8,
            auto: true,
            reason: 'Precio base del servicio',
        },
        {
            kind: 'supplement',
            code: 'reincidencia',
            name: 'Reincidencia o antecedentes penales activos',
            amount: 200,
            vat_rate: 21,
            vat: 42,
            total: 242,
            auto: true,
            reason: 'Tiene antecedentes',
        },
    ],
    net: 880,
    vat: 184.8,
    total: 1064.8,
    requires_quote: false,
    quote_items: [],
    success_fee: null,
    ignored: [],
    add: [],
    remove: [],
};

test('toggleManualSupplement handles auto uncheck/recheck and manual add/remove', () => {
    // Unchecking an auto supplement adds it to remove
    const afterRemove = toggleManualSupplement({
        code: 'reincidencia',
        checked: false,
        estimate: BASE_ESTIMATE,
        add: [],
        remove: [],
    });
    assert.deepStrictEqual(afterRemove, { add: [], remove: ['reincidencia'] });

    // Re-checking a removed auto supplement clears it from remove (does NOT add to add)
    const afterRecheck = toggleManualSupplement({
        code: 'reincidencia',
        checked: true,
        estimate: BASE_ESTIMATE,
        add: afterRemove.add,
        remove: afterRemove.remove,
    });
    assert.deepStrictEqual(afterRecheck, { add: [], remove: [] });

    // Checking a non-auto supplement adds it to add
    const afterAdd = toggleManualSupplement({
        code: 'riesgo_prision',
        checked: true,
        estimate: BASE_ESTIMATE,
        add: [],
        remove: ['reincidencia'],
    });
    assert.deepStrictEqual(afterAdd, { add: ['riesgo_prision'], remove: ['reincidencia'] });

    // Unchecking a manually added supplement removes it from add
    const afterUnadd = toggleManualSupplement({
        code: 'riesgo_prision',
        checked: false,
        estimate: BASE_ESTIMATE,
        add: afterAdd.add,
        remove: afterAdd.remove,
    });
    assert.deepStrictEqual(afterUnadd, { add: [], remove: ['reincidencia'] });
});

test('isSupplementCheckedInEstimate checks both lines and quote_items', () => {
    const withQuote: LeadPriceEstimate = {
        ...BASE_ESTIMATE,
        status: 'requiere_presupuesto',
        requires_quote: true,
        quote_items: [
            {
                code: 'accidente_lesiones',
                name: 'Accidentes y lesiones',
                auto: false,
                reason: 'Añadido a mano',
            },
        ],
    };

    assert.strictEqual(isSupplementCheckedInEstimate('reincidencia', withQuote), true);
    assert.strictEqual(isSupplementCheckedInEstimate('accidente_lesiones', withQuote), true);
    assert.strictEqual(isSupplementCheckedInEstimate('no_conformidad', withQuote), false);
});

test('mapIncidentTypeToServiceSlug normalizes known lead incident types', () => {
    assert.strictEqual(mapIncidentTypeToServiceSlug('alcoholemia'), 'alcoholemia');
    assert.strictEqual(mapIncidentTypeToServiceSlug('drogas'), 'drogas');
    assert.strictEqual(mapIncidentTypeToServiceSlug('velocidad'), 'velocidad');
    assert.strictEqual(mapIncidentTypeToServiceSlug('sin-carnet'), 'sin-carnet');
    assert.strictEqual(mapIncidentTypeToServiceSlug('sin_carnet'), 'sin-carnet');
    assert.strictEqual(mapIncidentTypeToServiceSlug('profesionales'), 'profesionales');
    assert.strictEqual(mapIncidentTypeToServiceSlug('multa_puntos'), 'defensa-puntos-carnet');
    assert.strictEqual(mapIncidentTypeToServiceSlug('accidente'), null);
    assert.strictEqual(mapIncidentTypeToServiceSlug(null), null);
});

test('mapPricingEstimateError translates Postgres error codes to Spanish', () => {
    assert.strictEqual(mapPricingEstimateError({ code: '42501', message: 'denied' }), 'No tienes permiso');
    assert.strictEqual(mapPricingEstimateError({ code: 'P0002', message: 'missing' }), 'No encontrado');
    assert.strictEqual(
        mapPricingEstimateError({ code: 'XX000', message: 'other' }),
        'No se pudo calcular el precio orientativo.'
    );
});

test('formatting helpers and Zod schemas validate expected inputs', () => {
    assert.strictEqual(formatEstimateEur(1064.8).replace(/\u00a0/g, ' '), '1064,80 €');
    assert.strictEqual(formatEstimateDateEs('2026-08-10'), '10/08/2026');

    const previewParsed = previewLeadPriceSchema.parse({
        incident_type: '  alcoholemia  ',
        priors: true,
        work_status: '   ',
        add: ['no_conformidad'],
    });
    assert.strictEqual(previewParsed.incident_type, 'alcoholemia');
    assert.strictEqual(previewParsed.work_status, null);
    assert.strictEqual(previewParsed.jail, false);
    assert.deepStrictEqual(previewParsed.add, ['no_conformidad']);
    assert.deepStrictEqual(previewParsed.remove, []);

    const badRecalc = recalculateLeadPriceSchema.safeParse({ leadId: 'not-a-uuid' });
    assert.strictEqual(badRecalc.success, false);

    const goodRecalc = recalculateLeadPriceSchema.safeParse({
        leadId: 'fea71426-7dc3-4725-b6d0-c62c9d39aa9a',
        add: null,
        remove: null,
    });
    assert.strictEqual(goodRecalc.success, true);
});

test('isProfessionalWorkStatus detects Spanish professional driver descriptions', () => {
    assert.strictEqual(isProfessionalWorkStatus('Conductor profesional'), true);
    assert.strictEqual(isProfessionalWorkStatus('Camionero (carnet C)'), true);
    assert.strictEqual(isProfessionalWorkStatus('Taxista'), true);
    assert.strictEqual(isProfessionalWorkStatus('VTC'), true);
    assert.strictEqual(isProfessionalWorkStatus('Repartidor de Amazon'), true);
    assert.strictEqual(isProfessionalWorkStatus('Chófer de autobús'), true);
    assert.strictEqual(isProfessionalWorkStatus('Permiso D'), true);
    assert.strictEqual(isProfessionalWorkStatus('Autónomo'), false);
    assert.strictEqual(isProfessionalWorkStatus('Cuenta ajena'), false);
    assert.strictEqual(isProfessionalWorkStatus(''), false);
    assert.strictEqual(isProfessionalWorkStatus(null), false);
});

test('isSupplementCheckedSynced mirrors case details instantaneously in editable mode', () => {
    const leadValues = {
        incident_type: 'alcoholemia',
        priors: true,
        jail: false,
        work_status: 'Camionero (carnet C)',
        needs_license_for_work: true,
    };

    assert.strictEqual(
        isSupplementCheckedSynced({
            code: 'reincidencia',
            estimate: null,
            leadValues,
            add: [],
            remove: [],
        }),
        true
    );
    assert.strictEqual(
        isSupplementCheckedSynced({
            code: 'asistencia_detenido',
            estimate: BASE_ESTIMATE,
            leadValues,
            add: [],
            remove: [],
        }),
        false
    );
    assert.strictEqual(
        isSupplementCheckedSynced({
            code: 'conductor_profesional',
            estimate: null,
            leadValues,
            add: [],
            remove: [],
        }),
        true
    );
    assert.strictEqual(
        isSupplementCheckedSynced({
            code: 'conductor_profesional',
            estimate: null,
            leadValues,
            add: [],
            remove: ['conductor_profesional'],
        }),
        false
    );
    // Manual-only supplement uses add / estimate
    assert.strictEqual(
        isSupplementCheckedSynced({
            code: 'no_conformidad',
            estimate: BASE_ESTIMATE,
            leadValues,
            add: ['no_conformidad'],
            remove: [],
        }),
        true
    );
    // In readOnly mode it strictly reads from saved estimate
    assert.strictEqual(
        isSupplementCheckedSynced({
            code: 'conductor_profesional',
            estimate: BASE_ESTIMATE,
            leadValues,
            add: [],
            remove: [],
            readOnly: true,
        }),
        false
    );
});
