import test from 'node:test';
import assert from 'node:assert/strict';
import { mapPostgresError } from '../src/lib/leads/pg-errors';
import {
    DISCARD_REASON_LABELS,
    DISCARD_REASON_VALUES,
    LEAD_STATUS_LABELS,
    LEAD_STATUS_VALUES,
} from '../src/lib/constants/leads';
import { mapLeadAssignmentError } from '../src/lib/crm/constants';
import { assignLeadSchema } from '../src/lib/crm/lead-assignment-schema';
import {
    discardLeadSchema,
    openCaseForClientSchema,
} from '../src/lib/leads/new-case-schema';

test('mapPostgresError maps required Postgres error codes to Spanish messages', () => {
    assert.strictEqual(mapPostgresError({ code: '42501', message: 'Not allowed' }), 'No tienes permiso');
    assert.strictEqual(mapPostgresError({ code: 'P0002', message: 'Not found' }), 'No encontrado');
    assert.strictEqual(mapPostgresError({ code: '23502', message: 'Null' }), 'Faltan datos obligatorios');
    assert.strictEqual(mapPostgresError({ code: '23505', message: 'Unique' }), 'Este lead ya tiene un caso');
    assert.strictEqual(mapPostgresError({ code: '22023', message: 'Invalid state' }), 'Acción no válida en este estado');
    assert.strictEqual(mapPostgresError({ code: 'AL001', message: 'Missing lawyer' }), 'Asigna un abogado al lead antes de abrir el caso');
    assert.strictEqual(mapPostgresError({ code: '99999', message: 'Custom DB message' }), 'Custom DB message');
    assert.strictEqual(mapPostgresError(null, 'Fallo genérico'), 'Fallo genérico');
});

test('Lead statuses and discard reasons match database constraints', () => {
    assert.deepStrictEqual([...LEAD_STATUS_VALUES], ['new', 'contacted', 'converted', 'discarded']);
    for (const status of LEAD_STATUS_VALUES) {
        assert.ok(LEAD_STATUS_LABELS[status], `Missing label for status ${status}`);
    }

    assert.strictEqual(DISCARD_REASON_VALUES.length, 10);
    for (const reason of DISCARD_REASON_VALUES) {
        assert.ok(DISCARD_REASON_LABELS[reason], `Missing label for discard reason ${reason}`);
    }
});

test('openCaseForClientSchema and discardLeadSchema validate inputs properly', () => {
    const validCase = openCaseForClientSchema.safeParse({
        client_id: '11111111-1111-4111-8111-111111111111',
        incident_type: 'alcoholemia',
        incident_date_time: '2026-07-15T23:30',
        judicial_district: 'Barcelona',
        rate: '0,65 mg/l',
        has_citation: true,
        citation_date_time: '2026-07-16T09:30',
        jail: false,
        concerns: '  Carnet profesional  ',
        notes: '',
        assigned_lawyer_id: '',
    });
    assert.strictEqual(validCase.success, true);
    if (validCase.success) {
        assert.strictEqual(validCase.data.concerns, 'Carnet profesional');
        assert.strictEqual(validCase.data.notes, null);
        assert.strictEqual(validCase.data.assigned_lawyer_id, null);
    }

    const missingType = openCaseForClientSchema.safeParse({
        client_id: '11111111-1111-4111-8111-111111111111',
        incident_type: '',
    });
    assert.strictEqual(missingType.success, false);

    const validDiscard = discardLeadSchema.safeParse({
        lead_id: '11111111-1111-4111-8111-111111111111',
        reason: 'precio',
        notes: '   ',
    });
    assert.strictEqual(validDiscard.success, true);
    if (validDiscard.success) {
        assert.strictEqual(validDiscard.data.notes, null);
    }

    const invalidReason = discardLeadSchema.safeParse({
        lead_id: '11111111-1111-4111-8111-111111111111',
        reason: 'inventado',
    });
    assert.strictEqual(invalidReason.success, false);
});

test('Lead contacted label is Asignado and assignLeadSchema + error mapper work', () => {
    assert.strictEqual(LEAD_STATUS_LABELS.contacted, 'Asignado');
    assert.strictEqual(
        mapLeadAssignmentError({ code: '22023', message: 'Converted' }),
        'El lead ya tiene caso o está descartado'
    );
    assert.strictEqual(
        mapLeadAssignmentError({ code: '42501', message: 'Forbidden' }),
        'No tienes permiso'
    );
    assert.strictEqual(
        mapLeadAssignmentError({ code: 'P0002', message: 'Not found' }),
        'No encontrado'
    );
    assert.strictEqual(
        mapLeadAssignmentError({ code: 'AL001', message: 'No lawyer' }),
        'Asigna un abogado al lead antes de abrir el caso'
    );

    const assignOk = assignLeadSchema.safeParse({
        leadId: '11111111-1111-4111-8111-111111111111',
        lawyerId: '22222222-2222-4222-8222-222222222222',
    });
    assert.strictEqual(assignOk.success, true);

    const unassignOk = assignLeadSchema.safeParse({
        leadId: '11111111-1111-4111-8111-111111111111',
        lawyerId: null,
    });
    assert.strictEqual(unassignOk.success, true);

    const invalidLawyer = assignLeadSchema.safeParse({
        leadId: '11111111-1111-4111-8111-111111111111',
        lawyerId: 'invalid',
    });
    assert.strictEqual(invalidLawyer.success, false);
});
